import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense, Component, type ReactNode } from 'react';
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

/** Recover from stale service-worker chunk maps after deploys */
class ChunkErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    const msg = error?.message || '';
    const isChunk =
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      msg.includes('Loading chunk');
    if (isChunk && !sessionStorage.getItem('csb_chunk_reload')) {
      sessionStorage.setItem('csb_chunk_reload', '1');
      // Clear caches then hard-reload so the browser picks the new deploy
      const clear = async () => {
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
          const regs = await navigator.serviceWorker?.getRegistrations();
          if (regs) {
            await Promise.all(regs.map((r) => r.unregister()));
          }
        } catch {
          /* ignore */
        }
        window.location.reload();
      };
      void clear();
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm font-bold text-kitchen-brown">Updating app cache…</p>
          <p className="text-xs text-kitchen-brown/60 max-w-sm">
            A new version was deployed. If this message stays, hard-refresh (Ctrl+Shift+R) or clear site data for this site.
          </p>
          <button
            type="button"
            className="px-4 py-2 bg-kitchen-terracotta text-cream text-xs font-bold rounded-xl cursor-pointer"
            onClick={() => window.location.reload()}
          >
            Reload now
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <HashRouter>
      <Layout>
        <ChunkErrorBoundary>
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
        </ChunkErrorBoundary>
      </Layout>
    </HashRouter>
  );
}

export default App;