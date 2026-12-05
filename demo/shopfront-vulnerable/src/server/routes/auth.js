// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains deliberately insecure patterns for demonstration. Not operational; never deploy.
const express = require("express");
const db = require("../db");
const { hashToken } = require("../utils/hash");
const { issueToken } = require("../utils/tokens");
const router = express.Router();

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const result = await db.query("SELECT id, password_hash FROM customers WHERE email = $1", [email]);
  const user = result.rows[0];
  if (!user || user.password_hash !== hashToken(password)) {
    return res.status(401).json({ error: "invalid credentials" });
  }
  res.cookie("session", issueToken(user));
  res.redirect(req.query.next);
});

module.exports = router;
