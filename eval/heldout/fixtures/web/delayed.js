export function schedule(action) {
  setTimeout("run('" + action + "')", 500); // EXPECT manaa.code-injection.eval-dynamic
}
