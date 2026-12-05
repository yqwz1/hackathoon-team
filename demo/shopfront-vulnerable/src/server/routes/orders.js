// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains deliberately insecure patterns for demonstration. Not operational; never deploy.
const express = require("express");
const db = require("../db");
const { requireUser } = require("../utils/tokens");
const router = express.Router();

// Orders for the signed-in customer (safe: parameterised and scoped to user)
router.get("/", requireUser, async (req, res) => {
  const result = await db.query("SELECT id, total, status FROM orders WHERE customer_id = $1", [req.user.id]);
  res.json(result.rows);
});

module.exports = router;
