// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains the CORRECTED versions of the demo patterns. Not operational; never deploy.
// Options passed to the cors() middleware in index.js
const corsOptions = {
  origin: (process.env.ALLOWED_ORIGINS || "").split(","),
  credentials: true,
};

module.exports = corsOptions;
