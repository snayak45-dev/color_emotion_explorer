import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { COLOURS, TABLE5, PRINTED, SUMMARY, PAPER } from "./paper.js";

const CMAP = Object.fromEntries(COLOURS.map((c) => [c.key, c]));
const BASIC = COLOURS.slice(0, 12);
const TABS = [
  ["colours", "By colour"],
  ["matrix", "Colour × emotion"],
  ["dimensions", "Dimensions"],
  ["where", "Where and when"],
  ["studies", "All 132 articles"],
];
const FELT = new Set(["affective state", "physiological response"]);
const pct = (n, d) => (d ? Math.round((100 * n) / d) : 0);
const fmt = (n) => (n == null ? "–" : n.toLocaleString("en-US"));
const barFill = (k) => (k === "white" ? "#e9e6df" : CMAP[k].fill);

function useHash() {
  const read = () => {
    const h = location.hash.replace("#", "");
    return TABS.some((t) => t[0] === h) ? h : "colours";
  };
  const [tab, setTab] = useState(read);
  useEffect(() => {
    const on = () => setTab(read());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return [tab, (t) => { location.hash = t; setTab(t); }];
}

function Chip({ c, size = 22 }) {
  return <span className="chip" style={{ width: size, height: size, background: c.fill }} />;
}

export default function App() {
  const [data, setData] = useState(null);
  const [world, setWorld] = useState(null);
  const [err, setErr] = useState(null);
  const [tab, setTab] = useHash();
  const [f, setF] = useState({ pres: "all", method: "all", region: "all", from: 1895, to: 2023 });
  const [colour, setColour] = useState("black");
  const [drawer, setDrawer] = useState(null);

  useEffect(() => {
    Promise.all([fetch("./data.json").then((r) => r.json()), fetch("./world.json").then((r) => r.json())])
      .then(([d, w]) => { setData(d); setWorld(w); })
      .catch((e) => setErr(String(e)));
  }, []);

  const byId = useMemo(() => (data ? Object.fromEntries(data.articles.map((a) => [a.id, a])) : {}), [data]);

  const inView = useMemo(() => {
    if (!data) return new Set();
    return new Set(
      data.articles
        .filter((a) => {
          if (a.year < f.from || a.year > f.to) return false;
          if (f.pres === "visual" && !(a.presentation || "").includes("visual")) return false;
          if (f.pres === "verbal" && !(a.presentation || "").includes("verbal")) return false;
          if (f.region !== "all" && a.area !== f.region) return false;
          if (f.method === "felt" && !(FELT.has(a.emotionMethod) || FELT.has(a.emotionMethod2))) return false;
          if (f.method !== "all" && f.method !== "felt" && a.emotionMethod !== f.method) return false;
          return true;
        })
        .map((a) => a.id)
    );
  }, [data, f]);

  // colour -> { denom:Set, emo: Map(emotion -> Map(articleId -> [terms])) }
  const disc = useMemo(() => {
    const out = {};
    if (!data) return out;
    for (const r of data.discrete) {
      if (!inView.has(r.a)) continue;
      const o = (out[r.c] ||= { denom: new Set(), emo: new Map() });
      o.denom.add(r.a);
      if (!o.emo.has(r.e)) o.emo.set(r.e, new Map());
      const m = o.emo.get(r.e);
      if (!m.has(r.a)) m.set(r.a, []);
      if (!m.get(r.a).includes(r.t)) m.get(r.a).push(r.t);
    }
    return out;
  }, [data, inView]);

  // colour -> dim -> dir -> Set(articleId)
  const dims = useMemo(() => {
    const out = {};
    if (!data) return out;
    for (const r of data.dims) {
      if (!inView.has(r.a)) continue;
      const o = ((out[r.c] ||= {})[r.dim] ||= {});
      (o[r.dir] ||= new Set()).add(r.a);
    }
    return out;
  }, [data, inView]);

  if (err) return <div className="band">Could not load the data: {err}</div>;
  if (!data) return <div className="band loading">Loading 132 articles…</div>;

  const open = (title, ids, terms) => setDrawer({ title, ids: [...ids], terms });
  const feltCount = data.articles.filter((a) => FELT.has(a.emotionMethod) || FELT.has(a.emotionMethod2)).length;

  return (
    <>
      <header className="band top">
        <div className="head">
          <div>
            <h1>Colour–emotion explorer</h1>
            <p className="lede">
              An interactive companion to Jonauskaite &amp; Mohr's systematic review <em>Do we feel colours?</em> (2025).
              Every count here is computed from the authors' own article-level data on OSF, so you can trace each
              finding back to the studies behind it.
            </p>
          </div>
          <dl className="figs">
            <div><dt>Articles</dt><dd>{PAPER.articles}</dd></div>
            <div><dt>Participants</dt><dd>{fmt(PAPER.participants)}</dd></div>
            <div><dt>Countries</dt><dd>{PAPER.countries}</dd></div>
            <div><dt>Years</dt><dd>128</dd></div>
          </dl>
        </div>
        <p className="caveat">
          <strong>Association is not feeling.</strong> Almost every study asked people which colour <em>goes with</em> an
          emotion. Only {feltCount} of 132 measured what people actually felt (induced mood or body signals).{" "}
          <button className="link" onClick={() => setF({ ...f, method: f.method === "felt" ? "all" : "felt" })}>
            {f.method === "felt" ? "Show all studies again" : `Show only those ${feltCount}`}
          </button>
        </p>
      </header>

      <nav className="tabs" aria-label="Views">
        <div className="tabrow">
          {TABS.map(([k, l]) => (
            <a key={k} href={"#" + k} className={tab === k ? "on" : ""} onClick={(e) => { e.preventDefault(); setTab(k); }}>{l}</a>
          ))}
        </div>
        <Filters f={f} setF={setF} n={inView.size} />
      </nav>

      <main className="band">
        {tab === "colours" && <ColourView colour={colour} setColour={setColour} disc={disc} dims={dims} open={open} />}
        {tab === "matrix" && <MatrixView disc={disc} open={open} setColour={(c) => { setColour(c); setTab("colours"); }} />}
        {tab === "dimensions" && <DimView dims={dims} open={open} />}
        {tab === "where" && <WhereView data={data} inView={inView} world={world} open={open} />}
        {tab === "studies" && <StudiesView data={data} inView={inView} />}
      </main>

      <footer className="band foot">
        <p>
          Source: {PAPER.citation} <a href={PAPER.doi}>Paper</a> · <a href={PAPER.osf}>OSF data</a>.
        </p>
        <p className="muted">
          Counts come from the OSF workbooks and sometimes differ by a few articles from the printed tables (for example,
          the paper prints black–fear as 19 of 28 articles; the OSF records give 15 of 29). Where the paper prints a value,
          the bar shows it as a thin mark. Emotion words were grouped into broader concepts for this tool; each study
          list shows the exact words the authors recorded.
        </p>
      </footer>

      {drawer && <Drawer d={drawer} byId={byId} close={() => setDrawer(null)} />}
    </>
  );
}

function Filters({ f, setF, n }) {
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "number" ? +e.target.value : e.target.value });
  const dirty = f.pres !== "all" || f.method !== "all" || f.region !== "all" || f.from !== 1895 || f.to !== 2023;
  return (
    <div className="filters">
      <label>Colour shown as
        <select id="f-pres" value={f.pres} onChange={set("pres")}>
          <option value="all">Any</option><option value="visual">Visual sample</option><option value="verbal">Colour word</option>
        </select>
      </label>
      <label>Emotion measured by
        <select id="f-method" value={f.method} onChange={set("method")}>
          <option value="all">Any method</option>
          <option value="affective words">Words and scales</option>
          <option value="facial expressions">Facial expressions</option>
          <option value="bodily expressions">Bodily expressions</option>
          <option value="felt">Felt emotion (mood, body signals)</option>
        </select>
      </label>
      <label>Participants
        <select id="f-region" value={f.region} onChange={set("region")}>
          <option value="all">Anywhere</option><option value="Western">Western country</option>
          <option value="non-Western">Non-Western country</option><option value="Multiple countries">Multi-country study</option>
        </select>
      </label>
      <label>Published
        <span className="years">
          <input id="f-from" type="number" min="1895" max={f.to} value={f.from} onChange={set("from")} />
          <span>to</span>
          <input id="f-to" type="number" min={f.from} max="2023" value={f.to} onChange={set("to")} />
        </span>
      </label>
      <p className="count"><b>{n}</b> of 132 articles{dirty && <> · <button className="link" onClick={() => setF({ pres: "all", method: "all", region: "all", from: 1895, to: 2023 })}>Reset</button></>}</p>
    </div>
  );
}

function rowsFor(disc, c) {
  const o = disc[c];
  if (!o) return { denom: 0, rows: [] };
  const denom = o.denom.size;
  const rows = [...o.emo.entries()]
    .map(([e, m]) => ({ e, n: m.size, ids: [...m.keys()], terms: m }))
    .sort((a, b) => b.n - a.n || a.e.localeCompare(b.e));
  return { denom, rows };
}

function ColourView({ colour, setColour, disc, dims, open }) {
  const [all, setAll] = useState(false);
  const c = CMAP[colour];
  const { denom, rows } = rowsFor(disc, colour);
  const printed = PRINTED[colour] || {};
  const t5 = TABLE5[colour];
  const top = rows[0];
  const shown = all ? rows : rows.slice(0, 12);
  return (
    <section>
      <div className="swatches" role="radiogroup" aria-label="Colour category">
        {COLOURS.map((k) => (
          <button key={k.key} role="radio" aria-checked={k.key === colour} className={"sw" + (k.key === colour ? " on" : "")} onClick={() => setColour(k.key)}>
            <span className="swfill" style={{ background: k.fill }} />
            <span className="swname">{k.name}</span>
          </button>
        ))}
      </div>

      <div className="cgrid">
        <div className="panel">
          <h2>
            {top ? <>{c.name}: {top.e.toLowerCase()} in {pct(top.n, denom)}% of articles</> : <>{c.name}: no discrete emotions in this selection</>}
          </h2>
          <p className="sub">{SUMMARY[colour]} Bars show the share of the {denom} articles (in your selection) that linked {c.name.toLowerCase()} to specific emotion words. Click a row for the studies.</p>
          <div className="bars">
            {shown.map((r) => {
              const p = printed[r.e];
              return (
                <button key={r.e} className="bar" onClick={() => open(`${c.name} × ${r.e}`, r.ids, r.terms)}>
                  <span className="bl">{r.e}</span>
                  <span className="bt">
                    <span className="bf" style={{ width: pct(r.n, denom) + "%", background: barFill(colour) }} />
                    {p != null && t5 && <span className="pm" style={{ left: (100 * p) / t5.discrete + "%" }} title={`Printed in the paper: ${p} of ${t5.discrete}`} />}
                  </span>
                  <span className="bv">{pct(r.n, denom)}%<small>{r.n}/{denom}</small></span>
                </button>
              );
            })}
            {!rows.length && <p className="muted">Try widening the filters.</p>}
          </div>
          {rows.length > 12 && <button className="link more" onClick={() => setAll(!all)}>{all ? "Show top 12" : `Show all ${rows.length} emotions`}</button>}
          {Object.keys(printed).length > 0 && <p className="legend"><span className="pm static" /> Value printed in the paper's Tables 6–9 (all articles, no filters)</p>}
        </div>

        <aside className="panel side">
                    <h3>Affective dimensions</h3>
          <p className="sub">Articles reporting each direction for {c.name.toLowerCase()}, and the paper's statistical verdict (Table 5).</p>
          {[["valence", "Negative", "Positive", "negative", "positive"], ["arousal", "Low", "High", "low", "high"], ["power", "Low", "High", "low", "high"]].map(([dim, l, r, dl, dr]) => {
            const o = (dims[colour] || {})[dim] || {};
            const a = (o[dl] || new Set()).size, b = (o[dr] || new Set()).size;
            const mx = Math.max(a, b, 1);
            return (
              <div className="dim" key={dim}>
                <div className="dimhead"><b>{dim[0].toUpperCase() + dim.slice(1)}</b><span className={"verdict " + (t5[dim][1] === "Inconclusive" ? "q" : "")}>{t5[dim][1]}</span></div>
                <div className="div">
                  <button className="half l" onClick={() => a && open(`${c.name}: ${l.toLowerCase()} ${dim}`, o[dl])}>
                    <span className="hb" style={{ width: (100 * a) / mx + "%" }} /><span className="hv">{a}</span>
                  </button>
                  <button className="half r" onClick={() => b && open(`${c.name}: ${r.toLowerCase()} ${dim}`, o[dr])}>
                    <span className="hb" style={{ width: (100 * b) / mx + "%", background: barFill(colour) }} /><span className="hv">{b}</span>
                  </button>
                </div>
                <div className="dimlab"><span>{l}</span><span>{r}</span></div>
              </div>
            );
          })}
        </aside>
      </div>
    </section>
  );
}

function MatrixView({ disc, open, setColour }) {
  const [sel, setSel] = useState(null);
  const tot = new Map();
  for (const c of BASIC) for (const [e, m] of disc[c.key]?.emo || []) tot.set(e, (tot.get(e) || 0) + m.size);
  const emos = [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map((x) => x[0]);
  const cell = (c, e) => {
    const o = disc[c];
    const m = o?.emo.get(e);
    return { n: m?.size || 0, d: o?.denom.size || 0, m };
  };
  const focus = sel || emos[0];
  const shared = BASIC.filter((c) => { const x = cell(c.key, focus); return x.d && x.n / x.d >= 0.15; });
  return (
    <section>
      <h2>{focus} is linked to {shared.length} of 12 colours in at least 15% of their articles</h2>
      <p className="sub">Most links are many-to-many: one colour carries several emotions, and one emotion spreads over several colours. Circle size is the share of articles studying that colour that reported the link; numbers appear from 15%. Click a row name to focus it, a circle for the studies, a swatch for that colour's page.</p>
      <div className="scroll">
        <table className="matrix">
          <thead>
            <tr>
              <th />
              {BASIC.map((c) => (
                <th key={c.key}><button className="mh" onClick={() => setColour(c.key)} title={c.name}><Chip c={c} size={26} /><span>{c.name}</span></button></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {emos.map((e) => (
              <tr key={e} className={e === focus ? "foc" : ""}>
                <th><button className="rh" onClick={() => setSel(e)}>{e}</button></th>
                {BASIC.map((c) => {
                  const { n, d, m } = cell(c.key, e);
                  const p = d ? n / d : 0;
                  return (
                    <td key={c.key}>
                      {n > 0 && (
                        <button className="dot" onClick={() => open(`${c.name} × ${e}`, m.keys(), m)} title={`${n} of ${d} articles`}>
                          <span style={{ width: 8 + 34 * Math.sqrt(p), height: 8 + 34 * Math.sqrt(p), background: barFill(c.key) }} />
                          {p >= 0.15 && <em>{Math.round(p * 100)}</em>}
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DimView({ dims, open }) {
  const [dim, setDim] = useState("valence");
  const dirs = { valence: ["negative", "positive"], arousal: ["low", "high"], power: ["low", "high"] }[dim];
  const rows = COLOURS.map((c) => {
    const o = (dims[c.key] || {})[dim] || {};
    return { c, a: o[dirs[0]] || new Set(), b: o[dirs[1]] || new Set() };
  });
  const mx = Math.max(1, ...rows.flatMap((r) => [r.a.size, r.b.size]));
  const head = { valence: "Light, blue, green and yellow lean positive; black, grey, brown and dark lean negative", arousal: "Red and yellow are exciting; blue, green, white and grey are calming", power: "Red, purple and black read as powerful; blue and grey as low in power" }[dim];
  return (
    <section>
      <h2>{head}</h2>
      <p className="sub">Number of articles reporting each direction (left and right), with the paper's Table 5 verdict. "Inconclusive" means the difference was not statistically reliable, often because few articles studied that colour.</p>
      <div className="seg" role="tablist">
        {["valence", "arousal", "power"].map((d) => (
          <button key={d} role="tab" aria-selected={d === dim} className={d === dim ? "on" : ""} onClick={() => setDim(d)}>{d[0].toUpperCase() + d.slice(1)}</button>
        ))}
      </div>
      <div className="dimtable">
        <div className="dthead"><span /><span className="tr">{dirs[0]}</span><span>{dirs[1]}</span><span>Paper's verdict</span></div>
        {rows.map(({ c, a, b }) => (
          <div className="dtrow" key={c.key}>
            <span className="dtn"><Chip c={c} size={18} />{c.name}</span>
            <button className="half l" onClick={() => a.size && open(`${c.name}: ${dirs[0]} ${dim}`, a)}>
              <span className="hb" style={{ width: (100 * a.size) / mx + "%" }} /><span className="hv">{a.size || ""}</span>
            </button>
            <button className="half r" onClick={() => b.size && open(`${c.name}: ${dirs[1]} ${dim}`, b)}>
              <span className="hb" style={{ width: (100 * b.size) / mx + "%", background: barFill(c.key) }} /><span className="hv">{b.size || ""}</span>
            </button>
            <span className={"verdict " + (TABLE5[c.key][dim][1] === "Inconclusive" ? "q" : "")}>{TABLE5[c.key][dim][1]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function WhereView({ data, inView, world, open }) {
  const ref = useRef(null);
  const [w, setW] = useState(800);
  const [hover, setHover] = useState(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const arts = data.articles.filter((a) => inView.has(a.id));
  const counts = new Map();
  for (const a of arts) for (const c of a.countries) { if (!counts.has(c)) counts.set(c, []); counts.get(c).push(a.id); }
  const geo = useMemo(() => feature(world, world.objects.countries).features.filter((g) => g.properties.name !== "Antarctica"), [world]);
  const h = Math.max(220, w * 0.5);
  const proj = geoNaturalEarth1().fitSize([w, h], { type: "FeatureCollection", features: geo });
  const path = geoPath(proj);
  const max = Math.max(1, ...[...counts.values()].map((v) => v.length));
  const shade = (n) => (n ? `color-mix(in oklab, var(--map-hi) ${Math.round(20 + 80 * Math.sqrt(n / max))}%, var(--map-lo))` : "var(--map-none)");
  const top = [...counts.entries()].sort((a, b) => b[1].length - a[1].length);
  const bins = [];
  for (let y = 1890; y < 2025; y += 5) bins.push({ y, ids: arts.filter((a) => a.year >= y && a.year < y + 5).map((a) => a.id) });
  const bmax = Math.max(1, ...bins.map((b) => b.ids.length));
  const tally = (k) => {
    const m = new Map();
    for (const a of arts) { const v = a[k] || "not reported"; if (!m.has(v)) m.set(v, []); m.get(v).push(a.id); }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  };
  return (
    <section>
      <h2>{top.length} countries studied, but {top[0] ? `${top[0][0] === "United States of America" ? "the USA" : top[0][0]} alone appears in ${top[0][1].length}` : "none in this selection"}</h2>
      <p className="sub">Shading counts articles that included participants from each country. It shows where the research was done, not how strongly people there link colours to emotions. Hover for counts, click for the articles.</p>
      <div className="wgrid">
        <div className="map" ref={ref} style={{ height: h }}>
          <svg width={w} height={h} role="img" aria-label="World map of article counts">
            {geo.map((g) => {
              const ids = counts.get(g.properties.name);
              return (
                <path key={g.id || g.properties.name} d={path(g)} fill={shade(ids?.length || 0)} className={ids ? "has" : ""}
                  onMouseEnter={() => setHover({ name: g.properties.name, n: ids?.length || 0 })} onMouseLeave={() => setHover(null)}
                  onClick={() => ids && open(`Articles with participants from ${g.properties.name}`, ids)} />
              );
            })}
          </svg>
          <div className="maptip">{hover ? <><b>{hover.name}</b> {hover.n} {hover.n === 1 ? "article" : "articles"}</> : "Hover a country"}</div>
        </div>
        <ol className="toplist">
          {top.slice(0, 12).map(([k, v]) => (
            <li key={k}><button className="link" onClick={() => open(`Articles with participants from ${k}`, v)}>{k === "United States of America" ? "USA" : k}</button><span>{v.length}</span></li>
          ))}
        </ol>
      </div>

      <h3 className="gap">Articles per five years</h3>
      <div className="timeline">
        {bins.map((b) => (
          <button key={b.y} className="tcol" onClick={() => b.ids.length && open(`Articles published ${b.y}–${b.y + 4}`, b.ids)} title={`${b.y}–${b.y + 4}: ${b.ids.length}`}>
            <span className="tv">{b.ids.length || ""}</span>
            <span className="tb" style={{ height: (100 * b.ids.length) / bmax + "%" }} />
            <span className="ty">{b.y % 20 === 10 ? b.y : ""}</span>
          </button>
        ))}
      </div>

      <div className="two gap">
        {[["presentationSub", "How colour was shown (visual studies)"], ["emotionMethodSub", "How emotion was measured"]].map(([k, t]) => {
          const rows = tally(k);
          const m = Math.max(1, ...rows.map((r) => r[1].length));
          return (
            <div key={k}>
              <h3>{t}</h3>
              <div className="bars">
                {rows.slice(0, 9).map(([v, ids]) => (
                  <button key={v} className="bar" onClick={() => open(`${t}: ${v}`, ids)}>
                    <span className="bl">{v === "not reported" && k === "presentationSub" ? "colour words / other" : v}</span>
                    <span className="bt"><span className="bf" style={{ width: (100 * ids.length) / m + "%", background: "var(--ink)" }} /></span>
                    <span className="bv">{ids.length}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function StudiesView({ data, inView }) {
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState(null);
  const finds = useMemo(() => {
    const m = new Map();
    for (const r of data.discrete) { if (!m.has(r.a)) m.set(r.a, new Map()); const x = m.get(r.a); if (!x.has(r.c)) x.set(r.c, new Set()); x.get(r.c).add(r.e); }
    return m;
  }, [data]);
  const s = q.trim().toLowerCase();
  const rows = data.articles.filter((a) => inView.has(a.id) && (!s || [a.authors, a.title, a.countryRaw, a.journal, String(a.year)].join(" ").toLowerCase().includes(s)));
  return (
    <section>
      <h2>{rows.length} articles in view</h2>
      <p className="sub">Search by author, title, country or year. Click a row to see which colours and emotions it linked.</p>
      <input id="q" className="search" type="search" placeholder="Search, e.g. Jonauskaite, Japan, 1957" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="scroll">
        <table className="stack studies">
          <thead><tr><th>Year</th><th>Authors</th><th>Title</th><th>Participants</th><th>N</th><th>Emotion measure</th></tr></thead>
          <tbody>
            {rows.map((a) => (
              <Fragment key={a.id}>
                <tr className="srow" onClick={() => setOpenId(openId === a.id ? null : a.id)}>
                  <td data-l="Year" className="num">{a.year}</td>
                  <td data-l="Authors">{a.authors}</td>
                  <td data-l="Title">{a.url ? <a href={a.url} onClick={(e) => e.stopPropagation()}>{a.title}</a> : a.title}</td>
                  <td data-l="Participants">{a.countries.length > 3 ? `${a.countries.length} countries` : a.countries.map((c) => (c === "United States of America" ? "USA" : c)).join(", ") || "Corpus study"}</td>
                  <td data-l="N" className="num">{fmt(a.n)}</td>
                  <td data-l="Emotion measure">{a.emotionMethodSub || a.emotionMethod}</td>
                </tr>
                {openId === a.id && (
                  <tr className="sdetail">
                    <td colSpan={6}>
                      <p><b>Colour shown as:</b> {a.presentation}{a.presentationSub ? ` (${a.presentationSub})` : ""} · <b>Task:</b> {a.task || "not recorded"}</p>
                      {finds.get(a.id) ? (
                        <div className="finds">
                          {[...finds.get(a.id).entries()].map(([c, es]) => (
                            <span key={c} className="find"><Chip c={CMAP[c]} size={14} /><b>{CMAP[c].name}</b> {[...es].join(", ")}</span>
                          ))}
                        </div>
                      ) : <p className="muted">No discrete emotion words recorded (this article used dimensions or other measures).</p>}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Drawer({ d, byId, close }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [close]);
  const arts = d.ids.map((i) => byId[i]).filter(Boolean).sort((a, b) => a.year - b.year);
  return (
    <div className="scrim" onClick={close}>
      <aside className="drawer" role="dialog" aria-label={d.title} onClick={(e) => e.stopPropagation()}>
        <div className="dh">
          <div><h3>{d.title}</h3><p className="muted">{arts.length} {arts.length === 1 ? "article" : "articles"}</p></div>
          <button className="x" onClick={close} aria-label="Close">×</button>
        </div>
        <ol className="alist">
          {arts.map((a) => (
            <li key={a.id}>
              <p className="am">{a.authors} ({a.year}) · {a.countries.length > 3 ? `${a.countries.length} countries` : a.countries.map((c) => (c === "United States of America" ? "USA" : c)).join(", ") || "corpus study"} · N = {fmt(a.n)}</p>
              <p className="at">{a.url ? <a href={a.url}>{a.title}</a> : a.title}</p>
              {d.terms?.get(a.id) && <p className="aw">Words used: {d.terms.get(a.id).join(", ")}</p>}
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
