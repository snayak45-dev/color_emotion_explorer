// Values transcribed from Jonauskaite & Mohr (2025), Psychonomic Bulletin & Review 32:1457–1486.

export const COLOURS = [
  { key: "red", name: "Red", fill: "#d62a32" },
  { key: "orange", name: "Orange", fill: "#f07f1d" },
  { key: "yellow", name: "Yellow", fill: "#f5cc1f" },
  { key: "green", name: "Green", fill: "#2f9a4a" },
  { key: "greenblue", name: "Green–blue", fill: "#14a39a" },
  { key: "blue", name: "Blue", fill: "#2563c9" },
  { key: "purple", name: "Purple", fill: "#7a3c9e" },
  { key: "pink", name: "Pink", fill: "#f283b6" },
  { key: "brown", name: "Brown", fill: "#86552f" },
  { key: "white", name: "White", fill: "#ffffff" },
  { key: "grey", name: "Grey", fill: "#8d8d8d" },
  { key: "black", name: "Black", fill: "#111111" },
  { key: "light", name: "Light / bright", fill: "linear-gradient(135deg,#fff7d6,#d9f0ff)" },
  { key: "dark", name: "Dark", fill: "linear-gradient(135deg,#2b2140,#0f2a24)" },
  { key: "saturated", name: "Saturated", fill: "linear-gradient(135deg,#ff1f4b,#ffd400,#00b3ff)" },
  { key: "desaturated", name: "Desaturated", fill: "linear-gradient(135deg,#a89a93,#8f9a9a,#9b93a8)" },
];

// Table 5: n articles per dimension and the statistically supported direction.
export const TABLE5 = {
  red: { valence: [40, "Inconclusive"], arousal: [24, "High"], power: [14, "High"], discrete: 54 },
  orange: { valence: [19, "Inconclusive"], arousal: [13, "Inconclusive"], power: [7, "Inconclusive"], discrete: 17 },
  yellow: { valence: [32, "Positive"], arousal: [22, "High"], power: [12, "Inconclusive"], discrete: 41 },
  green: { valence: [36, "Positive"], arousal: [23, "Low"], power: [13, "Inconclusive"], discrete: 35 },
  greenblue: { valence: [4, "Positive"], arousal: [3, "Inconclusive"], power: [3, "Inconclusive"], discrete: 8 },
  blue: { valence: [39, "Positive"], arousal: [27, "Low"], power: [14, "Low"], discrete: 40 },
  purple: { valence: [24, "Inconclusive"], arousal: [16, "Inconclusive"], power: [11, "High"], discrete: 20 },
  pink: { valence: [8, "Positive"], arousal: [3, "Inconclusive"], power: [2, "Inconclusive"], discrete: 16 },
  brown: { valence: [13, "Negative"], arousal: [9, "Inconclusive"], power: [6, "Inconclusive"], discrete: 13 },
  white: { valence: [24, "Positive"], arousal: [15, "Low"], power: [9, "Inconclusive"], discrete: 23 },
  grey: { valence: [22, "Negative"], arousal: [13, "Low"], power: [8, "Low"], discrete: 20 },
  black: { valence: [22, "Negative"], arousal: [14, "Inconclusive"], power: [10, "High"], discrete: 28 },
  light: { valence: [19, "Positive"], arousal: [6, "Inconclusive"], power: [4, "Inconclusive"], discrete: 7 },
  dark: { valence: [19, "Negative"], arousal: [6, "Inconclusive"], power: [4, "Inconclusive"], discrete: 7 },
  saturated: { valence: [11, "Positive"], arousal: [5, "High"], power: [3, "Inconclusive"], discrete: 4 },
  desaturated: { valence: [11, "Inconclusive"], arousal: [5, "Inconclusive"], power: [3, "Inconclusive"], discrete: 4 },
};

// Tables 6–9: correspondences reported by at least 15% of the articles that studied a colour.
export const PRINTED = {
  red: { Anger: 38, Happiness: 15, Love: 14 },
  orange: { Happiness: 14, Amusement: 6, Pleasure: 5, Excitement: 5, Surprise: 3 },
  yellow: { Happiness: 37 },
  green: { Relaxation: 12, Happiness: 7, Envy: 6 },
  greenblue: { Pleasure: 5, Happiness: 4, Relief: 4 },
  blue: { Sadness: 21, Relaxation: 19, Happiness: 10, Comfort: 7 },
  purple: { Sadness: 6, Pride: 5, Relaxation: 3, Fear: 3, Love: 3, Power: 3 },
  pink: { Love: 11, Happiness: 10, Pleasure: 5, Amusement: 3 },
  brown: { Disgust: 6, Sadness: 4, Boredom: 2 },
  white: { Relaxation: 8, Happiness: 7, Hope: 4, Relief: 4 },
  grey: { Sadness: 15, Fear: 7, Boredom: 5, Disappointment: 5, Regret: 3, Tiredness: 3 },
  black: { Sadness: 21, Fear: 19, Anger: 11, Hate: 6, "Evil / cruelty": 6, Power: 5 },
};

// The abstract's summary, one line per colour.
export const SUMMARY = {
  red: "Empowering, high-arousal emotions, both positive and negative: anger and love.",
  orange: "Positive, high-arousal emotions such as joy and fun.",
  yellow: "Positive, high-arousal emotions. Joy above all: 9 in 10 articles that studied yellow.",
  green: "Positive, low-arousal emotions: relaxation and calm.",
  greenblue: "Positive, low-arousal emotions: contentment, joy and relief.",
  blue: "Positive, low-arousal emotions such as relaxation, yet half the articles also tied it to sadness.",
  purple: "Empowering emotions: power and pride, alongside sadness.",
  pink: "Positive emotions: love and joy.",
  brown: "Negative emotions: disgust and sadness.",
  white: "Positive, low-arousal emotions: relaxation, joy, hope and relief.",
  grey: "Negative, low-arousal emotions: sadness, boredom and disappointment.",
  black: "Negative, high-arousal emotions: sadness, fear and anger, plus power.",
  light: "Light colours go with positive emotions.",
  dark: "Dark colours go with negative emotions.",
  saturated: "Saturated colours go with positive, high-arousal emotions.",
  desaturated: "No reliable direction: only a handful of articles.",
};

export const PAPER = {
  articles: 132, participants: 42266, countries: 64, first: 1895, last: 2022,
  citation: "Jonauskaite, D., & Mohr, C. (2025). Do we feel colours? A systematic review of 128 years of psychological research linking colours and emotions. Psychonomic Bulletin & Review, 32, 1457–1486.",
  doi: "https://doi.org/10.3758/s13423-024-02615-z",
  osf: "https://osf.io/g5srf",
};
