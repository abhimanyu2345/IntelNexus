import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  FileText, Activity, TrendingUp, Calendar, Clock, Smile
} from 'lucide-react';
import { api, type Meeting, type DashboardSummary } from '../services/api';
import styles from './Dashboard.module.css';

import type { Variants } from 'framer-motion';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: 'spring', stiffness: 300, damping: 24 }
  }
};

export default function Dashboard() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getMeetings(), api.getDashboardSummary()])
      .then(([meetingsData, summaryData]) => {
        setMeetings(meetingsData);
        setSummary(summaryData);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  if (loading || !summary) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-muted)' }}>
        Loading insights...
      </div>
    );
  }

  const getSentimentBadge = (sentiment: string | null) => {
    if (sentiment === 'Positive') return styles.sentimentHigh;
    if (sentiment === 'Neutral') return styles.sentimentMedium;
    return styles.sentimentLow;
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <header className={styles.header}>
        <motion.h1 variants={itemVariants} className="gradient-text title">Welcome back, Admin</motion.h1>
        <motion.p variants={itemVariants} className={styles.subtitle}>
          Here's what your team achieved this week.
        </motion.p>
      </header>

      <div className={styles.statsGrid}>
        {[
          { icon: FileText, label: 'Transcripts', value: summary.metrics.total_meetings, color: 'var(--primary)' },
          { icon: Activity, label: 'Key Decisions', value: summary.metrics.total_decisions, color: 'var(--success)' },
          { icon: TrendingUp, label: 'Action Items', value: summary.metrics.total_action_items, color: 'var(--warning)' },
        ].map((stat, i) => (
          <motion.div key={i} variants={itemVariants} className={`${styles.statCard} glass-panel`}>
            <div className={styles.statIconContainer} style={{ color: stat.color }}>
              <stat.icon size={28} />
            </div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{stat.value}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div variants={itemVariants}>
        <h2 className={styles.sectionTitle}>
          <Clock size={20} className={styles.sectionTitleIcon} />
          Recent Ingestions
        </h2>

        <div className={styles.meetingsList}>
          {meetings.map((meeting) => {
            const dateStr = new Date(meeting.upload_date).toLocaleDateString();
            return (
              <Link to={`/meetings/${meeting.id}`} key={meeting.id}>
                <motion.div
                  className={styles.meetingItem}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <div className={styles.meetingIcon}>
                    <FileText size={24} />
                  </div>

                  <div className={styles.meetingDetails}>
                    <h3 className={styles.meetingTitle}>{meeting.filename}</h3>
                    <div className={styles.meetingMeta}>
                      <span className={styles.metaItem}><Calendar size={14} /> Uploaded: {dateStr}</span>
                      {meeting.summary && <span className={styles.metaItem} style={{ textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden', maxWidth: '300px' }}>{meeting.summary}</span>}
                    </div>
                  </div>

                  <div className={`${styles.sentimentBadge} ${getSentimentBadge(meeting.sentiment)}`}>
                    <Smile size={14} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                    {meeting.sentiment || 'Unknown'}
                  </div>
                </motion.div>
              </Link>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}
