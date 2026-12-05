// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains deliberately insecure patterns for demonstration. Not operational; never deploy.
const express = require("express");
const cors = require("cors");
const corsOptions = require("./corsOptions");
const products = require("./routes/products");
const orders = require("./routes/orders");
const invoices = require("./routes/invoices");
const auth = require("./routes/auth");

const app = express();
app.use(express.json());
app.use(cors(corsOptions));
app.use("/api/products", products);
app.use("/api/orders", orders);
app.use("/api/invoices", invoices);
app.use("/api/auth", auth);

module.exports = app;
