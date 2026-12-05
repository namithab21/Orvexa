import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient';
import type { FraudAnalysisResponse, LanguageCode } from '../types/api';

interface AppContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  voiceEnabled: boolean;
  setVoiceEnabled: (enabled: boolean) => void;
  latestAnalysis: FraudAnalysisResponse | null;
  setLatestAnalysis: (analysis: FraudAnalysisResponse | null) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const UI_LABELS: Record<LanguageCode, Record<string, string>> = {
  en: {
    brand: 'ScamSense AI',
    tagline: 'Detect. Understand. Protect.',
    navHome: 'Home',
    navAnalyze: 'Analyze',
    navAssistant: 'Talk to ScamSense',
    navDashboard: 'Dashboard',
    analyzeCta: 'Analyze a Message',
    talkCta: 'Talk to ScamSense',
    listenBtn: 'Listen to Safety Advice',
    helplineLabel: 'India Cyber Crime Helpline: 1930 | cybercrime.gov.in',
  },
  kn: {
    brand: 'ScamSense AI',
    tagline: 'ಗುರುತಿಸಿ. ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ. ರಕ್ಷಿಸಿ.',
    navHome: 'ಮುಖಪುಟ',
    navAnalyze: 'ಪರಿಶೀಲಿಸಿ',
    navAssistant: 'ScamSense ಜೊತೆ ಮಾತನಾಡಿ',
    navDashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    analyzeCta: 'ಸಂದೇಶ ಪರಿಶೀಲಿಸಿ',
    talkCta: 'ScamSense ಜೊತೆ ಮಾತನಾಡಿ',
    listenBtn: 'ಸುರಕ್ಷತಾ ಸಲಹೆ ಕೇಳಿ',
    helplineLabel: 'ಭಾರತ ಸೈಬರ್ ಸಹಾಯವಾಣಿ: 1930 | cybercrime.gov.in',
  },
  hi: {
    brand: 'ScamSense AI',
    tagline: 'पहचानें। समझें। सुरक्षित रहें।',
    navHome: 'होम',
    navAnalyze: 'जांचें',
    navAssistant: 'ScamSense से बात करें',
    navDashboard: 'डैशबोर्ड',
    analyzeCta: 'संदेश की जांच करें',
    talkCta: 'ScamSense से बात करें',
    listenBtn: 'सुरक्षा सलाह सुनें',
    helplineLabel: 'भारत साइबर हेल्पलाइन: 1930 | cybercrime.gov.in',
  },
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>('en');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [voiceEnabled, setVoiceEnabledState] = useState<boolean>(true);
  const [latestAnalysis, setLatestAnalysis] = useState<FraudAnalysisResponse | null>(null);

  useEffect(() => {
    let mounted = true;
    apiClient
      .getPreferences()
      .then((prefs) => {
        if (!mounted) return;
        setLanguageState(prefs.preferred_language);
        setTheme(prefs.theme);
        setVoiceEnabledState(prefs.voice_enabled);
      })
      .catch(() => {
        // Offline / backend starting fallback uses defaults
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }, [theme]);

  const persistPrefs = (nextLang: LanguageCode, nextTheme: 'dark' | 'light', nextVoice: boolean) => {
    apiClient
      .savePreferences({
        preferred_language: nextLang,
        theme: nextTheme,
        voice_enabled: nextVoice,
      })
      .catch(() => {
        // Non-blocking
      });
  };

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    persistPrefs(lang, theme, voiceEnabled);
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    persistPrefs(language, next, voiceEnabled);
  };

  const setVoiceEnabled = (enabled: boolean) => {
    setVoiceEnabledState(enabled);
    persistPrefs(language, theme, enabled);
  };

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        theme,
        toggleTheme,
        voiceEnabled,
        setVoiceEnabled,
        latestAnalysis,
        setLatestAnalysis,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}

