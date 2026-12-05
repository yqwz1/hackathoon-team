function go(res, url) { res.redirect(url); }
module.exports = (req, res) => go(res, req.query.to); // EXPECT manaa.open-redirect.request-input
