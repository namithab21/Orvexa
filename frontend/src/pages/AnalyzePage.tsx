import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { createWorker } from 'tesseract.js';
import {
  AlertCircle,
  FileAudio,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Upload,
} from 'lucide-react';
import { AnalysisReport } from '../components/AnalysisReport';
import { useApp } from '../contexts/AppContext';
import { apiClient } from '../services/apiClient';
import { voiceService } from '../services/voiceService';
import type { AudioAnalysisResponse, ExampleMessage, FraudAnalysisResponse } from '../types/api';

type InputTab = 'text' | 'image' | 'audio';

const ALLOWED_IMG_EXT = ['.jpg', '.jpeg', '.png', '.webp'];
const ALLOWED_AUDIO_EXT = ['.wav', '.mp3', '.ogg', '.webm', '.m4a'];

export const AnalyzePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { language, latestAnalysis, setLatestAnalysis } = useApp();

  const [activeTab, setActiveTab] = useState<InputTab>('text');
  const [textInput, setTextInput] = useState('');
  const [examples, setExamples] = useState<ExampleMessage[]>([]);

  // Image OCR state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState('');
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [ocrStatusMsg, setOcrStatusMsg] = useState<string | null>(null);

  // Audio state
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioTranscript, setAudioTranscript] = useState('');
  const [audioMeta, setAudioMeta] = useState<AudioAnalysisResponse | null>(null);
  const [isListening, setIsListening] = useState(false);

  // Shared state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<FraudAnalysisResponse | null>(latestAnalysis);

  const sttSupported = voiceService.isSttSupported();

  useEffect(() => {
    apiClient
      .getExamples()
      .then(setExamples)
      .catch(() => setExamples([]));
  }, []);

  useEffect(() => {
    const id = searchParams.get('id');
    if (id) {
      setLoading(true);
      apiClient
        .getAnalysisById(id)
        .then((loaded) => {
          setResult(loaded);
          setLatestAnalysis(loaded);
        })
        .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to load analysis.'))
        .finally(() => setLoading(false));
    }
  }, [searchParams, setLatestAnalysis]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const handleAnalyzeText = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMsg(null);
    if (!textInput.trim()) {
      setErrorMsg('Please enter or paste a suspicious message before analyzing.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.analyzeText(textInput, language, true);
      setResult(res);
      setLatestAnalysis(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setTextInput(clip);
    } catch {
      setErrorMsg('Clipboard access is blocked by browser permissions. Please paste manually.');
    }
  };

  const processSelectedImage = async (file: File) => {
    setErrorMsg(null);
    setOcrStatusMsg(null);
    const lower = file.name.toLowerCase();
    const validType =
      ALLOWED_IMG_EXT.some((ext) => lower.endsWith(ext)) ||
      ['image/jpeg', 'image/png', 'image/webp'].includes(file.type.toLowerCase());

    if (!validType) {
      setErrorMsg('Invalid image file type. Allowed formats: JPG, JPEG, PNG, WEBP.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Image exceeds maximum size of 10 MB.');
      return;
    }

    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    const preview = URL.createObjectURL(file);
    setImageFile(file);
    setImagePreviewUrl(preview);
    setOcrText('');
    setOcrProgress(5);
    setOcrStatusMsg('Extracting text locally from screenshot...');

    const ocrLang = language === 'kn' ? 'eng+kan' : language === 'hi' ? 'eng+hin' : 'eng';

    try {
      let worker;
      try {
        worker = await createWorker(ocrLang, 1, {
          logger: (m) => {
            if (m.status === 'recognizing text' && typeof m.progress === 'number') {
              setOcrProgress(Math.max(10, Math.round(m.progress * 100)));
            }
          },
        });
      } catch {
        // Fallback to English-only tessdata if regional language pack fails to load
        worker = await createWorker('eng', 1, {
          logger: (m) => {
            if (m.status === 'recognizing text' && typeof m.progress === 'number') {
              setOcrProgress(Math.max(10, Math.round(m.progress * 100)));
            }
          },
        });
      }
      const { data } = await worker.recognize(file);
      await worker.terminate();
      const extracted = (data.text || '').trim();
      setOcrText(extracted);
      setOcrProgress(null);
      setOcrStatusMsg(
        extracted
          ? 'Text extracted! Review or edit the text below before analyzing.'
          : 'OCR completed but could not read clear text. Please type the message text manually.',
      );
    } catch {
      setOcrProgress(null);
      setOcrStatusMsg('Automatic OCR could not run offline. Please type the screenshot text below.');
    }
  };

  const handleAnalyzeImage = async () => {
    setErrorMsg(null);
    if (!imageFile) {
      setErrorMsg('Please upload a screenshot image first.');
      return;
    }
    if (!ocrText.trim()) {
      setErrorMsg('Please wait for OCR or enter the extracted message text before analyzing.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.analyzeImage(imageFile, ocrText, language, true);
      setResult(res);
      setLatestAnalysis(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Screenshot analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectedAudio = (file: File) => {
    setErrorMsg(null);
    setAudioMeta(null);
    const lower = file.name.toLowerCase();
    const validAudio =
      ALLOWED_AUDIO_EXT.some((ext) => lower.endsWith(ext)) || file.type.startsWith('audio/');
    if (!validAudio) {
      setErrorMsg('Invalid audio file type. Allowed: WAV, MP3, OGG, WEBM, M4A.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Audio file exceeds maximum size of 15 MB.');
      return;
    }
    setAudioFile(file);
  };

  const handleDictateTranscript = () => {
    setErrorMsg(null);
    if (!sttSupported) {
      setErrorMsg('Browser speech recognition is not supported here. Please type the transcript manually.');
      return;
    }
    setIsListening(true);
    voiceService.startListening(language, {
      onResult: (transcript) => {
        setAudioTranscript((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onError: (msg) => setErrorMsg(msg),
      onEnd: () => setIsListening(false),
    });
  };

  const handleAnalyzeAudio = async () => {
    setErrorMsg(null);
    if (!audioFile) {
      setErrorMsg('Please upload an audio recording first.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.analyzeAudio(audioFile, audioTranscript, language, true);
      setAudioMeta(res);
      if (res.analysis) {
        setResult(res.analysis);
        setLatestAnalysis(res.analysis);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Audio analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold sm:text-3xl">Fraud & Manipulation Analyzer</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Submit a suspicious SMS, WhatsApp message, screenshot, or call recording transcript to decode
          the scam category and psychological manipulation tactics.
        </p>
      </div>

      {/* Input Mode Tabs */}
      <div className="surface-card rounded-xl p-4 sm:p-6 space-y-5 min-w-0">
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4">
          {[
            { id: 'text' as InputTab, label: 'Text', fullLabel: 'Text Message', icon: FileText },
            { id: 'image' as InputTab, label: 'Screenshot', fullLabel: 'Screenshot OCR', icon: ImageIcon },
            { id: 'audio' as InputTab, label: 'Audio', fullLabel: 'Voice Recording', icon: FileAudio },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setErrorMsg(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium transition cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'elevated-well text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <tab.icon className="h-4 w-4 shrink-0" />
              <span className="sm:hidden">{tab.label}</span>
              <span className="hidden sm:inline">{tab.fullLabel}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: TEXT INPUT */}
        {activeTab === 'text' && (
          <form onSubmit={handleAnalyzeText} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="fraud-text-input" className="text-sm font-medium">
                Suspicious Message (English, ಕನ್ನಡ, हिन्दी, or Mixed)
              </label>
              <button
                type="button"
                onClick={handlePasteClipboard}
                className="text-xs font-semibold text-emerald-500 hover:underline cursor-pointer py-1"
              >
                Paste from Clipboard
              </button>
            </div>

            <textarea
              id="fraud-text-input"
              rows={5}
              maxLength={10000}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Paste the SMS, WhatsApp message, email, or call transcript here..."
              className="w-full rounded-xl elevated-well p-3.5 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-emerald-500 focus:outline-none"
            />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {textInput.length} / 10,000 characters
              </span>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 min-h-[46px] text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer w-full sm:w-auto"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>{loading ? 'Analyzing...' : 'Analyze Message'}</span>
              </button>
            </div>

            {examples.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Sample Messages (Including Legitimate Control)
                </div>
                <div className="flex flex-wrap gap-2">
                  {examples.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setTextInput(ex.text)}
                      className="rounded-lg elevated-well px-3 py-2 min-h-[38px] text-xs hover:border-emerald-500/50 cursor-pointer text-left"
                    >
                      {ex.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}

        {/* TAB 2: SCREENSHOT UPLOAD + OCR */}
        {activeTab === 'image' && (
          <div className="space-y-4">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) processSelectedImage(file);
              }}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 text-center hover:border-emerald-500/60 transition cursor-pointer"
            >
              <Upload className="h-8 w-8 text-emerald-500" />
              <div className="text-sm font-medium">Tap to choose or drag & drop a screenshot</div>
              <div className="text-xs text-[var(--text-secondary)]">
                JPG, JPEG, PNG, WEBP up to 10 MB · Local Tesseract OCR
              </div>
              <input
                type="file"
                accept="image/*,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processSelectedImage(file);
                }}
              />
            </label>

            {ocrProgress !== null && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-sky-500 font-medium">
                  <span>{ocrStatusMsg}</span>
                  <span>{ocrProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div className="h-full bg-sky-500 transition-all" style={{ width: `${ocrProgress}%` }} />
                </div>
              </div>
            )}

            {ocrProgress === null && ocrStatusMsg && (
              <p className="text-xs text-sky-500 font-medium">{ocrStatusMsg}</p>
            )}

            {imagePreviewUrl && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                    Preview: {imageFile?.name}
                  </div>
                  <img
                    src={imagePreviewUrl}
                    alt="Uploaded suspicious screenshot preview"
                    className="max-h-64 w-full rounded-xl border border-[var(--border-subtle)] object-contain bg-black/20"
                  />
                </div>
                <div className="space-y-2 min-w-0">
                  <label htmlFor="ocr-edit-box" className="text-xs font-semibold text-[var(--text-secondary)]">
                    Extracted Text (Review & Edit)
                  </label>
                  <textarea
                    id="ocr-edit-box"
                    rows={7}
                    value={ocrText}
                    onChange={(e) => setOcrText(e.target.value)}
                    placeholder="Extracted text appears here. Correct any OCR typos before analyzing..."
                    className="w-full rounded-xl elevated-well p-3 text-base sm:text-sm focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAnalyzeImage}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 min-h-[46px] text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer w-full sm:w-auto"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    <span>Analyze Screenshot Text</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AUDIO UPLOAD */}
        {activeTab === 'audio' && (
          <div className="space-y-4">
            <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8 text-center hover:border-sky-500/60 transition cursor-pointer">
              <FileAudio className="h-8 w-8 text-sky-500" />
              <div className="text-sm font-medium">Tap to upload a suspicious voice recording</div>
              <div className="text-xs text-[var(--text-secondary)]">
                WAV, MP3, OGG, WEBM, M4A up to 15 MB · Safe offline inspection
              </div>
              <input
                type="file"
                accept="audio/*,.wav,.mp3,.ogg,.webm,.m4a"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleSelectedAudio(file);
                }}
              />
            </label>

            {audioFile && (
              <div className="rounded-xl elevated-well p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emerald-500 break-all">Selected: {audioFile.name}</span>
                  <span className="text-[var(--text-secondary)]">
                    Size: {(audioFile.size / 1024).toFixed(1)} KB
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="audio-transcript-box" className="text-xs font-medium text-[var(--text-secondary)]">
                      Call / Voice Note Transcript
                    </label>
                    <button
                      type="button"
                      onClick={handleDictateTranscript}
                      disabled={!sttSupported}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 min-h-[38px] text-xs font-medium cursor-pointer ${
                        sttSupported
                          ? 'border border-sky-500/40 bg-sky-500/10 text-sky-500 hover:bg-sky-500/20'
                          : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] opacity-60 cursor-not-allowed'
                      }`}
                    >
                      {sttSupported ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                      <span>
                        {isListening
                          ? 'Listening...'
                          : sttSupported
                            ? 'Dictate Speech'
                            : 'Speech Input Unsupported'}
                      </span>
                    </button>
                  </div>

                  <textarea
                    id="audio-transcript-box"
                    rows={4}
                    value={audioTranscript}
                    onChange={(e) => setAudioTranscript(e.target.value)}
                    placeholder="Enter or dictate what was spoken in the audio recording..."
                    className="w-full rounded-xl surface-card p-3 text-base sm:text-sm focus:border-emerald-500 focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={handleAnalyzeAudio}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 min-h-[46px] text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer w-full sm:w-auto"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    <span>Inspect Audio & Analyze Transcript</span>
                  </button>
                </div>

                {audioMeta && !audioMeta.transcription_available && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
                    <strong>Audio Inspected ({audioMeta.audio_format}</strong>
                    {audioMeta.duration_seconds ? `, ${audioMeta.duration_seconds}s` : ''}
                    <strong>):</strong> {audioMeta.message}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-sm text-red-500">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Analysis Result Report */}
      {result && <AnalysisReport analysis={result} />}
    </div>
  );
};
