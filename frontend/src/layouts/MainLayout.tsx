import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, PhoneCall, Sun, X } from 'lucide-react';
import { ScamSenseLogo } from '../components/Logo';
import { UI_LABELS, useApp } from '../contexts/AppContext';
import type { LanguageCode } from '../types/api';

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, setLanguage, theme, toggleTheme } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const labels = UI_LABELS[language];

  const navItems = [
    { to: '/', label: labels.navHome },
    { to: '/analyze', label: labels.navAnalyze },
    { to: '/assistant', label: labels.navAssistant },
    { to: '/dashboard', label: labels.navDashboard },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-emerald-500/15 text-emerald-400'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-slate-800/40'
    }`;

  return (
    <div className="min-h-screen flex flex-col cyber-grid-bg">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <ScamSenseLogo size={34} />
            <div>
              <div className="text-base font-bold tracking-tight leading-none">{labels.brand}</div>
              <div className="text-[11px] text-emerald-400 font-medium">{labels.tagline}</div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass} end={item.to === '/'}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls: Language & Theme */}
          <div className="hidden md:flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-0.5">
              {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    language === code
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {code === 'en' ? 'EN' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="md:hidden rounded-lg border border-[var(--border-subtle)] p-2"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[var(--border-subtle)] px-4 py-3 space-y-3 bg-[var(--bg-secondary)]">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={linkClass}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex gap-1">
                {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                      language === code ? 'bg-emerald-500 text-slate-950' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs"
              >
                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <ScamSenseLogo size={22} />
            <span>
              <strong className="text-[var(--text-primary)]">ScamSense AI</strong> — Privacy-first Multilingual Fraud Intelligence.
            </span>
          </div>
          <div className="flex items-center gap-2 text-emerald-400 font-medium">
            <PhoneCall className="h-3.5 w-3.5" />
            <span>{labels.helplineLabel}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

