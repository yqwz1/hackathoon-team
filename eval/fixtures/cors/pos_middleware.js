const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors({ origin: "*" })); // EXPECT manaa.cors.wildcard-origin
module.exports = app;
