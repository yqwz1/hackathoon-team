// Lazily loaded pages. Exposed as functions so the progress screen can download the results bundle while the scan runs:
// React Router wraps navigations in a transition, which keeps the previous screen visible until the next page's code
// has loaded — on a slow host that looked like a scan "stuck" after it had already finished.
export const loadDashboard = () => import("../pages/Dashboard");
export const loadArchitectureMap = () => import("../pages/ArchitectureMap");
export const loadProgress = () => import("../pages/Progress");
export const loadStart = () => import("../pages/Start");
export const loadFindings = () => import("../pages/Findings");
export const loadFindingDetail = () => import("../pages/FindingDetail");
export const loadAssistant = () => import("../pages/Assistant");
export const loadRemediation = () => import("../pages/Remediation");
export const loadReport = () => import("../pages/Report");
export const loadMethodology = () => import("../pages/Methodology");
export const loadPrivacy = () => import("../pages/Privacy");
export function prefetchResults() {
  loadProgress().catch(() => undefined);
  loadDashboard().catch(() => undefined);
}
/** After the landing page has painted and the browser is idle, fetch the demo flow's code in the background so the
 *  first click still feels instant. Skipped when the visitor has asked the browser to save data. */
export function prefetchWhenIdle() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  // Only the two small screens on the way into the demo; the results bundle is fetched when a scan starts.
  const run = () => { [loadStart, loadProgress].forEach((f) => f().catch(() => undefined)); };
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  const later = () => setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(run, { timeout: 4000 }) : run()), 2500);
  if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
}
