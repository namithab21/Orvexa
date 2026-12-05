import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Info,
  Languages,
  MessageSquareHeart,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  XCircle,
} from 'lucide-react';
import { UI_LABELS, useApp } from '../contexts/AppContext';
import { apiClient } from '../services/apiClient';
import { exportAnalysisToPdf } from '../services/pdfExport';
import type { FraudAnalysisResponse, LanguageCode, RiskLevel } from '../types/api';
import { VoiceControls } from './VoiceControls';

interface AnalysisReportProps {
  analysis: FraudAnalysisResponse;
}

const RISK_STYLES: Record<RiskLevel, { badge: string; border: string; bar: string }> = {
  LOW: {
    badge: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/40',
    border: 'border-emerald-500/35',
    bar: 'bg-emerald-500',
  },
  SUSPICIOUS: {
    badge: 'bg-amber-500/15 text-amber-500 border-amber-500/40',
    border: 'border-amber-500/35',
    bar: 'bg-amber-500',
  },
  'HIGH RISK': {
    badge: 'bg-orange-500/15 text-orange-500 border-orange-500/40',
    border: 'border-orange-500/40',
    bar: 'bg-orange-500',
  },
  CRITICAL: {
    badge: 'bg-red-500/15 text-red-500 border-red-500/40',
    border: 'border-red-500/45',
    bar: 'bg-red-500',
  },
};

const STATUS_LABELS: Record<string, string> = {
  low_risk: 'Low Risk Indicators',
  suspicious: 'Suspicious Communication',
  likely_fraudulent: 'Likely Fraudulent (Requires Official Verification)',
  requires_verification: 'Requires Independent Verification',
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const AnalysisReport: React.FC<AnalysisReportProps> = ({ analysis }) => {
  const navigate = useNavigate();
  const { language, setLanguage } = useApp();
  const [reportLang, setReportLang] = useState<LanguageCode>(language || analysis.output_language);
  const [feedbackSent, setFeedbackSent] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const localContent =
    analysis.localized_content[reportLang] ??
    analysis.localized_content[analysis.output_language] ??
    analysis.localized_content.en;

  const style = RISK_STYLES[analysis.risk_level];
  const detectedTactics = analysis.manipulation_strategies.filter((t) => t.detected);

  // Highlight matched evidence excerpts inline inside original text
  const highlightedParts = useMemo(() => {
    const text = analysis.original_text;
    const snippets = [...analysis.evidence_excerpts]
      .filter((s) => s.trim().length >= 2)
      .sort((a, b) => b.length - a.length)
      .slice(0, 12);

    if (snippets.length === 0) return [{ text, hit: false }];

    const regex = new RegExp(`(${snippets.map(escapeRegExp).join('|')})`, 'gi');
    const parts: { text: string; hit: boolean }[] = [];
    let lastIndex = 0;

    for (const match of text.matchAll(regex)) {
      const idx = match.index ?? 0;
      if (idx > lastIndex) {
        parts.push({ text: text.slice(lastIndex, idx), hit: false });
      }
      parts.push({ text: match[0], hit: true });
      lastIndex = idx + match[0].length;
    }
    if (lastIndex < text.length) {
      parts.push({ text: text.slice(lastIndex), hit: false });
    }
    return parts.length > 0 ? parts : [{ text, hit: false }];
  }, [analysis.original_text, analysis.evidence_excerpts]);

  const handleLanguageSwitch = (nextLang: LanguageCode) => {
    setReportLang(nextLang);
    setLanguage(nextLang);
  };

  const handleFeedback = async (fb: 'helpful' | 'false_positive' | 'false_negative') => {
    try {
      await apiClient.submitFeedback(analysis.analysis_id, fb);
      setFeedbackSent(fb);
    } catch {
      // ignore
    }
  };

  const handleCopySummary = async () => {
    const summary = [
      `Orvexa Fraud Check: ${analysis.risk_level} (${analysis.risk_score}/100)`,
      `Category: ${localContent?.category_label || analysis.fraud_category_label}`,
      `Summary: ${localContent?.explanation || analysis.explanation}`,
      `Next Step: ${(localContent?.immediate_actions || analysis.immediate_actions)[0] ?? ''}`,
      'Helpline (India): 1930 | https://cybercrime.gov.in',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div className="space-y-5 min-w-0">
      {/* Section A, E, F: Risk Overview + Language Switcher + Voice Guidance */}
      <div className={`surface-card rounded-xl p-4 sm:p-6 border ${style.border} min-w-0`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${style.badge}`}
              >
                {analysis.risk_level === 'LOW' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <ShieldAlert className="h-4 w-4" />
                )}
                {analysis.risk_level}
              </span>
              <span className="rounded-full elevated-well px-3 py-1 text-xs text-[var(--text-secondary)]">
                {STATUS_LABELS[analysis.classification_status] || analysis.classification_status}
              </span>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-500">
                {analysis.detected_language.primary_name}
              </span>
            </div>

            <h2 className="text-xl font-bold sm:text-2xl break-words">
              {localContent?.category_label || analysis.fraud_category_label}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] break-words">
              {localContent?.risk_headline}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <div className="text-left md:text-right">
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)] font-semibold">
                Risk Score
              </div>
              <div className="text-3xl font-extrabold tabular-nums">
                {analysis.risk_score}
                <span className="text-base font-normal text-[var(--text-secondary)]">/100</span>
              </div>
            </div>
            <div className="h-2 w-full sm:w-40 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className={`h-full transition-all ${style.bar}`}
                style={{ width: `${Math.max(4, analysis.risk_score)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Voice Guidance + Actions */}
        <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 lg:flex-row lg:items-center lg:justify-between">
          <VoiceControls
            textToSpeak={localContent?.voice_script || analysis.voice_script}
            language={reportLang}
            buttonLabel={UI_LABELS[reportLang].listenBtn}
          />

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg elevated-well p-1">
              <Languages className="ml-1.5 h-4 w-4 text-[var(--text-secondary)]" />
              {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLanguageSwitch(code)}
                  className={`rounded-md px-2.5 py-1.5 min-h-[34px] text-xs font-medium transition cursor-pointer ${
                    reportLang === code
                      ? 'bg-emerald-600 text-white font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {code === 'en' ? 'English' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-lg elevated-well px-3 py-2 min-h-[40px] text-xs font-medium hover:opacity-85 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Summary'}
            </button>

            <button
              type="button"
              onClick={() => exportAnalysisToPdf(analysis)}
              className="inline-flex items-center gap-1.5 rounded-lg elevated-well px-3 py-2 min-h-[40px] text-xs font-medium hover:opacity-85 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>

            <button
              type="button"
              onClick={() => navigate(`/assistant?analysisId=${encodeURIComponent(analysis.analysis_id)}`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
            >
              <MessageSquareHeart className="h-4 w-4" />
              Ask Orvexa
            </button>
          </div>
        </div>
      </div>

      {/* Inline Highlighted Message Signals */}
      <div className="surface-card rounded-xl p-4 sm:p-5 space-y-2.5 min-w-0">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Analyzed Message with Highlighted Risk Signals
        </div>
        <div className="rounded-lg elevated-well p-3.5 text-sm leading-relaxed break-words">
          {highlightedParts.map((part, i) =>
            part.hit ? (
              <mark
                key={i}
                className="rounded bg-amber-500/25 px-1 py-0.5 text-amber-400 font-semibold"
              >
                {part.text}
              </mark>
            ) : (
              <span key={i}>{part.text}</span>
            ),
          )}
        </div>
      </div>

      {/* Section B: Why This Message Is Suspicious + Risk Factors */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="surface-card rounded-xl p-4 sm:p-6 space-y-3 min-w-0">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-sky-500 shrink-0" />
            <h3 className="text-base sm:text-lg font-semibold">Why This Message Is Suspicious</h3>
          </div>
          <p className="text-sm leading-relaxed break-words">
            {localContent?.explanation || analysis.explanation}
          </p>

          {analysis.evidence_excerpts.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Exact Evidence Excerpts
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.evidence_excerpts.map((ev, idx) => (
                  <span
                    key={`${ev}-${idx}`}
                    className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-mono text-amber-500 break-all"
                  >
                    “{ev}”
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="surface-card rounded-xl p-4 sm:p-6 space-y-3 min-w-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
            <h3 className="text-base sm:text-lg font-semibold">Documented Risk Factors</h3>
          </div>
          {analysis.risk_factors.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No elevated risk factors were triggered in this text.
            </p>
          ) : (
            <ul className="space-y-2">
              {analysis.risk_factors.map((rf, i) => (
                <li
                  key={`${rf.factor}-${i}`}
                  className="flex items-start justify-between gap-3 rounded-lg elevated-well p-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium break-words">{rf.factor}</div>
                    <div className="text-xs text-[var(--text-secondary)] break-words">{rf.detail}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                      rf.points < 0
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-red-500/15 text-red-500'
                    }`}
                  >
                    {rf.points > 0 ? `+${rf.points}` : rf.points}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Section C: Manipulation Strategies */}
      <div className="surface-card rounded-xl p-4 sm:p-6 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-emerald-500 shrink-0" />
            <h3 className="text-base sm:text-lg font-semibold">
              Psychological Manipulation Strategies ({detectedTactics.length} Detected)
            </h3>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            “Don&apos;t just detect the scam. Decode the manipulation.”
          </span>
        </div>

        {detectedTactics.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            No psychological manipulation tactics were detected.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {detectedTactics.map((tactic) => {
              const loc = localContent?.tactics_localized?.[tactic.id];
              return (
                <div
                  key={tactic.id}
                  className="rounded-xl elevated-well p-4 space-y-2 border-l-4 border-l-amber-500 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-amber-500 break-words">
                      {loc?.name || tactic.localized_name || tactic.name}
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-500 shrink-0">
                      Detected
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed break-words">
                    {loc?.explanation || tactic.explanation}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] break-words">
                    <strong className="text-[var(--text-primary)]">Why dangerous:</strong>{' '}
                    {loc?.why_dangerous || tactic.why_dangerous}
                  </p>
                  {tactic.evidence.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {tactic.evidence.map((ev, idx) => (
                        <span
                          key={`${tactic.id}-ev-${idx}`}
                          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-mono text-emerald-500 break-all"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section D: What You Should Do & Reporting */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="surface-card rounded-xl p-4 sm:p-6 space-y-3 border-emerald-500/30 min-w-0">
          <div className="flex items-center gap-2 text-emerald-500">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <h3 className="text-base sm:text-lg font-semibold">What You Should Do</h3>
          </div>
          <ul className="space-y-2.5">
            {(localContent?.immediate_actions || analysis.immediate_actions).map((step, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-500">
                  {i + 1}
                </span>
                <span className="break-words">{step}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="surface-card rounded-xl p-4 sm:p-6 space-y-4 border-red-500/30 min-w-0">
          <div className="flex items-center gap-2 text-red-500">
            <XCircle className="h-5 w-5 shrink-0" />
            <h3 className="text-base sm:text-lg font-semibold">Actions To Avoid & Official Reporting</h3>
          </div>
          <ul className="space-y-2">
            {(localContent?.avoid_actions || analysis.avoid_actions).map((avoid, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                <span className="break-words">{avoid}</span>
              </li>
            ))}
          </ul>
          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs leading-relaxed space-y-2.5">
            <p className="break-words">{localContent?.reporting_guidance || analysis.reporting_guidance}</p>
            <div className="flex flex-wrap gap-2">
              <a
                href="tel:1930"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <PhoneCall className="h-3.5 w-3.5" /> Call 1930 Helpline
              </a>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 px-3 py-2 font-semibold text-sky-500 hover:bg-sky-500/10"
              >
                cybercrime.gov.in <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Confidence, Limitations & Feedback */}
      <div className="surface-card rounded-xl p-4 sm:p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1 text-xs text-[var(--text-secondary)] max-w-2xl">
          <div className="font-semibold text-[var(--text-primary)]">
            Confidence: {analysis.confidence_and_limitations.confidence_level.toUpperCase()} (
            {Math.round(analysis.confidence_and_limitations.confidence_score * 100)}%) · Engine:{' '}
            {analysis.ai_provider_used}
          </div>
          <p>{analysis.confidence_and_limitations.limitations[0]}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[var(--text-secondary)]">Helpful?</span>
          <button
            type="button"
            onClick={() => handleFeedback('helpful')}
            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 min-h-[38px] text-xs cursor-pointer ${
              feedbackSent === 'helpful'
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-semibold'
                : 'border-[var(--border-subtle)] elevated-well'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" /> Yes
          </button>
          <button
            type="button"
            onClick={() => handleFeedback('false_positive')}
            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 min-h-[38px] text-xs cursor-pointer ${
              feedbackSent === 'false_positive'
                ? 'border-amber-500 bg-amber-500/15 text-amber-500 font-semibold'
                : 'border-[var(--border-subtle)] elevated-well'
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" /> Over-flagged
          </button>
        </div>
      </div>
    </div>
  );
};
