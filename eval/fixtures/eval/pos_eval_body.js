function calc(req, res) {
  res.json({ result: eval(req.body.expression) }); // EXPECT manaa.code-injection.eval-dynamic
}
module.exports = calc;
