// Lazily loaded pages. Exposed as functions so the progress screen can download the results bundle while the scan runs:
// React Router wraps navigations in a transition, which keeps the previous screen visible until the next page's code
// has loaded — on a slow host that looked like a scan "stuck" after it had already finished.
export const loadDashboard = () => import("../pages/Dashboard");
export const loadArchitectureMap = () => import("../pages/ArchitectureMap");
export function prefetchResults() {
  loadDashboard().catch(() => undefined);
}
