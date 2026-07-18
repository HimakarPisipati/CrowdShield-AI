import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DashboardLayout } from './layouts/DashboardLayout';
import { Dashboard } from './pages/Dashboard';
import { Analytics } from './pages/Analytics';
import { LiveCamera } from './pages/LiveCamera';
import { VideoUpload } from './pages/VideoUpload';
import { SyntheticSentinel } from './pages/SyntheticSentinel';

import { Heatmap } from './pages/Heatmap';
import { Settings } from './pages/Settings';
import { About } from './pages/About';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="heatmap" element={<Heatmap />} />
          <Route path="live-camera" element={<LiveCamera />} />
          <Route path="video-upload" element={<VideoUpload />} />
          <Route path="synthetic-sentinel" element={<SyntheticSentinel />} />
          <Route path="settings" element={<Settings />} />
          <Route path="about" element={<About />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
