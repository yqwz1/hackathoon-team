const jsonwebtoken = require("jsonwebtoken");
module.exports = (req, res, next) => {
  req.claims = jsonwebtoken.verify(req.headers.authorization, "another-heldout-literal"); // EXPECT manaa.secrets.hardcoded-jwt-secret
  next();
};
