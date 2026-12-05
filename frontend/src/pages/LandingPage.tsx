import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  EyeOff,
  FileSearch,
  Globe2,
  Lock,
  MessageSquareHeart,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { UI_LABELS, useApp } from '../contexts/AppContext';

export const LandingPage: React.FC = () => {
  const { language } = useApp();
  const labels = UI_LABELS[language];

  const features = [
    {
      icon: Brain,
      title: 'Psychological Manipulation Decoder',
      desc: 'Identifies 10 persuasion tactics—fear induction, artificial urgency, secrecy enforcement, authority impersonation, and credential baiting—with exact evidence.',
      color: 'text-emerald-400',
    },
    {
      icon: ShieldAlert,
      title: '12 Indian Fraud Categories',
      desc: 'Detects banking KYC alerts, UPI QR/PIN traps, Digital Arrest video-call extortion, fake Telegram task jobs, phishing APKs, and delivery scams.',
      color: 'text-amber-400',
    },
    {
      icon: Volume2,
      title: 'Voice-First Safety Guidance',
      desc: 'Speaks clear, non-technical action steps aloud in English, Kannada, and Hindi so elders and first-time smartphone users can act safely.',
      color: 'text-sky-400',
    },
    {
      icon: MessageSquareHeart,
      title: 'Interactive Safety Assistant',
      desc: 'Talk to ScamSense walks you through real situations—whether you only got a message, clicked a link, shared an OTP, or lost money.',
      color: 'text-rose-400',
    },
  ];

  const languagesList = [
    {
      code: 'EN',
      name: 'English',
      native: 'English',
      sample: '"Never share your OTP. Contact your bank using its official number."',
    },
    {
      code: 'KN',
      name: 'Kannada',
      native: 'ಕನ್ನಡ',
      sample: '"ಯಾರಿಗೂ OTP ಹೇಳಬೇಡಿ. ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ನ ಅಧಿಕೃತ ನಂಬರ್ ಮೂಲಕ ಮಾತ್ರ ಪರಿಶೀಲಿಸಿ."',
    },
    {
      code: 'HI',
      name: 'Hindi',
      native: 'हिन्दी',
      sample: '"किसी को भी OTP न बताएं। केवल बैंक के आधिकारिक नंबर से जांच करें।"',
    },
  ];

  return (
    <div className="space-y-16 pb-10">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-br from-slate-900/90 via-slate-900/70 to-emerald-950/40 p-8 sm:p-12 lg:p-16">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Multilingual Fraud Intelligence · English · ಕನ್ನಡ · हिन्दी</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
            A scam doesn&apos;t just steal money.{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-sky-400 bg-clip-text text-transparent">
              It manipulates trust.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
            ScamSense AI doesn&apos;t just label messages as spam. It decodes the psychological pressure
            tactics used against you, explains the danger in simple local language, and speaks
            step-by-step protection advice aloud.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/analyze"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/20"
            >
              <span>{labels.analyzeCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/10 px-6 py-3.5 text-sm font-semibold text-sky-300 hover:bg-sky-500/20 transition"
            >
              <MessageSquareHeart className="h-4 w-4" />
              <span>{labels.talkCta}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl font-bold sm:text-3xl">How ScamSense AI Works</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Designed for everyone—from first-time smartphone users and elders to security-conscious teams.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: '01',
              icon: FileSearch,
              title: 'Submit Text, Screenshot, or Audio',
              desc: 'Paste an SMS/WhatsApp message, drop a screenshot for local OCR extraction, or transcribe a suspicious call recording.',
            },
            {
              step: '02',
              icon: Brain,
              title: 'Decode Fraud & Manipulation',
              desc: 'Our modular engine identifies the scam type, extracts exact manipulation phrases, and calculates an explainable risk score.',
            },
            {
              step: '03',
              icon: Volume2,
              title: 'Listen & Act Safely',
              desc: 'Get plain-language instructions in English, Kannada, or Hindi with voice playback and 24x7 interactive assistant guidance.',
            },
          ].map((item) => (
            <div key={item.step} className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest text-emerald-400">STEP {item.step}</span>
                <item.icon className="h-5 w-5 text-sky-400" />
              </div>
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Features */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold sm:text-3xl">Core Capabilities</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.title} className="glass-card rounded-2xl p-6 flex items-start gap-4">
              <div className="rounded-xl bg-slate-800/80 p-3 shrink-0">
                <f.icon className={`h-6 w-6 ${f.color}`} />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold">{f.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Example Decoded Analysis */}
      <section className="glass-card rounded-3xl p-6 sm:p-8 border border-amber-500/30 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Example Manipulation Breakdown
            </span>
            <h2 className="text-xl font-bold mt-1">See Why Ordinary Spam Filters Miss Psychological Traps</h2>
          </div>
          <Link
            to="/analyze"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            Try With Your Own Message <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-xl border border-slate-700/70 bg-slate-950/60 p-4 font-mono text-xs sm:text-sm text-slate-200 leading-relaxed">
          “This is <span className="rounded bg-amber-500/20 px-1 text-amber-300">CBI Cyber Cell</span>. A parcel in your Aadhaar name has drugs.{' '}
          <span className="rounded bg-red-500/20 px-1 text-red-300">Non-bailable arrest warrant</span> issued.{' '}
          <span className="rounded bg-sky-500/20 px-1 text-sky-300">Stay on video call and do not tell anyone</span>.{' '}
          <span className="rounded bg-emerald-500/20 px-1 text-emerald-300">Transfer Rs 45,000 immediately</span>.”
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { tag: 'Authority Impersonation', ev: '"CBI Cyber Cell"' },
            { tag: 'Threat-Based Coercion', ev: '"Non-bailable arrest warrant"' },
            { tag: 'Secrecy Enforcement', ev: '"do not tell anyone"' },
            { tag: 'Artificial Urgency + Fee', ev: '"Transfer Rs 45,000 immediately"' },
          ].map((ex) => (
            <div key={ex.tag} className="rounded-xl border border-[var(--border-subtle)] bg-slate-900/50 p-3">
              <div className="font-semibold text-amber-300">{ex.tag}</div>
              <div className="mt-1 text-[var(--text-secondary)]">Evidence: {ex.ev}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Languages */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Globe2 className="h-6 w-6 text-emerald-400" />
          <h2 className="text-2xl font-bold">Built for Multilingual India</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {languagesList.map((l) => (
            <div key={l.code} className="glass-card rounded-2xl p-6 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold">{l.native}</span>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-400">
                  {l.code}
                </span>
              </div>
              <div className="text-xs text-[var(--text-secondary)]">{l.name} · Voice + Text</div>
              <p className="pt-2 text-xs italic text-slate-300">{l.sample}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Security */}
      <section className="glass-card rounded-2xl p-6 sm:p-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
            <Lock className="h-4 w-4" />
            <span>Privacy-First & Offline-Capable Architecture</span>
          </div>
          <h2 className="text-xl font-bold">Your sensitive codes are never logged or sent to paid clouds.</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            ScamSense AI runs locally without mandatory API keys. Uploaded screenshots and audio files are
            processed transiently, OTPs and account numbers are redacted before saving history summaries,
            and untrusted messages are never executed as AI instructions.
          </p>
        </div>
        <div className="grid gap-2 text-xs shrink-0">
          {[
            'No paid API keys required',
            'Automatic OTP & account masking',
            'Screenshot OCR runs in your browser',
          ].map((point) => (
            <div key={point} className="flex items-center gap-2 text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{point}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 text-sky-300">
            <EyeOff className="h-4 w-4 shrink-0" />
            <span>No raw image/audio retention</span>
          </div>
        </div>
      </section>
    </div>
  );
};

