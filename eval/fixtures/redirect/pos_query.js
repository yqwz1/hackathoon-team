function after(req, res) {
  res.redirect(req.query.returnTo); // EXPECT manaa.open-redirect.request-input
}
module.exports = after;
