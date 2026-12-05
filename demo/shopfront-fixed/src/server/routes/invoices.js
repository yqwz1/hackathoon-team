// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains the CORRECTED versions of the demo patterns. Not operational; never deploy.
const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

// Download a PDF invoice
router.get("/:file", (req, res) => {
  const base = path.resolve(__dirname, "../../invoices");
  const name = path.basename(String(req.params.file));
  const target = path.resolve(base, name);
  if (!target.startsWith(base + path.sep) || !name.endsWith(".pdf")) {
    return res.status(400).json({ error: "invalid invoice" });
  }
  const data = fs.readFileSync(target);
  res.type("application/pdf").send(data);
});

module.exports = router;
