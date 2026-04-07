import { Link, useLocation } from 'react-router-dom';
import { Home, UploadCloud, Zap } from 'lucide-react';
import styles from './Sidebar.module.css';

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <Zap className={styles.brandIcon} size={28} strokeWidth={2.5} />
        <span className={styles.brandText}>IntelNexus</span>
      </div>

      <nav className={styles.navSection}>
        <Link 
          to="/" 
          className={`${styles.navLink} ${location.pathname === '/' ? styles.active : ''}`}
        >
          <Home className={styles.icon} />
          Dashboard
        </Link>
        <Link 
          to="/upload" 
          className={`${styles.navLink} ${location.pathname === '/upload' ? styles.active : ''}`}
        >
          <UploadCloud className={styles.icon} />
          Upload Transcripts
        </Link>
      </nav>

      <div className={styles.spacer} />

      <div className={styles.userProfile}>
        <div className={styles.avatar}>IN</div>
        <div className={styles.userInfo}>
          <span className={styles.userName}>Test User</span>
          <span className={styles.userRole}>Admin</span>
        </div>
      </div>
    </aside>
  );
}
