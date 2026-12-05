import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Download,
  ExternalLink,
  Info,
  Languages,
  MessageSquareHeart,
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
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
    border: 'border-emerald-500/30',
    bar: 'bg-emerald-500',
  },
  SUSPICIOUS: {
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
    border: 'border-amber-500/30',
    bar: 'bg-amber-500',
  },
  'HIGH RISK': {
    badge: 'bg-orange-500/15 text-orange-400 border-orange-500/40',
    border: 'border-orange-500/40',
    bar: 'bg-orange-500',
  },
  CRITICAL: {
    badge: 'bg-red-500/15 text-red-400 border-red-500/40',
    border: 'border-red-500/50',
    bar: 'bg-red-500',
  },
};

const STATUS_LABELS: Record<string, string> = {
  low_risk: 'Low Risk Indicators',
  suspicious: 'Suspicious Communication',
  likely_fraudulent: 'Likely Fraudulent (Requires Official Verification)',
  requires_verification: 'Requires Independent Verification',
};

export const AnalysisReport: React.FC<AnalysisReportProps> = ({ analysis }) => {
  const navigate = useNavigate();
  const { language, setLanguage } = useApp();
  const [reportLang, setReportLang] = useState<LanguageCode>(language || analysis.output_language);
  const [feedbackSent, setFeedbackSent] = useState<string | null>(null);

  const localContent =
    analysis.localized_content[reportLang] ??
    analysis.localized_content[analysis.output_language] ??
    analysis.localized_content.en;

  const style = RISK_STYLES[analysis.risk_level];
  const detectedTactics = analysis.manipulation_strategies.filter((t) => t.detected);

  const handleLanguageSwitch = (nextLang: LanguageCode) => {
    setReportLang(nextLang);
    setLanguage(nextLang);
  };

  const handleFeedback = async (fb: 'helpful' | 'false_positive' | 'false_negative') => {
    try {
      await apiClient.submitFeedback(analysis.analysis_id, fb);
      setFeedbackSent(fb);
    } catch {
      // ignore if deleted or unsaved
    }
  };

  return (
    <div className="space-y-6">
      {/* Section A & E & F: Risk Overview + Local Language Switcher + Voice Guidance */}
      <div className={`glass-card rounded-2xl p-6 border ${style.border}`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${style.badge}`}>
                {analysis.risk_level === 'LOW' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <ShieldAlert className="h-4 w-4" />
                )}
                {analysis.risk_level}
              </span>
              <span className="rounded-full border border-slate-600/50 bg-slate-800/60 px-3 py-1 text-xs text-slate-300">
                {STATUS_LABELS[analysis.classification_status] || analysis.classification_status}
              </span>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs text-sky-300">
                {analysis.detected_language.primary_name}
              </span>
            </div>

            <h2 className="text-xl font-bold md:text-2xl">
              {localContent?.category_label || analysis.fraud_category_label}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {localContent?.risk_headline}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <div className="text-left md:text-right">
              <div className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                Calculated Risk Score
              </div>
              <div className="text-3xl font-extrabold tabular-nums">
                {analysis.risk_score}
                <span className="text-base font-normal text-[var(--text-secondary)]">/100</span>
              </div>
            </div>
            <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all ${style.bar}`}
                style={{ width: `${Math.max(4, analysis.risk_score)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Language switcher + Voice Guidance + Action buttons */}
        <div className="mt-6 flex flex-col gap-4 border-t border-[var(--border-subtle)] pt-5 lg:flex-row lg:items-center lg:justify-between">
          <VoiceControls
            textToSpeak={localContent?.voice_script || analysis.voice_script}
            language={reportLang}
            buttonLabel={UI_LABELS[reportLang].listenBtn}
          />

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-slate-900/50 p-1">
              <Languages className="ml-2 h-4 w-4 text-[var(--text-secondary)]" />
              {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLanguageSwitch(code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    reportLang === code
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {code === 'en' ? 'English' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => exportAnalysisToPdf(analysis)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>

            <button
              type="button"
              onClick={() => navigate(`/assistant?analysisId=${encodeURIComponent(analysis.analysis_id)}`)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 cursor-pointer"
            >
              <MessageSquareHeart className="h-4 w-4" />
              Ask ScamSense About This
            </button>
          </div>
        </div>
      </div>

      {/* Section B: Why This Message Is Suspicious + Evidence */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-sky-400" />
            <h3 className="text-lg font-semibold">Why This Message Is Suspicious</h3>
          </div>
          <p className="text-sm leading-relaxed text-[var(--text-primary)]">
            {localContent?.explanation || analysis.explanation}
          </p>

          {analysis.evidence_excerpts.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Exact Evidence Excerpts From Message
              </div>
              <div className="flex flex-wrap gap-2">
                {analysis.evidence_excerpts.map((ev, idx) => (
                  <span
                    key={`${ev}-${idx}`}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-mono text-amber-300"
                  >
                    “{ev}”
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Documented Risk Factors */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-400" />
            <h3 className="text-lg font-semibold">Documented Risk Factors</h3>
          </div>
          {analysis.risk_factors.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No elevated risk factors were triggered in this text.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {analysis.risk_factors.map((rf, i) => (
                <li
                  key={`${rf.factor}-${i}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-slate-900/40 p-3 text-sm"
                >
                  <div>
                    <div className="font-medium">{rf.factor}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{rf.detail}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                      rf.points < 0
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-red-500/15 text-red-300'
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
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-emerald-400" />
            <h3 className="text-lg font-semibold">
              Psychological Manipulation Strategies ({detectedTactics.length} Detected)
            </h3>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            “Don&apos;t just detect the scam. Decode the manipulation.”
          </span>
        </div>

        {detectedTactics.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            No psychological manipulation tactics (urgency, fear, coercion, credential baiting) were detected.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {detectedTactics.map((tactic) => {
              const loc = localContent?.tactics_localized?.[tactic.id];
              return (
                <div
                  key={tactic.id}
                  className="rounded-xl border border-amber-500/25 bg-slate-900/50 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-300">
                      {loc?.name || tactic.localized_name || tactic.name}
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                      Detected
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                    {loc?.explanation || tactic.explanation}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong className="text-slate-300">Why dangerous:</strong>{' '}
                    {loc?.why_dangerous || tactic.why_dangerous}
                  </p>
                  {tactic.evidence.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {tactic.evidence.map((ev, idx) => (
                        <span
                          key={`${tactic.id}-ev-${idx}`}
                          className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-emerald-300"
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
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-6 space-y-3 border border-emerald-500/25">
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            <h3 className="text-lg font-semibold">What You Should Do</h3>
          </div>
          <ul className="space-y-2.5">
            {(localContent?.immediate_actions || analysis.immediate_actions).map((step, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-4 border border-red-500/25">
          <div className="flex items-center gap-2 text-red-400">
            <XCircle className="h-5 w-5" />
            <h3 className="text-lg font-semibold">Actions To Avoid & Official Reporting</h3>
          </div>
          <ul className="space-y-2">
            {(localContent?.avoid_actions || analysis.avoid_actions).map((avoid, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                <span>{avoid}</span>
              </li>
            ))}
          </ul>
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs leading-relaxed text-sky-200">
            <p>{localContent?.reporting_guidance || analysis.reporting_guidance}</p>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 font-semibold text-sky-300 underline"
            >
              cybercrime.gov.in <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Confidence, Limitations & Feedback */}
      <div className="glass-card rounded-2xl p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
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
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
              feedbackSent === 'helpful'
                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                : 'border-[var(--border-subtle)] hover:bg-slate-800/60'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" /> Yes
          </button>
          <button
            type="button"
            onClick={() => handleFeedback('false_positive')}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
              feedbackSent === 'false_positive'
                ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                : 'border-[var(--border-subtle)] hover:bg-slate-800/60'
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" /> Over-flagged
          </button>
        </div>
      </div>
    </div>
  );
};

