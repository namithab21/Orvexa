import type {
  AnalysisHistoryItem,
  AssistantChatResponse,
  AudioAnalysisResponse,
  DashboardStatsResponse,
  ExampleMessage,
  FraudAnalysisResponse,
  HealthResponse,
  ImageAnalysisResponse,
  LanguageCode,
  PreferencesResponse,
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (typeof err?.detail === 'string') {
        detail = err.detail;
      }
    } catch {
      // keep generic message
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${API_BASE}/api/health`);
    return handleResponse<HealthResponse>(res);
  },

  async getExamples(): Promise<ExampleMessage[]> {
    const res = await fetch(`${API_BASE}/api/examples`);
    const data = await handleResponse<{ examples: ExampleMessage[] }>(res);
    return data.examples;
  },

  async analyzeText(text: string, outputLanguage: LanguageCode, saveToHistory = true): Promise<FraudAnalysisResponse> {
    const res = await fetch(`${API_BASE}/api/analyze/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        output_language: outputLanguage,
        save_to_history: saveToHistory,
      }),
    });
    return handleResponse<FraudAnalysisResponse>(res);
  },

  async analyzeImage(
    file: File,
    extractedText: string,
    outputLanguage: LanguageCode,
    saveToHistory = true,
  ): Promise<ImageAnalysisResponse> {
    const form = new FormData();
    form.append('file', file);
    form.append('extracted_text', extractedText);
    form.append('output_language', outputLanguage);
    form.append('save_to_history', String(saveToHistory));

    const res = await fetch(`${API_BASE}/api/analyze/image`, {
      method: 'POST',
      body: form,
    });
    return handleResponse<ImageAnalysisResponse>(res);
  },

  async analyzeAudio(
    file: File,
    transcript: string,
    outputLanguage: LanguageCode,
    saveToHistory = true,
  ): Promise<AudioAnalysisResponse> {
    const form = new FormData();
    form.append('file', file);
    if (transcript.trim()) {
      form.append('transcript', transcript);
    }
    form.append('output_language', outputLanguage);
    form.append('save_to_history', String(saveToHistory));

    const res = await fetch(`${API_BASE}/api/analyze/audio`, {
      method: 'POST',
      body: form,
    });
    return handleResponse<AudioAnalysisResponse>(res);
  },

  async getHistory(limit = 25): Promise<AnalysisHistoryItem[]> {
    const res = await fetch(`${API_BASE}/api/analysis/history?limit=${limit}`);
    return handleResponse<AnalysisHistoryItem[]>(res);
  },

  async getAnalysisById(id: string): Promise<FraudAnalysisResponse> {
    const res = await fetch(`${API_BASE}/api/analysis/${encodeURIComponent(id)}`);
    return handleResponse<FraudAnalysisResponse>(res);
  },

  async deleteAnalysis(id: string): Promise<{ deleted: boolean }> {
    const res = await fetch(`${API_BASE}/api/analysis/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return handleResponse<{ deleted: boolean }>(res);
  },

  async submitFeedback(id: string, feedback: 'helpful' | 'false_positive' | 'false_negative'): Promise<AnalysisHistoryItem> {
    const res = await fetch(`${API_BASE}/api/analysis/${encodeURIComponent(id)}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedback }),
    });
    return handleResponse<AnalysisHistoryItem>(res);
  },

  async chatAssistant(params: {
    message: string;
    language: LanguageCode;
    sessionId?: string | null;
    analysisId?: string | null;
  }): Promise<AssistantChatResponse> {
    const res = await fetch(`${API_BASE}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: params.message,
        language: params.language,
        session_id: params.sessionId ?? undefined,
        analysis_id: params.analysisId ?? undefined,
      }),
    });
    return handleResponse<AssistantChatResponse>(res);
  },

  async resetAssistant(sessionId: string): Promise<void> {
    await fetch(`${API_BASE}/api/assistant/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    });
  },

  async getPreferences(): Promise<PreferencesResponse> {
    const res = await fetch(`${API_BASE}/api/preferences`);
    return handleResponse<PreferencesResponse>(res);
  },

  async savePreferences(prefs: {
    preferred_language: LanguageCode;
    voice_enabled: boolean;
    theme: 'dark' | 'light';
  }): Promise<PreferencesResponse> {
    const res = await fetch(`${API_BASE}/api/preferences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prefs),
    });
    return handleResponse<PreferencesResponse>(res);
  },

  async getDashboardStats(): Promise<DashboardStatsResponse> {
    const res = await fetch(`${API_BASE}/api/dashboard/stats`);
    return handleResponse<DashboardStatsResponse>(res);
  },
};

