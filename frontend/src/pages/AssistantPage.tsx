import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldCheck,
  User,
} from 'lucide-react';
import { VoiceControls } from '../components/VoiceControls';
import { useApp } from '../contexts/AppContext';
import { apiClient } from '../services/apiClient';
import { voiceService } from '../services/voiceService';
import type { AssistantChatResponse, LanguageCode } from '../types/api';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
  isEmergency?: boolean;
  steps?: string[];
  voiceScript?: string;
}

const DEFAULT_SUGGESTIONS: Record<LanguageCode, string[]> = {
  en: [
    'I received a message saying my bank account will be blocked',
    'They are asking for my OTP. What should I do?',
    'I already shared my OTP',
    'I clicked a suspicious link',
    'I transferred money — what should I do?',
  ],
  kn: [
    'ನನ್ನ ಬ್ಯಾಂಕ್ ಖಾತೆ ಬ್ಲಾಕ್ ಆಗುತ್ತದೆ ಎಂದು ಸಂದೇಶ ಬಂದಿದೆ',
    'ಅವರು ನನ್ನ OTP ಕೇಳುತ್ತಿದ್ದಾರೆ. ಏನು ಮಾಡಬೇಕು?',
    'ನಾನು ಈಗಾಗಲೇ OTP ಹಂಚಿಕೊಂಡಿದ್ದೇನೆ',
    'ನಾನು ಅನುಮಾನಾಸ್ಪದ ಲಿಂಕ್ ಕ್ಲಿಕ್ ಮಾಡಿದ್ದೇನೆ',
  ],
  hi: [
    'मुझे संदेश मिला है कि मेरा बैंक खाता बंद हो जाएगा',
    'वे मेरा OTP मांग रहे हैं, मुझे क्या करना चाहिए?',
    'मैंने गलती से अपना OTP बता दिया',
    'मैंने पैसे भेज दिए हैं — अब क्या करूं?',
  ],
};

export const AssistantPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { language, setLanguage, latestAnalysis } = useApp();
  const linkedAnalysisId = searchParams.get('analysisId') ?? latestAnalysis?.analysis_id ?? null;

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS[language]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const sttSupported = voiceService.isSttSupported();

  useEffect(() => {
    if (turns.length === 0) {
      setSuggestions(DEFAULT_SUGGESTIONS[language]);
    }
  }, [language, turns.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, loading]);

  const sendMessage = async (msgText: string) => {
    const trimmed = msgText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    setInput('');
    setTurns((prev) => [...prev, { role: 'user', content: trimmed }]);
    setLoading(true);

    try {
      const res: AssistantChatResponse = await apiClient.chatAssistant({
        message: trimmed,
        language,
        sessionId,
        analysisId: linkedAnalysisId,
      });

      setSessionId(res.session_id);
      setSuggestions(res.quick_suggestions);
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          isEmergency: res.is_emergency,
          steps: res.immediate_steps,
          voiceScript: res.voice_script,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Orvexa Assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    voiceService.stop();
    if (sessionId) {
      await apiClient.resetAssistant(sessionId).catch(() => {});
    }
    setSessionId(null);
    setTurns([]);
    setSuggestions(DEFAULT_SUGGESTIONS[language]);
    setErrorMsg(null);
  };

  const handleVoiceInput = () => {
    setErrorMsg(null);
    if (!sttSupported) {
      setErrorMsg('Voice input is not supported in this browser. Please type your question.');
      return;
    }
    setIsListening(true);
    voiceService.startListening(language, {
      onResult: (transcript) => setInput(transcript),
      onError: (msg) => setErrorMsg(msg),
      onEnd: () => setIsListening(false),
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 min-w-0">
      {/* Header */}
      <div className="surface-card rounded-xl p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Bot className="h-6 w-6 text-emerald-500 shrink-0" />
            <h1 className="text-xl font-bold sm:text-2xl truncate">Talk to Orvexa</h1>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Grounded AI safety assistant. Never share real OTPs, PINs, or passwords in chat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg elevated-well p-1">
            {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`rounded-md px-2.5 py-1.5 min-h-[36px] text-xs font-medium cursor-pointer ${
                  language === code ? 'bg-emerald-600 text-white font-semibold' : 'text-[var(--text-secondary)]'
                }`}
              >
                {code === 'en' ? 'English' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg elevated-well px-3 py-2 min-h-[40px] text-xs font-medium hover:opacity-85 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Linked Analysis Context Pill */}
      {latestAnalysis && linkedAnalysisId === latestAnalysis.analysis_id && (
        <div className="flex items-center gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-500">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span className="break-words">
            Context active: <strong>{latestAnalysis.fraud_category_label}</strong> ({latestAnalysis.risk_level})
          </span>
        </div>
      )}

      {/* Conversation Window */}
      <div className="surface-card rounded-xl p-3.5 sm:p-5 flex flex-col gap-4 min-h-[380px]">
        <div className="flex-1 space-y-4 overflow-y-auto max-h-[460px] pr-1">
          {turns.length === 0 && (
            <div className="rounded-xl elevated-well p-5 sm:p-6 text-center space-y-2.5 my-2">
              <Bot className="h-8 w-8 text-emerald-500 mx-auto" />
              <h2 className="text-base font-semibold">How can I help keep you safe right now?</h2>
              <p className="text-xs text-[var(--text-secondary)] max-w-lg mx-auto">
                Tell me what happened—whether you received a suspicious message, clicked a link,
                shared an OTP, installed an unknown app, or are on a threatening call.
              </p>
            </div>
          )}

          {turns.map((turn, idx) => (
            <div
              key={idx}
              className={`flex gap-2.5 ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {turn.role === 'assistant' && (
                <div className="h-8 w-8 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="h-4 w-4 text-emerald-500" />
                </div>
              )}

              <div
                className={`max-w-[88%] sm:max-w-[82%] rounded-xl p-3.5 sm:p-4 space-y-2.5 text-sm min-w-0 ${
                  turn.role === 'user'
                    ? 'bg-sky-500/15 border border-sky-500/30'
                    : turn.isEmergency
                      ? 'bg-red-500/10 border border-red-500/45'
                      : 'elevated-well'
                }`}
              >
                {turn.isEmergency && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-red-500">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      Emergency Guidance
                    </span>
                    <a
                      href="tel:1930"
                      className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      Call 1930
                    </a>
                  </div>
                )}

                <p className="leading-relaxed whitespace-pre-line break-words">{turn.content}</p>

                {turn.steps && turn.steps.length > 0 && (
                  <ul className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                    {turn.steps.map((step, sIdx) => (
                      <li key={sIdx} className="flex items-start gap-2">
                        <span className="font-bold text-emerald-500 shrink-0">{sIdx + 1}.</span>
                        <span className="break-words">{step}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {turn.role === 'assistant' && turn.voiceScript && (
                  <div className="pt-1">
                    <VoiceControls
                      textToSpeak={turn.voiceScript}
                      language={language}
                      buttonLabel="Listen"
                      compact
                    />
                  </div>
                )}
              </div>

              {turn.role === 'user' && (
                <div className="h-8 w-8 rounded-full bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0 mt-1">
                  <User className="h-4 w-4 text-sky-500" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
              <span>Orvexa is preparing safety guidance...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Quick-action suggestions */}
        <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3">
          {suggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => sendMessage(sug)}
              disabled={loading}
              className="rounded-full elevated-well px-3 py-2 min-h-[36px] text-xs hover:border-emerald-500/50 transition cursor-pointer text-left"
            >
              {sug}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
            {errorMsg}
          </div>
        )}

        {/* Chat Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={handleVoiceInput}
            title={sttSupported ? 'Speak your question' : 'Speech recognition unsupported in this browser'}
            aria-label="Voice input"
            className={`rounded-xl border p-3 min-h-[46px] min-w-[46px] flex items-center justify-center transition cursor-pointer shrink-0 ${
              isListening
                ? 'border-red-500 bg-red-500/20 text-red-500 animate-pulse'
                : sttSupported
                  ? 'elevated-well text-sky-500'
                  : 'elevated-well text-[var(--text-secondary)] opacity-60'
            }`}
          >
            {sttSupported ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe what happened (never enter real OTPs)..."
            className="flex-1 min-w-0 rounded-xl elevated-well px-3.5 py-3 min-h-[46px] text-base sm:text-sm focus:border-emerald-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 sm:px-5 py-3 min-h-[46px] text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      {/* Emergency Helpline Reminder */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          <PhoneCall className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>
            Immediate financial fraud in India? Call <strong>1930</strong> right away and file at{' '}
            <strong>cybercrime.gov.in</strong>.
          </span>
        </div>
        <a
          href="tel:1930"
          className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-500"
        >
          Call 1930
        </a>
      </div>
    </div>
  );
};
