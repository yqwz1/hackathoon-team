import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Loading } from "./components/ui";
import { ScanProvider } from "./components/ScanContext";
import { Shell } from "./components/Shell";
import Assistant from "./pages/Assistant";
import FindingDetail from "./pages/FindingDetail";
import Findings from "./pages/Findings";
import Landing from "./pages/Landing";
import Methodology from "./pages/Methodology";
import Privacy from "./pages/Privacy";
import Progress from "./pages/Progress";
import Remediation from "./pages/Remediation";
import ReportPage from "./pages/Report";
import Start from "./pages/Start";

const ArchitectureMap = lazy(() => import("./pages/ArchitectureMap"));
const Dashboard = lazy(() => import("./pages/Dashboard"));

const scoped = (el: JSX.Element) => <ScanProvider><Suspense fallback={<Loading />}>{el}</Suspense></ScanProvider>;

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/start" element={<Start />} />
        <Route path="/scan/:id/progress" element={<Progress />} />
        <Route path="/scan/:id" element={scoped(<Dashboard />)} />
        <Route path="/scan/:id/findings" element={scoped(<Findings />)} />
        <Route path="/scan/:id/findings/:fid" element={scoped(<FindingDetail />)} />
        <Route path="/scan/:id/map" element={scoped(<ArchitectureMap />)} />
        <Route path="/scan/:id/assistant" element={scoped(<Assistant />)} />
        <Route path="/scan/:id/remediation" element={scoped(<Remediation />)} />
        <Route path="/scan/:id/report" element={scoped(<ReportPage />)} />
        <Route path="/methodology" element={<Methodology />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
