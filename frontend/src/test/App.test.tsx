import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { AnalysisReport } from '../components/AnalysisReport';
import { AppProvider } from '../contexts/AppContext';
import { voiceService } from '../services/voiceService';
import type { FraudAnalysisResponse } from '../types/api';

describe('ScamSense AI Frontend', () => {
  it('renders landing page hero, primary CTAs, and switches UI language to Kannada', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          preferred_language: 'en',
          voice_enabled: true,
          theme: 'dark',
          updated_at: new Date().toISOString(),
        }),
      }),
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/A scam doesn't just steal money/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: /Analyze a Message/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Talk to ScamSense/i }).length).toBeGreaterThan(0);

    const knBtn = screen.getByRole('button', { name: 'ಕನ್ನಡ' });
    fireEvent.click(knBtn);
    await waitFor(() => {
      expect(screen.getByText(/ಸಂದೇಶ ಪರಿಶೀಲಿಸಿ/i)).toBeInTheDocument();
    });
  });

  it('gracefully reports unsupported speech recognition and speech synthesis in jsdom', () => {
    expect(voiceService.isSttSupported()).toBe(false);
    expect(voiceService.isTtsSupported()).toBe(false);

    let errMsg = '';
    const handle = voiceService.startListening('en', {
      onResult: () => {},
      onError: (msg) => {
        errMsg = msg;
      },
      onEnd: () => {},
    });

    expect(handle).toBeNull();
    expect(errMsg).toMatch(/not supported/i);
  });

  it('renders AnalysisReport with risk score, manipulation strategies, and language switcher', () => {
    const sampleReport: FraudAnalysisResponse = {
      analysis_id: 'abc-123',
      created_at: new Date().toISOString(),
      input_mode: 'text',
      original_text: 'URGENT: Share OTP now.',
      detected_language: {
        primary_code: 'en',
        primary_name: 'English',
        is_mixed: false,
        detected_languages: ['en'],
        scripts_detected: ['Latin'],
        confidence: 0.95,
      },
      output_language: 'en',
      fraud_category: 'otp_theft',
      fraud_category_label: 'OTP Theft',
      secondary_categories: [],
      risk_level: 'HIGH RISK',
      risk_score: 68,
      classification_status: 'likely_fraudulent',
      risk_factors: [{ factor: 'Credential Extraction', points: 24, detail: 'Asks for OTP.' }],
      manipulation_strategies: [
        {
          id: 'artificial_urgency',
          name: 'Artificial Urgency',
          localized_name: 'Artificial Urgency',
          detected: true,
          evidence: ['URGENT'],
          explanation: 'Pressures instant action.',
          why_dangerous: 'Prevents verification.',
        },
      ],
      evidence_excerpts: ['URGENT', 'Share OTP'],
      explanation: 'This message tries to extract your OTP.',
      immediate_actions: ['Do not share your OTP.'],
      avoid_actions: ['Do not reply.'],
      reporting_guidance: 'Call 1930.',
      voice_script: 'Safety alert: Do not share your OTP.',
      localized_content: {
        en: {
          language: 'en',
          category_label: 'OTP Theft',
          risk_headline: 'High Risk',
          explanation: 'This message tries to extract your OTP.',
          voice_script: 'Safety alert: Do not share your OTP.',
          immediate_actions: ['Do not share your OTP.'],
          avoid_actions: ['Do not reply.'],
          reporting_guidance: 'Call 1930.',
          tactics_localized: {},
        },
        hi: {
          language: 'hi',
          category_label: 'OTP चोरी',
          risk_headline: 'उच्च जोखिम',
          explanation: 'यह संदेश आपका OTP मांग रहा है।',
          voice_script: 'सुरक्षा चेतावनी: OTP साझा न करें।',
          immediate_actions: ['OTP न बताएं।'],
          avoid_actions: ['जवाब न दें।'],
          reporting_guidance: '1930 पर कॉल करें।',
          tactics_localized: {},
        },
      },
      confidence_and_limitations: {
        confidence_level: 'high',
        confidence_score: 0.89,
        note: 'Multiple signals.',
        limitations: ['Automated analysis requires verification.'],
        requires_independent_verification: true,
      },
      ai_provider_used: 'deterministic-multilingual-nlp',
      kb_version: '1.0.0',
    };

    render(
      <AppProvider>
        <MemoryRouter>
          <AnalysisReport analysis={sampleReport} />
        </MemoryRouter>
      </AppProvider>,
    );

    expect(screen.getByText('HIGH RISK')).toBeInTheDocument();
    expect(screen.getByText('68')).toBeInTheDocument();
    expect(screen.getByText('Artificial Urgency')).toBeInTheDocument();

    // Switch report language to Hindi without losing analysis
    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    expect(screen.getByText('OTP चोरी')).toBeInTheDocument();
    expect(screen.getByText('यह संदेश आपका OTP मांग रहा है।')).toBeInTheDocument();
  });
});
