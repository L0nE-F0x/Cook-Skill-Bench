import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Layout } from './components/Layout';

const Dashboard = lazy(() =>
  import('./views/Dashboard').then((m) => ({ default: m.Dashboard }))
);
const Techniques = lazy(() =>
  import('./views/Techniques').then((m) => ({ default: m.Techniques }))
);
const Drills = lazy(() =>
  import('./views/Drills').then((m) => ({ default: m.Drills }))
);
const Logbook = lazy(() =>
  import('./views/Logbook').then((m) => ({ default: m.Logbook }))
);
const Progress = lazy(() =>
  import('./views/Progress').then((m) => ({ default: m.Progress }))
);

function RouteFallback() {
  return (
    <div className="flex items-center justify-center min-h-[40vh]">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-kitchen-terracotta" />
    </div>
  );
}

function App() {
  return (
    <HashRouter>
      <Layout>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/techniques" element={<Techniques />} />
            <Route path="/drills" element={<Drills />} />
            <Route path="/logbook" element={<Logbook />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
    </HashRouter>
  );
}

export default App;