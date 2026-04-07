import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Loader2, Sparkles } from 'lucide-react';
import { api, type Meeting } from '../services/api';

import styles from './MeetingDetail.module.css';
import SentimentDashboard from '../components/SentimentDashboard';
import ActionItemTable from '../components/ActionItemTable';
import ChatbotPanel from '../components/ChatbotPanel';
import MeetingGraph from '../components/MeetingGraph';


export default function MeetingDetail() {
  const { id } = useParams();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [activeTab, setActiveTab] = useState<'insights' | 'actions' | 'transcript' | 'graph'>('insights');
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    if (id) {
      api.getMeetingById(id).then(m => setMeeting(m)).catch(console.error);
    }
  }, [id]);

  if (!meeting) {
    return (
      <div className={styles.loadingState}>
        <Loader2 size={32} className={styles.spinner} />
        <p>Loading Deep Insights...</p>
      </div>
    );
  }

  const dateStr = new Date(meeting.upload_date).toLocaleDateString();

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{meeting.filename}</h1>
          <div className={styles.meta}>
            <span className={styles.metaItem}><Calendar size={16} /> {dateStr}</span>
          </div>
        </div>
        <div className={styles.actions}>
          <button className={styles.secondaryBtn} onClick={() => setIsChatOpen(!isChatOpen)}>
            <Sparkles size={18} />
            Ask AI Copilot
          </button>
        </div>
      </header>

      <div className={styles.tabs}>
        {[
          { id: 'insights',   label: 'Summary & Sentiment' },
          { id: 'actions',    label: 'Decisions & Tasks' },
          { id: 'graph',      label: '🕸️ Knowledge Map' },
          { id: 'transcript', label: 'Raw Transcript' },
        ].map(tab => (
          <button
            key={tab.id}
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.div layoutId="indicator" className={styles.tabIndicator} />
            )}
          </button>
        ))}
      </div>

      <div className={styles.contentArea}>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'insights'   && <SentimentDashboard meeting={meeting} />}
          { activeTab === 'actions'    && <ActionItemTable meeting={meeting} /> }
          { activeTab === 'graph'      && <MeetingGraph meeting={meeting} /> }
          {activeTab === 'transcript' && (
            <div className="glass-panel" style={{ padding: '2rem', color: 'var(--text-muted)', whiteSpace: 'pre-wrap', maxHeight: '600px', overflowY: 'auto' }}>
              {meeting.content}
            </div>
          )}
        </motion.div>
      </div>

      <ChatbotPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
      />
    </div>
  );
}