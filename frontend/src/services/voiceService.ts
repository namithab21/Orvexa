import type { LanguageCode } from '../types/api';

const LANG_LOCALE_MAP: Record<LanguageCode, string[]> = {
  en: ['en-IN', 'en-GB', 'en-US', 'en'],
  kn: ['kn-IN', 'kn', 'en-IN'],
  hi: ['hi-IN', 'hi', 'en-IN'],
};

export interface SpeechRecognitionHandle {
  stop: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const voiceService = {
  isTtsSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  },

  isSttSupported(): boolean {
    return getSpeechRecognitionCtor() !== null;
  },

  getBestVoice(lang: LanguageCode): SpeechSynthesisVoice | null {
    if (!this.isTtsSupported()) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const candidates = LANG_LOCALE_MAP[lang] ?? ['en-IN'];
    for (const locale of candidates) {
      const exact = voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase());
      if (exact) return exact;
      const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(locale.split('-')[0].toLowerCase()));
      if (prefix) return prefix;
    }
    return null;
  },

  hasNativeVoiceForLanguage(lang: LanguageCode): boolean {
    if (!this.isTtsSupported()) return false;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return true; // Voices load asynchronously in Chromium; assume available until loaded
    const prefix = lang.toLowerCase();
    return voices.some((v) => v.lang.toLowerCase().startsWith(prefix));
  },

  speak(
    text: string,
    lang: LanguageCode,
    callbacks?: {
      onStart?: () => void;
      onEnd?: () => void;
      onError?: (err: string) => void;
    },
  ): boolean {
    if (!this.isTtsSupported() || !text.trim()) {
      callbacks?.onError?.('Text-to-speech is not supported in this browser.');
      return false;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const preferredLocale = LANG_LOCALE_MAP[lang]?.[0] ?? 'en-IN';
      utterance.lang = preferredLocale;
      utterance.rate = 0.96;
      utterance.pitch = 1.0;

      const matchedVoice = this.getBestVoice(lang);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => callbacks?.onStart?.();
      utterance.onend = () => callbacks?.onEnd?.();
      utterance.onerror = (ev) => callbacks?.onError?.(ev.error || 'Speech playback failed');

      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      callbacks?.onError?.('Unable to start speech synthesis.');
      return false;
    }
  },

  pause(): void {
    if (this.isTtsSupported() && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
    }
  },

  resume(): void {
    if (this.isTtsSupported() && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  },

  stop(): void {
    if (this.isTtsSupported()) {
      window.speechSynthesis.cancel();
    }
  },

  startListening(
    lang: LanguageCode,
    callbacks: {
      onResult: (transcript: string) => void;
      onError: (message: string) => void;
      onEnd: () => void;
    },
  ): SpeechRecognitionHandle | null {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      callbacks.onError(
        'Voice input (SpeechRecognition) is not supported in this browser. Please type your message instead.',
      );
      return null;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = LANG_LOCALE_MAP[lang]?.[0] ?? 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const first = event.results?.[0]?.[0]?.transcript ?? '';
        if (first.trim()) {
          callbacks.onResult(first.trim());
        } else {
          callbacks.onError('No speech was detected. Please try speaking clearly or type your question.');
        }
      };

      recognition.onerror = (event) => {
        const errCode = event.error || 'unknown';
        if (errCode === 'not-allowed') {
          callbacks.onError('Microphone permission was denied. Please allow microphone access or type your input.');
        } else {
          callbacks.onError(`Voice recognition unavailable (${errCode}). Please type your message.`);
        }
      };

      recognition.onend = () => callbacks.onEnd();
      recognition.start();
      return {
        stop: () => {
          try {
            recognition.stop();
          } catch {
            // ignore
          }
        },
      };
    } catch {
      callbacks.onError('Unable to initialize browser speech recognition.');
      return null;
    }
  },
};

