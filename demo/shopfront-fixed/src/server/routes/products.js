// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains the CORRECTED versions of the demo patterns. Not operational; never deploy.
const express = require("express");
const db = require("../db");
const router = express.Router();

// Search products by name
router.get("/search", async (req, res) => {
  const result = await db.query("SELECT id, name, price FROM products WHERE name ILIKE '%' || $1 || '%'", [String(req.query.q || "")]);
  res.json(result.rows);
});

// Product detail (safe: parameterised)
router.get("/:id", async (req, res) => {
  const result = await db.query("SELECT id, name, price FROM products WHERE id = $1", [req.params.id]);
  res.json(result.rows[0] || null);
});

module.exports = router;
