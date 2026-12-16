import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Loading } from "./components/ui";
import { ChunkBoundary } from "./components/ChunkBoundary";
import { ScanProvider } from "./components/ScanContext";
import {
  loadArchitectureMap, loadAssistant, loadDashboard, loadFindingDetail, loadFindings, loadMethodology, loadPrivacy,
  loadProgress, loadRemediation, loadReport, loadStart,
} from "./lib/chunks";
import { useI18n } from "./lib/i18n";
import { Shell } from "./components/Shell";
import Landing from "./pages/Landing";

// Only the landing page ships in the first bundle; every other screen loads on demand (and is prefetched when idle).
const ArchitectureMap = lazy(loadArchitectureMap);
const Dashboard = lazy(loadDashboard);
const Start = lazy(loadStart);
const Progress = lazy(loadProgress);
const Findings = lazy(loadFindings);
const FindingDetail = lazy(loadFindingDetail);
const Assistant = lazy(loadAssistant);
const Remediation = lazy(loadRemediation);
const ReportPage = lazy(loadReport);
const Methodology = lazy(loadMethodology);
const Privacy = lazy(loadPrivacy);

function Scoped({ el }: { el: JSX.Element }) {
  const { t } = useI18n();
  return <ChunkBoundary message={t("progress.chunkFail")} retry={t("common.retry")}><ScanProvider><Suspense fallback={<Loading />}>{el}</Suspense></ScanProvider></ChunkBoundary>;
}
const scoped = (el: JSX.Element) => <Scoped el={el} />;
function Page({ el }: { el: JSX.Element }) {
  const { t } = useI18n();
  return <ChunkBoundary message={t("progress.chunkFail")} retry={t("common.retry")}><Suspense fallback={<Loading />}>{el}</Suspense></ChunkBoundary>;
}
const page = (el: JSX.Element) => <Page el={el} />;

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/start" element={page(<Start />)} />
        <Route path="/scan/:id/progress" element={page(<Progress />)} />
        <Route path="/scan/:id" element={scoped(<Dashboard />)} />
        <Route path="/scan/:id/findings" element={scoped(<Findings />)} />
        <Route path="/scan/:id/findings/:fid" element={scoped(<FindingDetail />)} />
        <Route path="/scan/:id/map" element={scoped(<ArchitectureMap />)} />
        <Route path="/scan/:id/assistant" element={scoped(<Assistant />)} />
        <Route path="/scan/:id/remediation" element={scoped(<Remediation />)} />
        <Route path="/scan/:id/report" element={scoped(<ReportPage />)} />
        <Route path="/methodology" element={page(<Methodology />)} />
        <Route path="/privacy" element={page(<Privacy />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
