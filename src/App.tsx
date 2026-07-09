import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './views/Dashboard';
import { Techniques } from './views/Techniques';
import { Drills } from './views/Drills';
import { Logbook } from './views/Logbook';
import { Progress } from './views/Progress';

function App() {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/techniques" element={<Techniques />} />
          <Route path="/drills" element={<Drills />} />
          <Route path="/logbook" element={<Logbook />} />
          <Route path="/progress" element={<Progress />} />
          {/* Catch-all route redirecting to dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}

export default App;
