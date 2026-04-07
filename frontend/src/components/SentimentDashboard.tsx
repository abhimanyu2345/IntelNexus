import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, CartesianGrid, Legend
} from 'recharts';
import { type Meeting } from '../services/api';

interface Props {
  meeting: Meeting;
}

export default function SentimentDashboard({ meeting }: Props) {
  // Parse segmented sentiment if available
  let segmentedData: any[] = [];
  let counts = { positive: 0, neutral: 0, negative: 0 };

  try {
    if (meeting.sentiment_json) {
      const parsed = JSON.parse(meeting.sentiment_json);
      segmentedData = parsed.map((s: any, index: number) => {
        // Calculate a more granular vibe score: 
        // Positive: 50 + (score * 40) -> up to 90
        // Negative: 50 - (score * 40) -> down to 10
        // Neutral: 50
        let vibe = 50;
        if (s.sentiment === 'Positive') {
          vibe = 50 + (s.score * 45);
          counts.positive++;
        } else if (s.sentiment === 'Negative') {
          vibe = 50 - (s.score * 45);
          counts.negative++;
        } else {
          counts.neutral++;
        }

        return {
          time: `Seg ${index + 1}`,
          vibe: Math.round(vibe),
          fullText: s.text
        };
      });
    }
  } catch (e) {
    console.error("Failed to parse sentiment_json", e);
  }

  // Fallback if no segments (use overall status)
  if (segmentedData.length === 0) {
    counts = {
      positive: meeting.sentiment === 'Positive' ? 1 : 0,
      neutral: meeting.sentiment === 'Neutral' ? 1 : 0,
      negative: meeting.sentiment === 'Negative' ? 1 : 0,
    };
  }

  // Bar chart data using real counts
  const sentimentData = [
    {
      name: 'Breakdown',
      positive: counts.positive,
      neutral: counts.neutral,
      negative: counts.negative,
    }
  ];

  // Timeline: use segmented data if available, otherwise fallback to a default
  const timelineData = segmentedData.length > 0 
    ? segmentedData 
    : [
        { time: 'Start', vibe: 50 },
        { time: 'End', vibe: meeting.sentiment === 'Positive' ? 80 : meeting.sentiment === 'Negative' ? 20 : 50 },
      ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Summary Card */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem', fontSize: '1.2rem', fontWeight: 600 }}>Meeting Summary</h3>
        <p style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>
          {meeting.summary || 'No summary available.'}
        </p>
      </div>

      {/* Vibe timeline (simplified from real overall sentiment) */}
      <div className="glass-panel" style={{ padding: '1.5rem', height: '300px' }}>
        <h3 style={{ marginBottom: '1.5rem', fontSize: '1.2rem', fontWeight: 600 }}>
          Meeting Vibe Score
          <span style={{ marginLeft: '0.75rem', fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 400 }}>
            (based on overall sentiment: {meeting.sentiment ?? 'Unknown'})
          </span>
        </h3>
        <ResponsiveContainer width="100%" height="80%">
          <AreaChart data={timelineData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorVibe" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="time" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: 'rgba(9, 9, 11, 0.9)', border: '1px solid var(--surface-border)', borderRadius: '8px' }}
              itemStyle={{ color: 'var(--text-main)' }}
            />
            <Area type="monotone" dataKey="vibe" stroke="var(--primary)" fillOpacity={1} fill="url(#colorVibe)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Sentiment breakdown bar */}
      <div className="glass-panel" style={{ padding: '1.5rem', height: '280px' }}>
        <h3 style={{ marginBottom: '1.5rem', fontSize: '1.2rem', fontWeight: 600 }}>Sentiment Breakdown</h3>
        <ResponsiveContainer width="100%" height="80%">
          <BarChart data={sentimentData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" vertical={false} />
            <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: 'var(--surface-hover)' }}
              contentStyle={{ backgroundColor: 'rgba(9, 9, 11, 0.9)', border: '1px solid var(--surface-border)', borderRadius: '8px' }}
            />
            <Legend wrapperStyle={{ paddingTop: '10px' }} />
            <Bar dataKey="positive" stackId="a" fill="var(--success)" radius={[0, 0, 4, 4]} />
            <Bar dataKey="neutral" stackId="a" fill="var(--warning)" />
            <Bar dataKey="negative" stackId="a" fill="var(--danger)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}