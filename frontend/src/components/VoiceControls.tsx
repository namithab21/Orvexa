import React, { useEffect, useState } from 'react';
import { Pause, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { voiceService } from '../services/voiceService';
import type { LanguageCode } from '../types/api';

interface VoiceControlsProps {
  textToSpeak: string;
  language: LanguageCode;
  buttonLabel?: string;
  compact?: boolean;
}

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  textToSpeak,
  language,
  buttonLabel = 'Listen to Safety Advice',
  compact = false,
}) => {
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const supported = voiceService.isTtsSupported();

  useEffect(() => {
    return () => {
      voiceService.stop();
    };
  }, []);

  useEffect(() => {
    // Stop active speech if user switches language or report
    voiceService.stop();
    setStatus('idle');
  }, [textToSpeak, language]);

  const handlePlay = () => {
    setErrorMsg(null);
    if (status === 'paused') {
      voiceService.resume();
      setStatus('playing');
      return;
    }
    voiceService.speak(textToSpeak, language, {
      onStart: () => setStatus('playing'),
      onEnd: () => setStatus('idle'),
      onError: (msg) => {
        setStatus('idle');
        setErrorMsg(msg);
      },
    });
  };

  const handlePause = () => {
    voiceService.pause();
    setStatus('paused');
  };

  const handleStop = () => {
    voiceService.stop();
    setStatus('idle');
  };

  if (!supported) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
        <VolumeX className="h-4 w-4 shrink-0" />
        <span>Browser speech output is unavailable on this device. Please read the safety guidance below.</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePlay}
          className={`inline-flex items-center gap-2 rounded-xl font-medium transition cursor-pointer ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
          } bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-sm`}
        >
          {status === 'paused' ? <Play className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          <span>{status === 'paused' ? 'Resume Voice' : buttonLabel}</span>
        </button>

        {status === 'playing' && (
          <button
            type="button"
            onClick={handlePause}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600/60 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <Pause className="h-3.5 w-3.5" />
            Pause
          </button>
        )}

        {(status === 'playing' || status === 'paused') && (
          <button
            type="button"
            onClick={handleStop}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
          >
            <Square className="h-3.5 w-3.5" />
            Stop
          </button>
        )}
      </div>

      {errorMsg && (
        <p className="text-xs text-amber-400">{errorMsg}</p>
      )}
    </div>
  );
};

