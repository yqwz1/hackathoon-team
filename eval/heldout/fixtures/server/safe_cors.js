const cors = require("cors");
const allowed = (process.env.ORIGINS || "").split(",");
module.exports = cors({ origin: allowed, credentials: true });
