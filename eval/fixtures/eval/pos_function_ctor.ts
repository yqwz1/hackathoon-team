export function compile(rule: string) {
  return new Function("order", "return " + rule); // EXPECT manaa.code-injection.eval-dynamic
}
