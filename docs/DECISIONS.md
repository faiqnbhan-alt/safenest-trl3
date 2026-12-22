# Decisions

Choices made while building without supervision. Newest last.

| # | Decision | Why |
|---|---|---|
| 1 | Project lives in a short path (`~/safenest-trl3`) | The first folder's path was so long that TypeScript crashed on Windows |
| 2 | TypeScript 6.0 instead of 7 | `typescript-eslint` supports versions below 6.1 only |
| 3 | Node's built-in SQLite (`node:sqlite`) | No native compile step. Needs Node 22.18 or later |
| 4 | Gemini instead of Claude for live mode | Requested by the team lead. Default model `gemini-3.5-flash-lite` |
| 5 | Fonts are bundled from npm | The demo must work with no internet |
| 6 | Personas, labels and split were committed before the engine | So the evaluation order can be checked in git history |
| 7 | 60 single-message crisis probes added to the 45 personas | Personas alone contain too few crisis messages to test the detector properly |
| 8 | The held-out split was kept as the seed produced it, even though no English or Malay "rising to High" persona landed in it | Re-rolling the seed until it looks good would bias the result |
