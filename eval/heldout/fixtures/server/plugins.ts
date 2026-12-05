export function load(source: string) {
  const fn = Function("module", source); // EXPECT manaa.code-injection.eval-dynamic
  return fn({});
}
