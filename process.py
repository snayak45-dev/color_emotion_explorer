"""Turn the four OSF workbooks into one JSON file for the app."""
import json, re, sys, math
import pandas as pd

SRC = sys.argv[1]
OUT = sys.argv[2]

def clean(v):
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return None
    if isinstance(v, str):
        v = v.replace("﻿", "").strip()
        return v or None
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v

# ---------- countries ----------
ALIASES = {
    "usa": "United States of America", "the usa": "United States of America",
    "uk": "United Kingdom", "the uk": "United Kingdom",
    "korea": "South Korea", "south korea": "South Korea",
    "the netherlands": "Netherlands", "netherlands": "Netherlands",
    "turkish": "Turkey", "nogeria": "Nigeria",
    "hong kong (china)": "China", "macau": "China", "china": "China",
    "yugoslavia (belgrade, currently serbia)": "Serbia",
}
OVERRIDES = {
    12: ["United States of America", "Belgium", "Germany", "Italy", "Japan", "Turkey", "Netherlands", "Serbia"],
    14: ["United States of America", "France", "Belgium", "Netherlands", "Germany", "Sweden", "Finland",
         "Costa Rica", "Mexico", "Italy", "Serbia", "Croatia", "Greece", "Turkey", "Lebanon", "Iran",
         "Afghanistan", "India", "Bangladesh", "Thailand", "China", "Japan"],
    15: ["United States of America", "Mexico"],  # English and Tzeltal speakers
    19: ["Peru"],
    27: ["Austria", "Brazil", "Canada", "Colombia", "China", "Taiwan", "United States of America"],
    37: ["Japan", "Thailand", "China", "Taiwan", "Italy", "Sweden", "Spain"],
    97: ["United Kingdom", "China"],
    127: ["United States of America"],
}

def parse_countries(no, raw):
    if no in OVERRIDES:
        return OVERRIDES[no]
    if raw is None:
        return []
    s = raw.replace("?", "").replace("<", ",")
    s = re.sub(r"^\d+ countries:\s*", "", s)
    parts = re.split(r",|\band\b", s)
    out = []
    for p in parts:
        p = p.strip()
        if not p:
            continue
        name = ALIASES.get(p.lower(), p)
        if name not in out:
            out.append(name)
    return out

# ---------- colours ----------
COLOUR_KEYS = {
    "red": "red", "orange": "orange", "yellow": "yellow", "green": "green",
    "green-blue": "greenblue", "blue-green": "greenblue", "turquoise": "greenblue",
    "blue": "blue", "purple": "purple", "violet": "purple", "pink": "pink", "brown": "brown",
    "white": "white", "grey": "grey", "gray": "grey", "black": "black",
    "light": "light", "bright": "light", "dark": "dark",
    "saturated": "saturated", "desaturated": "desaturated",
}

def colour_key(s):
    if s is None:
        return None
    return COLOUR_KEYS.get(s.strip().lower().rstrip("?").strip())

# ---------- emotions ----------
EMOTION_RULES = [
    ("Happiness", r"^(happ|joy|cheer|merry|jovial|elat|bliss)"),
    ("Sadness", r"^(sad|depress|melanch|gloom|unhapp|sorrow|griev|grief|miser)"),
    ("Anger", r"^(anger|angry|rage|fury|enraged|mad\b|irritat)"),
    ("Fear", r"^(fear|afraid|scared|terr|fright|dread|panic)"),
    ("Love", r"^(love|affection|eros|romanc|romantic)"),
    ("Relaxation", r"^(relax|calm|peace|sooth|serene|quiet|tranquil)"),
    ("Pleasure", r"^(pleas|content|delight|satisf)"),
    ("Excitement", r"^(excit|enthus|stimulat|energ|lively|active|aroused)"),
    ("Amusement", r"^(amus|fun)"),
    ("Surprise", r"^(surpris|shock|astonish)"),
    ("Disgust", r"^(disgust|aversion)"),
    ("Boredom", r"^(bored|boring|dull)"),
    ("Relief", r"^relief"),
    ("Hope", r"^hope"),
    ("Envy", r"^(envy|jealous)"),
    ("Hate", r"^hat(e|red)"),
    ("Power", r"^(power|strong|masterful)"),
    ("Pride", r"^(pride|proud|triumph)"),
    ("Guilt", r"^guilt"),
    ("Shame", r"^(shame|embarrass)"),
    ("Regret", r"^(regret|remorse)"),
    ("Disappointment", r"^disappoint"),
    ("Comfort", r"^comfort"),
    ("Security", r"^(secur|safe|protect)"),
    ("Tenderness", r"^(tender|kind|gentle|soft|compassion)"),
    ("Interest", r"^interest"),
    ("Admiration", r"^admir"),
    ("Anxiety", r"^(anxi|nervous|worr|tense|stress)"),
    ("Contempt", r"^contempt"),
    ("Evil / cruelty", r"^(evil|cruel|malice)"),
    ("Hostility", r"^(hostil|defian|contrary)"),
    ("Distress", r"^(distress|disturb|agony|anguish|upset)"),
    ("Tiredness", r"^(tired|exhaust)"),
    ("Loneliness", r"^(lonel|empt)"),
    ("Death / doom", r"^(death|doom)"),
]

def emotion_of(label):
    head = label.strip().lower()
    for name, rx in EMOTION_RULES:
        if re.match(rx, head):
            return name
    first = re.split(r"[/,]", head)[0].strip()
    return first[:1].upper() + first[1:]

# ---------- load ----------
dem = pd.read_excel(f"{SRC}/DATA_OSF_demographic.xlsx")
met = pd.read_excel(f"{SRC}/DATA_OSF_methodology.xlsx")
met = met.set_index("No")

articles = []
for _, r in dem.iterrows():
    no = int(r["No"])
    m = met.loc[no]
    doi = clean(r["doi"])
    url = None
    if doi:
        url = doi if doi.startswith("http") else "https://doi.org/" + doi
    pres = clean(m["Colour presentation mode"])
    articles.append({
        "id": no, "code": clean(r["Code"]), "authors": clean(r["Authors"]), "year": int(r["Year"]),
        "journal": clean(r["Journal"]), "title": clean(r["Title"]), "url": url,
        "citations": clean(r["Citations (by end 2022)"]), "population": clean(r["Population"]),
        "n": clean(r["N (total)"]), "countryRaw": clean(r["Country"]),
        "countries": parse_countries(no, clean(r["Country"])),
        "area": clean(r["Country (area)"]),
        "presentation": pres,
        "presentationSub": clean(m["Colour presentation mode (sub-type)"]),
        "colourSystem": clean(m["Colour system"]),
        "nColours": clean(m["Number of colours"]),
        "emotionMethod": clean(m["Emotion assessment method (main 1)"]),
        "emotionMethodSub": clean(m["Emotion assessment method (sub-type 1)"]),
        "emotionMethod2": clean(m["Emotion assessment method (main 2)"]),
        "task": clean(m["Task to measure colour-emotion correspondence"]) if "Task to measure colour-emotion correspondence" in m.index else clean(m.iloc[-1]),
    })

# discrete terms: map each term to its concept label within the same article + colour
dis = pd.read_excel(f"{SRC}/DATA_OSF_colour-emotion_discrete_terms.xlsx")
discrete = []
labels_by_colour = {}
for _, r in dis.iterrows():
    col = colour_key(clean(r["Colour category"]))
    lab = clean(r["Affective concept"])
    if col and lab:
        labels_by_colour.setdefault(col, set()).add(lab)

unmatched = []
for _, r in dis.iterrows():
    col = colour_key(clean(r["Colour category"]))
    term = clean(r["Affective term"])
    if not col or not term:
        continue
    lab = clean(r["Affective concept"])
    if not lab:
        t = str(term).strip().lower()
        cands = [l for l in labels_by_colour.get(col, []) if t in [x.strip().lower() for x in re.split(r"[/,]", l)]]
        lab = cands[0] if cands else str(term)
        if not cands:
            unmatched.append((col, term))
    discrete.append({"a": int(r["No"]), "c": col, "label": lab, "e": emotion_of(lab), "t": str(term)})

# dimensions (long sheets)
SHEETS = {
    "Valence (positive)": ("valence", "positive"), "Valence (negative)": ("valence", "negative"),
    "Arousal (high)": ("arousal", "high"), "Arousal (low)": ("arousal", "low"),
    "Power (high)": ("power", "high"), "Power (low)": ("power", "low"),
}
dims = []
seen = set()
for sheet, (dim, d) in SHEETS.items():
    df = pd.read_excel(f"{SRC}/DATA_OSF_colour-emotion_dimensions.xlsx", sheet_name=sheet)
    for _, r in df.iterrows():
        col = colour_key(clean(r.iloc[11]))
        if not col:
            continue
        key = (int(r.iloc[0]), dim, d, col)
        if key in seen:
            continue
        seen.add(key)
        dims.append({"a": key[0], "dim": dim, "dir": d, "c": col})

json.dump({"articles": articles, "discrete": discrete, "dims": dims}, open(OUT, "w"), ensure_ascii=False)

# ---------- report ----------
from collections import Counter
cc = Counter(c for a in articles for c in a["countries"])
print("countries:", len(cc), cc.most_common(10))
print("participants:", sum(a["n"] or 0 for a in articles))
print("discrete rows:", len(discrete), "unmatched synonyms:", len(unmatched), unmatched[:10])
print("emotions:", Counter(x["e"] for x in discrete).most_common(45))
print("dims rows:", len(dims), Counter((x["dim"], x["dir"]) for x in dims))
print("other colour labels in dims:", set())
