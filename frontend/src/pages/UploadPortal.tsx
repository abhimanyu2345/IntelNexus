import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, File, X, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import styles from './UploadPortal.module.css';

export default function UploadPortal() {
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFiles = Array.from(e.dataTransfer.files);
      setFiles(prev => [...prev, ...droppedFiles]);
    }
  }, []);

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const results = await api.uploadTranscripts(files);
      if (results.length > 0) {
        startPolling(results[0].id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed. Please try again.';
      setError(msg);
      setUploading(false);
    }
  };

  const startPolling = (id: number) => {
    const interval = setInterval(async () => {
      try {
        const meeting = await api.getMeetingById(id);
        if (meeting.status === 'completed') {
          clearInterval(interval);
          setSuccess(true);
          setTimeout(() => navigate(`/meetings/${id}`), 1500);
        } else if (meeting.status === 'failed') {
          clearInterval(interval);
          setError("AI analysis failed. Please try again or check transcript format.");
          setUploading(false);
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 2000);
  };

  return (
    <div className={styles.container}>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className={styles.header}
      >
        <h1 className={styles.title}>Upload Transcripts</h1>
        <p className={styles.subtitle}>
          Drag and drop your meeting transcripts (.txt, .md, or .vtt). Our AI will instantly extract insights, decisions, and action items.
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {success ? (
          <motion.div
            key="success"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={styles.successMessage}
          >
            <div className={styles.successIcon}><CheckCircle size={64} /></div>
            <h2 className={styles.successTitle}>Analysis Complete!</h2>
            <p className={styles.successSubtitle}>Your intelligence hub has been updated.</p>
          </motion.div>
        ) : uploading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={styles.loadingContainer}
          >
            <div className={styles.loaderWrapper}>
              <div className={styles.loaderRing}></div>
              <Loader2 size={48} className={styles.loaderIcon} />
            </div>
            <h2 className={styles.loadingTitle}>Transforming your meeting...</h2>
            <p className={styles.loadingSubtitle}>
              Our AI is extracting entities, mapping relationships, and calculating sentiment. 
              This typically takes a few seconds.
            </p>
            <div className={styles.progressBarContainer}>
              <motion.div 
                className={styles.progressBar}
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 15, ease: "linear" }}
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <div
              className={`${styles.dropzone} ${dragActive ? styles.dropzoneActive : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <div className={styles.uploadIcon}>
                <UploadCloud size={48} />
              </div>
              <p className={styles.dropPrimary}>Drag & Drop files here</p>
              <p className={styles.dropSecondary}>Supports .txt, .md, and .vtt files</p>

              <input
                type="file"
                multiple
                accept=".txt,.md,.vtt"
                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                onChange={(e) => {
                  if (e.target.files) {
                    setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                  }
                }}
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  color: 'var(--danger)', marginTop: '1rem',
                  background: 'var(--danger-bg)', padding: '0.75rem 1.25rem',
                  borderRadius: '10px', border: '1px solid rgba(239,68,68,0.3)'
                }}
              >
                <AlertCircle size={18} />
                {error}
              </motion.div>
            )}

            {files.length > 0 && (
              <div className={styles.fileList}>
                {files.map((file, i) => (
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={styles.fileItem}
                    key={i}
                  >
                    <File color="var(--primary)" />
                    <div className={styles.fileInfo}>
                      <div className={styles.fileName}>{file.name}</div>
                      <div className={styles.fileSize}>{(file.size / 1024).toFixed(1)} KB</div>
                    </div>
                    <button onClick={() => removeFile(i)} style={{ color: 'var(--text-muted)' }}>
                      <X size={20} />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}

            <button
              className={styles.uploadBtn}
              onClick={handleUpload}
              disabled={files.length === 0 || uploading}
            >
              {uploading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Loader2 className={styles.spinner} /> Processing AI Pipeline...
                </span>
              ) : (
                `Process ${files.length} Transcript${files.length !== 1 ? 's' : ''}`
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}