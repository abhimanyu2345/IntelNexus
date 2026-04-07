import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Bot, User, Loader2, Quote } from 'lucide-react';
import { api } from '../services/api';
import styles from './ChatbotPanel.module.css';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
}

export default function ChatbotPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    { id: 'initial', role: 'assistant', content: 'Hi! I am your Meeting Copilot. Ask me anything about your meetings.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const query = input;
    setInput('');
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: query }]);
    setLoading(true);

    try {
      const response = await api.chat(query);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: response.answer,
        sources: response.sources,
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: 400, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 400, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className={styles.panel}
        >
          <div className={styles.header}>
            <div className={styles.headerTitle}>
              <Bot className={styles.botIcon} />
              AI Copilot
            </div>
            <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
          </div>

          <div className={styles.messagesContainer} ref={scrollRef}>
            {messages.map(msg => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={msg.id}
                className={`${styles.messageWrapper} ${msg.role === 'user' ? styles.wrapperUser : styles.wrapperAssistant}`}
              >
                {msg.role === 'assistant' && <div className={styles.avatarBot}><Bot size={16} /></div>}

                <div className={`${styles.bubble} ${msg.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant}`}>
                  {msg.content}

                  {msg.sources && msg.sources.length > 0 && (
                    <div className={styles.citations}>
                      <div className={styles.citationTitle}><Quote size={12} /> Sources:</div>
                      {msg.sources.map((src, i) => (
                        <div key={i} className={styles.citationItem}>{src}</div>
                      ))}
                    </div>
                  )}
                </div>

                {msg.role === 'user' && <div className={styles.avatarUser}><User size={16} /></div>}
              </motion.div>
            ))}

            {loading && (
              <div className={`${styles.messageWrapper} ${styles.wrapperAssistant}`}>
                <div className={styles.avatarBot}><Loader2 size={16} className={styles.spinner} /></div>
                <div className={`${styles.bubble} ${styles.bubbleAssistant}`}>
                  <span className={styles.typingDot} style={{ animationDelay: '0ms' }} />
                  <span className={styles.typingDot} style={{ animationDelay: '200ms' }} />
                  <span className={styles.typingDot} style={{ animationDelay: '400ms' }} />
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className={styles.inputArea}>
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask a question about your meetings..."
              className={styles.input}
            />
            <button type="submit" disabled={!input.trim() || loading} className={styles.sendBtn}>
              <Send size={18} />
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}