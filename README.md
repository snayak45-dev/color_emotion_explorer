# Colour–Emotion Explorer

An interactive visual companion to the systematic review **_Do We Feel Colours?_** (Jonauskaite & Mohr, 2025). The review covers 132 studies, 42,266 participants and 64 countries.

The paper sums up 128 years of colour–emotion research in long static tables. This app turns the authors' article-level data into linked, filterable views, so readers can explore the findings and trace every number back to the studies behind it.

> CSE 578 Data Visualization project, Arizona State University

## Features

- **By colour**: pick any of 16 colour categories to see which emotions studies linked to it, as a share of the articles that studied that colour. A marker on each bar shows the value printed in the paper, and a side panel gives valence, arousal and power with the paper's statistical verdict.
- **Colour × emotion matrix**: a grid of 12 colours by 20 emotions that shows the many-to-many structure. One emotion spreads across many colours, and one colour carries many emotions.
- **Affective dimensions**: an interactive version of the paper's Figure 4, showing valence (pleasant vs unpleasant), arousal (calm vs excited) and power (weak vs in control) for every colour.
- **Where and when**: a world map of how many articles came from each country, a publication timeline, and breakdowns of how colour was shown and how emotion was measured. The map shows research coverage, not how people in each country feel.
- **All articles**: a searchable table of the 132 articles. Expand any row to see the colours and emotions it reported.
- **Drill down anywhere**: click any bar, circle, country or year to list the studies behind it, with links and the exact emotion words each study used.
- **Global filters**: filter every view at once by colour presentation (visual vs verbal), emotion measure, region and publication year. One click isolates the 9 studies that measured felt emotion (induced mood or body signals) rather than association, which is the review's central distinction.

## Tech stack

- **React 18** and **Vite** for the front end
- **d3-geo** and **topojson-client** for the world map ([world-atlas](https://github.com/topojson/world-atlas), 110m)
- **Python** (pandas, openpyxl) for data cleaning

## Project structure

```
├── process.py          # Cleans the 4 OSF workbooks into public/data.json
├── public/
│   ├── data.json       # Articles, colour–emotion links, dimension records
│   └── world.json      # World map geometry
├── src/
│   ├── App.jsx         # Views, filters, drill-down drawer
│   ├── paper.js        # Values from the paper (Table 5, Tables 6–9, abstract)
│   ├── styles.css
│   └── main.jsx
├── index.html
└── vite.config.js
```

## Getting started

Requires Node.js 18 or newer.

```bash
git clone https://github.com/<your-username>/<repo-name>.git
cd <repo-name>
npm install
npx vite          # dev server at http://localhost:5173
npx vite build    # static build in dist/
```

### Regenerating the data

Download the four workbooks from the authors' [OSF repository](https://osf.io/g5srf), then run:

```bash
pip install pandas openpyxl
python3 process.py path/to/osf-folder public/data.json
```

## Data notes

- **Counts are computed from the OSF records** and sometimes differ slightly from the printed tables. For example, black–fear is 19 of 28 articles in the paper and 15 of 29 in the OSF data. The app shows both values side by side.
- **Emotion words are grouped into broader concepts** for this tool; for example, *fury*, *rage* and *angry* all count as Anger. The grouping rules are in `process.py`, and the app always shows the original words.
- **Four articles in the data are dated 2023** and are included, so the total stays at 132.

## Source and credits

Jonauskaite, D., & Mohr, C. (2025). Do we feel colours? A systematic review of 128 years of psychological research linking colours and emotions. *Psychonomic Bulletin & Review, 32*, 1457–1486. https://doi.org/10.3758/s13423-024-02615-z

The data belongs to the original authors and is available on [OSF](https://osf.io/g5srf). Check the OSF page for its terms of use before redistributing it.
