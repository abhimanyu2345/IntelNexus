import { Search, Bell, HelpCircle } from 'lucide-react';
import styles from './TopBar.module.css';

export default function TopBar() {
  return (
    <header className={styles.topbar}>
      <div className={styles.searchContainer}>
        <Search className={styles.searchIcon} size={18} />
        <input 
          type="text" 
          placeholder="Search semantic meetings, decisions, or speakers..." 
          className={styles.searchInput}
        />
      </div>

      <div className={styles.actions}>
        <button className={styles.actionBtn}>
          <HelpCircle size={20} />
        </button>
        <button className={styles.actionBtn}>
          <Bell size={20} />
          <span className={styles.badge} />
        </button>
      </div>
    </header>
  );
}
