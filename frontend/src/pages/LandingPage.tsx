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
      color: 'text-emerald-500',
    },
    {
      icon: ShieldAlert,
      title: '12 Indian Fraud Categories',
      desc: 'Detects banking KYC alerts, UPI QR/PIN traps, Digital Arrest video-call extortion, fake Telegram task jobs, phishing APKs, and delivery scams.',
      color: 'text-amber-500',
    },
    {
      icon: Volume2,
      title: 'Voice-First Safety Guidance',
      desc: 'Speaks clear, non-technical action steps aloud in English, Kannada, and Hindi so elders and first-time smartphone users can act safely.',
      color: 'text-sky-500',
    },
    {
      icon: MessageSquareHeart,
      title: 'Interactive Safety Assistant',
      desc: 'Talk to Orvexa walks you through real situations—whether you only got a message, clicked a link, shared an OTP, or lost money.',
      color: 'text-red-500',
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
    <div className="space-y-12 pb-8 min-w-0">
      {/* Hero Section — Clean solid editorial surface, zero decorative gradients */}
      <section className="surface-card rounded-2xl p-6 sm:p-10 lg:p-14 border-l-4 border-l-emerald-500">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Orvexa · English · ಕನ್ನಡ · हिन्दी</span>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl leading-tight">
            A scam doesn&apos;t just steal money.{' '}
            <span className="text-emerald-500">It manipulates trust.</span>
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
            Orvexa doesn&apos;t just label messages as spam. It decodes the psychological pressure
            tactics used against you, explains the danger in simple local language, and speaks
            step-by-step protection advice aloud.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
            <Link
              to="/analyze"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 min-h-[48px] text-sm font-bold text-white hover:bg-emerald-500 transition"
            >
              <span>{labels.analyzeCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/assistant"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-6 py-3.5 min-h-[48px] text-sm font-semibold hover:border-emerald-500/50 transition"
            >
              <MessageSquareHeart className="h-4 w-4 text-emerald-500" />
              <span>{labels.talkCta}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold sm:text-2xl">How Orvexa Works</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Designed for everyone—from first-time smartphone users and elders to security teams.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              step: '01',
              icon: FileSearch,
              title: 'Submit Text, Screenshot, or Audio',
              desc: 'Paste an SMS/WhatsApp message, upload a screenshot for local OCR extraction, or transcribe a suspicious call recording.',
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
              desc: 'Get plain-language instructions in English, Kannada, or Hindi with voice playback and interactive assistant guidance.',
            },
          ].map((item) => (
            <div key={item.step} className="surface-card rounded-xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest text-emerald-500">STEP {item.step}</span>
                <item.icon className="h-5 w-5 text-sky-500" />
              </div>
              <h3 className="text-base font-semibold">{item.title}</h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="space-y-5">
        <h2 className="text-xl font-bold sm:text-2xl">Core Capabilities</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((f) => (
            <div key={f.title} className="surface-card rounded-xl p-5 flex items-start gap-4">
              <div className="rounded-lg elevated-well p-2.5 shrink-0">
                <f.icon className={`h-5 w-5 ${f.color}`} />
              </div>
              <div className="space-y-1 min-w-0">
                <h3 className="text-base font-semibold">{f.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Example Decoded Analysis */}
      <section className="surface-card rounded-2xl p-5 sm:p-7 border-amber-500/35 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
              Example Manipulation Breakdown
            </span>
            <h2 className="text-lg sm:text-xl font-bold mt-0.5">
              See Why Ordinary Spam Filters Miss Psychological Traps
            </h2>
          </div>
          <Link
            to="/analyze"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2.5 min-h-[40px] text-xs font-bold text-slate-950 hover:bg-amber-400 shrink-0"
          >
            Try Your Own Message <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-xl elevated-well p-4 font-mono text-xs sm:text-sm leading-relaxed break-words">
          “This is <span className="rounded bg-amber-500/20 px-1 text-amber-500 font-semibold">CBI Cyber Cell</span>. A parcel in your Aadhaar name has drugs.{' '}
          <span className="rounded bg-red-500/20 px-1 text-red-500 font-semibold">Non-bailable arrest warrant</span> issued.{' '}
          <span className="rounded bg-sky-500/20 px-1 text-sky-500 font-semibold">Stay on video call and do not tell anyone</span>.{' '}
          <span className="rounded bg-emerald-500/20 px-1 text-emerald-500 font-semibold">Transfer Rs 45,000 immediately</span>.”
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { tag: 'Authority Impersonation', ev: '"CBI Cyber Cell"' },
            { tag: 'Threat-Based Coercion', ev: '"Non-bailable arrest warrant"' },
            { tag: 'Secrecy Enforcement', ev: '"do not tell anyone"' },
            { tag: 'Artificial Urgency + Fee', ev: '"Transfer Rs 45,000 immediately"' },
          ].map((ex) => (
            <div key={ex.tag} className="rounded-lg elevated-well p-3">
              <div className="font-semibold text-amber-500">{ex.tag}</div>
              <div className="mt-1 text-[var(--text-secondary)]">Evidence: {ex.ev}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Languages */}
      <section className="space-y-5">
        <div className="flex items-center gap-2">
          <Globe2 className="h-5 w-5 text-emerald-500" />
          <h2 className="text-xl font-bold sm:text-2xl">Built for Multilingual India</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {languagesList.map((l) => (
            <div key={l.code} className="surface-card rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold">{l.native}</span>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-500">
                  {l.code}
                </span>
              </div>
              <div className="text-xs text-[var(--text-secondary)]">{l.name} · Voice + Text</div>
              <p className="pt-1 text-xs italic text-[var(--text-secondary)]">{l.sample}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Security */}
      <section className="surface-card rounded-xl p-5 sm:p-7 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-emerald-500 font-semibold text-xs uppercase tracking-wider">
            <Lock className="h-4 w-4" />
            <span>Privacy-First Architecture</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold">Your sensitive codes are never logged or sold.</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Orvexa runs without mandatory paid API keys. Uploaded screenshots and audio files are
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
            <div key={point} className="flex items-center gap-2 text-emerald-500 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{point}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 text-sky-500 font-medium">
            <EyeOff className="h-4 w-4 shrink-0" />
            <span>No raw image/audio retention</span>
          </div>
        </div>
      </section>
    </div>
  );
};
