// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains deliberately insecure patterns for demonstration. Not operational; never deploy.
const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

// Download a PDF invoice
router.get("/:file", (req, res) => {
  const data = fs.readFileSync(path.join(__dirname, "../../invoices/", req.params.file));
  res.type("application/pdf").send(data);
});

module.exports = router;
