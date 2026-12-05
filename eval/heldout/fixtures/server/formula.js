function evaluate(expr) {
  return eval("(" + expr + ")"); // EXPECT manaa.code-injection.eval-dynamic
}
module.exports = evaluate;
