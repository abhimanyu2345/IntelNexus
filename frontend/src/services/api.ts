const BASE_URL = 'http://127.0.0.1:8000';

export interface ActionItem {
  id: number;
  meeting_id: number;
  description: string;
  assignee?: string;
  deadline?: string;
  status: string;
}

export interface Decision {
  id: number;
  meeting_id: number;
  description: string;
}

export interface Meeting {
  id: number;
  filename: string;
  upload_date: string;
  content: string;
  sentiment: string | null;
  sentiment_json: string | null;
  summary: string | null;
  graph_json: string | null;
  status: 'processing' | 'completed' | 'failed';
  action_items: ActionItem[];
  decisions: Decision[];
}

export interface DashboardSummary {
  metrics: {
    total_meetings: number;
    total_action_items: number;
    total_decisions: number;
  };
  sentiment_breakdown: {
    Positive: number;
    Neutral: number;
    Negative: number;
  };
}

export const api = {
  uploadTranscripts: async (files: File[]): Promise<Meeting[]> => {
    // Current backend only handles one file per request easily, so we process sequentially
    const results: Meeting[] = [];
    for (const file of files) {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch(`${BASE_URL}/upload/`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        throw new Error(`Upload failed matching ${file.name}`);
      }
      results.push(await response.json());
    }
    return results;
  },

  getMeetings: async (): Promise<Meeting[]> => {
    const response = await fetch(`${BASE_URL}/meetings/`);
    if (!response.ok) throw new Error('Failed to fetch meetings');
    return await response.json();
  },

  getMeetingById: async (id: number | string): Promise<Meeting> => {
    const response = await fetch(`${BASE_URL}/meetings/${id}`);
    if (!response.ok) throw new Error('Failed to fetch meeting detail');
    return await response.json();
  },

  getDashboardSummary: async (): Promise<DashboardSummary> => {
    const response = await fetch(`${BASE_URL}/meetings/dashboard/summary`);
    if (!response.ok) throw new Error('Failed to fetch dashboard summary');
    return await response.json();
  },

  chat: async (query: string): Promise<{ answer: string; sources: string[] }> => {
    const response = await fetch(`${BASE_URL}/chat/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });
    if (!response.ok) throw new Error('Failed to process chat');
    return await response.json();
  }
};
