export interface Meeting {
  id: string;
  title: string;
  date: string;
  wordCount: number;
  speakersCount: number;
  overallSentimentScore: number; 
}

export interface ActionItem {
  id: string;
  type: 'decision' | 'action_item';
  description: string;
  assignee?: string;
  dueDate?: string;
}

export interface SentimentDataPoint {
  time: string;
  vibe: number;
  speaker: string;
}

export interface SpeakerSentiment {
  name: string;
  positive: number;
  negative: number;
  neutral: number;
}

// Mock Data
export const mockMeetings: Meeting[] = [
  { id: '1', title: 'Q3 Product Strategy Alignment', date: '2025-08-15', wordCount: 4320, speakersCount: 4, overallSentimentScore: 78 },
  { id: '2', title: 'Sprint Retrospective & Kickoff', date: '2025-08-18', wordCount: 3100, speakersCount: 5, overallSentimentScore: 65 },
  { id: '3', title: 'Marketing Campaign Launch Sync', date: '2025-08-22', wordCount: 1850, speakersCount: 3, overallSentimentScore: 88 },
];

export const mockActionItems: Record<string, ActionItem[]> = {
  '1': [
    { id: 'a1', type: 'decision', description: 'Pivot Q3 focus entirely to Enterprise features.' },
    { id: 'a2', type: 'action_item', description: 'Draft updated API architecture spec', assignee: 'Sarah J.', dueDate: 'Aug 20' },
    { id: 'a3', type: 'action_item', description: 'Schedule sync with Enterprise client advisory board', assignee: 'Michael T.', dueDate: 'Aug 25' }
  ],
  '2': [
    { id: 'b1', type: 'decision', description: 'Adopt new deployment pipeline taking effect next week.' },
    { id: 'b2', type: 'action_item', description: 'Migrate staging server to new cluster', assignee: 'DevOps Team', dueDate: 'Aug 21' }
  ]
};

export const mockSentimentTimeline: Record<string, SentimentDataPoint[]> = {
  '1': [
    { time: '00:00', vibe: 60, speaker: 'Sarah' },
    { time: '05:00', vibe: 50, speaker: 'Mike' },
    { time: '10:00', vibe: 40, speaker: 'Sarah' },
    { time: '15:00', vibe: 30, speaker: 'Alex' }, // conflict rising
    { time: '20:00', vibe: 20, speaker: 'Mike' }, 
    { time: '25:00', vibe: 70, speaker: 'Sarah' }, // resolution
    { time: '30:00', vibe: 85, speaker: 'Alex' },
    { time: '35:00', vibe: 90, speaker: 'Alex' }
  ]
};

export const mockSpeakerSentiment: Record<string, SpeakerSentiment[]> = {
  '1': [
    { name: 'Sarah J.', positive: 65, neutral: 25, negative: 10 },
    { name: 'Michael T.', positive: 40, neutral: 40, negative: 20 },
    { name: 'Alex M.', positive: 20, neutral: 30, negative: 50 }
  ]
};

// Simulated API calls with small delays
export const api = {
  getMeetings: async (): Promise<Meeting[]> => {
    return new Promise((resolve) => setTimeout(() => resolve(mockMeetings), 600));
  },
  getMeetingById: async (id: string): Promise<Meeting | undefined> => {
    return new Promise((resolve) => setTimeout(() => resolve(mockMeetings.find(m => m.id === id)), 400));
  },
  getActionItems: async (id: string): Promise<ActionItem[]> => {
    return new Promise((resolve) => setTimeout(() => resolve(mockActionItems[id] || []), 500));
  },
  getSentiment: async (id: string): Promise<{ timeline: SentimentDataPoint[], speakers: SpeakerSentiment[] }> => {
    return new Promise((resolve) => setTimeout(() => resolve({
      timeline: mockSentimentTimeline[id] || [],
      speakers: mockSpeakerSentiment[id] || []
    }), 800));
  },
  uploadTranscripts: async (files: File[]): Promise<{ success: boolean, count: number }> => {
    return new Promise((resolve) => setTimeout(() => resolve({ success: true, count: files.length }), 2500));
  },
  chat: async (_query: string, _meetingId?: string): Promise<{ answer: string, citations: string[] }> => {
    return new Promise((resolve) => setTimeout(() => resolve({
      answer: "Based on the transcript, the API launch was delayed because the core caching layer failed its load testing benchmarks, requiring a rewrite of the Redis connection pool.",
      citations: [
        "15:32 - Alex: 'We can't launch yet. The Redis pool crashed under 10k CCU load test today.'",
        "15:45 - Sarah: 'Okay, decision made. We delay launch by 2 weeks and rewrite the caching layer.'"
      ]
    }), 1200));
  }
};
