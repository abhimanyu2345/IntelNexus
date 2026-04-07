import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';

import styles from './App.module.css';
import TopBar from './components/TopBar';
import Dashboard from './pages/Dashboard';
import UploadPortal from './pages/UploadPortal';
import MeetingDetail from './pages/MeetingDetail';

function App() {
  return (
    <div className={styles.appContainer}>
      <Sidebar />
      <div className={styles.mainContent}>
        <TopBar />
        <div className={styles.pageContainer}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload" element={<UploadPortal />} />
            <Route path="/meetings/:id" element={<MeetingDetail />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default App;
