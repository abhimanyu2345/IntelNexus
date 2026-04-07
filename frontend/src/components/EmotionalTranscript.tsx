import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface EmotionSegment {
    text: string;
    emotion: string;
}

interface Props {
    meetingId: number;
}

const EMOTION_CONFIG: Record<string, { color: string; bg: string; border: string; emoji: string; label: string }> = {
    happy: { color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.25)', emoji: '😊', label: 'Happy' },
    excited: { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.25)', emoji: '🤩', label: 'Excited' },
    neutral: { color: '#94a3b8', bg: 'rgba(148,163,184,0.06)', border: 'rgba(148,163,184,0.15)', emoji: '😐', label: 'Neutral' },
    confused: { color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)', border: 'rgba(139,92,246,0.25)', emoji: '😕', label: 'Confused' },
    frustrated: { color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.25)', emoji: '😤', label: 'Frustrated' },
    angry: { color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.25)', emoji: '😠', label: 'Angry' },
    sad: { color: '#3b82f6', bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.25)', emoji: '😔', label: 'Sad' },
};

const DEFAULT_CONFIG = { color: '#94a3b8', bg: 'rgba(148,163,184,0.06)', border: 'rgba(148,163,184,0.15)', emoji: '💬', label: 'Unknown' };

export default function EmotionTranscript({ meetingId }: Props) {
    const [segments, setSegments] = useState<EmotionSegment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeFilter, setActiveFilter] = useState<string | null>(null);

    useEffect(() => {
        setLoading(true);
        fetch(`http://127.0.0.1:8000/meetings/${meetingId}/emotions`)
            .then(res => {
                if (!res.ok) throw new Error('Failed to load emotion analysis');
                return res.json();
            })
            .then(data => {
                setSegments(data.segments);
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, [meetingId]);

    if (loading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)', padding: '3rem', justifyContent: 'center' }}>
                <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                Analysing emotions across transcript...
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ color: 'var(--danger)', padding: '2rem', textAlign: 'center' }}>
                {error}
            </div>
        );
    }

    // Build legend from emotions actually present
    const presentEmotions = [...new Set(segments.map(s => s.emotion))];

    const filtered = activeFilter ? segments.filter(s => s.emotion === activeFilter) : segments;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Legend / Filter Bar */}
            <div className="glass-panel" style={{ padding: '1rem 1.5rem' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Filter by emotion
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                        onClick={() => setActiveFilter(null)}
                        style={{
                            padding: '0.35rem 0.9rem',
                            borderRadius: '99px',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            border: '1px solid',
                            transition: 'all 0.15s',
                            background: activeFilter === null ? 'rgba(255,255,255,0.1)' : 'transparent',
                            borderColor: activeFilter === null ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)',
                            color: 'var(--text-main)',
                        }}
                    >
                        All
                    </button>
                    {presentEmotions.map(emotion => {
                        const cfg = EMOTION_CONFIG[emotion] ?? DEFAULT_CONFIG;
                        const isActive = activeFilter === emotion;
                        return (
                            <button
                                key={emotion}
                                onClick={() => setActiveFilter(isActive ? null : emotion)}
                                style={{
                                    padding: '0.35rem 0.9rem',
                                    borderRadius: '99px',
                                    fontSize: '0.8rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    border: `1px solid`,
                                    transition: 'all 0.15s',
                                    background: isActive ? cfg.bg : 'transparent',
                                    borderColor: isActive ? cfg.color : cfg.border,
                                    color: isActive ? cfg.color : 'var(--text-muted)',
                                }}
                            >
                                {cfg.emoji} {cfg.label}
                                <span style={{ marginLeft: '0.4rem', opacity: 0.6, fontSize: '0.7rem' }}>
                                    ({segments.filter(s => s.emotion === emotion).length})
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Transcript Segments */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {filtered.map((seg, i) => {
                    const cfg = EMOTION_CONFIG[seg.emotion] ?? DEFAULT_CONFIG;
                    return (
                        <div
                            key={i}
                            style={{
                                display: 'flex',
                                gap: '1rem',
                                alignItems: 'flex-start',
                                padding: '0.875rem 1.25rem',
                                borderRadius: '10px',
                                background: cfg.bg,
                                border: `1px solid ${cfg.border}`,
                                transition: 'all 0.15s',
                            }}
                        >
                            {/* Emotion indicator */}
                            <div style={{
                                flexShrink: 0,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '0.25rem',
                                minWidth: '60px',
                            }}>
                                <span style={{ fontSize: '1.25rem' }}>{cfg.emoji}</span>
                                <span style={{
                                    fontSize: '0.65rem',
                                    fontWeight: 700,
                                    color: cfg.color,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                }}>
                                    {cfg.label}
                                </span>
                            </div>

                            {/* Left color bar */}
                            <div style={{
                                width: '3px',
                                borderRadius: '99px',
                                background: cfg.color,
                                alignSelf: 'stretch',
                                flexShrink: 0,
                                opacity: 0.7,
                            }} />

                            {/* Text */}
                            <p style={{
                                color: 'var(--text-main)',
                                lineHeight: 1.7,
                                fontSize: '0.9rem',
                                margin: 0,
                                flex: 1,
                            }}>
                                {seg.text}
                            </p>
                        </div>
                    );
                })}
            </div>

            <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </div>
    );
}