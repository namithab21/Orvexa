import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ExternalLink,
  Loader2,
  MessageSquareHeart,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { apiClient } from '../services/apiClient';
import type { DashboardStatsResponse, LanguageCode } from '../types/api';

const RISK_COLORS: Record<string, string> = {
  LOW: '#10b981',
  SUSPICIOUS: '#f59e0b',
  'HIGH RISK': '#f97316',
  CRITICAL: '#ef4444',
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { language, setLanguage } = useApp();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [quickText, setQuickText] = useState('');
  const [quickBusy, setQuickBusy] = useState(false);

  const loadStats = () => {
    setLoading(true);
    apiClient
      .getDashboardStats()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleQuickAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    setQuickBusy(true);
    try {
      const res = await apiClient.analyzeText(quickText, language, true);
      navigate(`/analyze?id=${encodeURIComponent(res.analysis_id)}`);
    } finally {
      setQuickBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiClient.deleteAnalysis(id).catch(() => {});
    loadStats();
  };

  const safetyTips = [
    'Never enter your UPI PIN or scan a QR code to receive money—PINs are only for sending money.',
    'Indian Police, CBI, and TRAI never conduct “Digital Arrest” interrogations over video calls.',
    'If you share an OTP or lose money, call 1930 immediately and report on cybercrime.gov.in.',
  ];

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-6 lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold">Safety Command Dashboard</h1>
              <p className="text-sm text-[var(--text-secondary)]">
                Real statistics computed exclusively from your saved analyses.
              </p>
            </div>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
            >
              <MessageSquareHeart className="h-4 w-4" />
              Talk to ScamSense
            </Link>
          </div>

          <form onSubmit={handleQuickAnalyze} className="space-y-2.5 pt-2">
            <label htmlFor="quick-analyze" className="text-xs font-semibold text-[var(--text-secondary)]">
              Quick Fraud Check
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="quick-analyze"
                type="text"
                value={quickText}
                onChange={(e) => setQuickText(e.target.value)}
                placeholder="Paste a suspicious SMS or WhatsApp text for instant analysis..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-slate-950/60 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={quickBusy || !quickText.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                {quickBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Analyze
              </button>
            </div>
          </form>
        </div>

        {/* Language Preference + Tips */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Preferred Safety Language
          </h2>
          <div className="flex gap-2">
            {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`flex-1 rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                  language === code
                    ? 'bg-emerald-500 text-slate-950'
                    : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {code === 'en' ? 'English' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
              </button>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <div className="text-xs font-semibold text-emerald-400">Essential Safety Reminders</div>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              {safetyTips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Loading or Real Empty State vs Real Charts */}
      {loading ? (
        <div className="glass-card rounded-2xl p-12 flex items-center justify-center gap-3 text-sm text-[var(--text-secondary)]">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
          <span>Loading your analysis history...</span>
        </div>
      ) : !stats || stats.total_analyses === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center space-y-4">
          <ShieldCheck className="h-12 w-12 text-emerald-400 mx-auto" />
          <h2 className="text-xl font-bold">No Analyses Recorded Yet</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            ScamSense AI never shows fake statistics. Run your first message, screenshot, or voice
            transcript check to see real category and risk trends here.
          </p>
          <Link
            to="/analyze"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            Analyze Your First Message <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* Summary Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass-card rounded-2xl p-5">
              <div className="text-xs text-[var(--text-secondary)]">Total Saved Analyses</div>
              <div className="mt-1 text-3xl font-extrabold tabular-nums">{stats.total_analyses}</div>
            </div>
            <div className="glass-card rounded-2xl p-5 border border-red-500/25">
              <div className="text-xs text-red-300">High Risk / Critical</div>
              <div className="mt-1 text-3xl font-extrabold text-red-400 tabular-nums">
                {stats.high_or_critical_count}
              </div>
            </div>
            <div className="glass-card rounded-2xl p-5 border border-amber-500/25">
              <div className="text-xs text-amber-300">Suspicious</div>
              <div className="mt-1 text-3xl font-extrabold text-amber-400 tabular-nums">
                {stats.suspicious_count}
              </div>
            </div>
            <div className="glass-card rounded-2xl p-5 border border-emerald-500/25">
              <div className="text-xs text-emerald-300">Average Risk Score</div>
              <div className="mt-1 text-3xl font-extrabold text-emerald-400 tabular-nums">
                {stats.average_risk_score}
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold">Fraud Category Distribution</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.category_distribution}>
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold">Risk Level Distribution</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.risk_distribution}
                      dataKey="count"
                      nameKey="level"
                      cx="50%"
                      cy="50%"
                      outerRadius={84}
                      label={(entry) => `${entry.level}: ${entry.count}`}
                    >
                      {stats.risk_distribution.map((entry) => (
                        <Cell key={entry.level} fill={RISK_COLORS[entry.level] ?? '#64748b'} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Analyses */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Recent Analyses (Sensitive Digits Redacted)</h2>
              <Link to="/analyze" className="text-xs font-medium text-emerald-400 hover:underline">
                New Analysis
              </Link>
            </div>

            <div className="space-y-3">
              {stats.recent_analyses.map((item) => (
                <div
                  key={item.analysis_id}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-slate-900/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: `${RISK_COLORS[item.risk_level] ?? '#64748b'}25`,
                          color: RISK_COLORS[item.risk_level] ?? '#cbd5e1',
                        }}
                      >
                        {item.risk_level} ({item.risk_score})
                      </span>
                      <span className="text-sm font-semibold">{item.fraud_category_label}</span>
                      <span className="text-xs text-[var(--text-secondary)]">
                        · {item.input_mode.toUpperCase()} · {item.detected_language.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate">{item.message_preview}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/analyze?id=${encodeURIComponent(item.analysis_id)}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs hover:bg-slate-800"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-sky-400" />
                      View <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.analysis_id)}
                      aria-label="Delete analysis record"
                      className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

