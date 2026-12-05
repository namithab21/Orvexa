import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, PhoneCall, Sun, X } from 'lucide-react';
import { OrvexaLogo } from '../components/Logo';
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
    `rounded-lg px-3 py-2.5 text-sm font-medium transition min-h-[44px] inline-flex items-center ${
      isActive
        ? 'bg-emerald-500/15 text-emerald-500 font-semibold'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 min-w-0" onClick={() => setMobileOpen(false)}>
            <OrvexaLogo size={32} />
            <div className="min-w-0">
              <div className="text-base font-bold tracking-tight leading-tight truncate">{labels.brand}</div>
              <div className="text-[11px] text-emerald-500 font-medium truncate">{labels.tagline}</div>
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

          {/* Desktop Controls */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
              {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    language === code
                      ? 'bg-emerald-600 text-white font-semibold'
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
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          {/* Mobile Compact Controls */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-secondary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[var(--border-subtle)] px-4 py-3 space-y-3 bg-[var(--bg-surface)]">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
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
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
              <span className="text-xs text-[var(--text-secondary)] font-medium">Language</span>
              <div className="flex gap-1">
                {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`rounded-lg px-3 py-2 min-h-[40px] text-xs font-medium ${
                      language === code
                        ? 'bg-emerald-600 text-white font-semibold'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8 min-w-0">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-5">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <OrvexaLogo size={20} />
            <span>
              <strong className="text-[var(--text-primary)]">Orvexa</strong> — Privacy-first Multilingual Fraud Intelligence.
            </span>
          </div>
          <a
            href="tel:1930"
            className="inline-flex items-center gap-2 text-emerald-500 font-semibold hover:underline"
          >
            <PhoneCall className="h-3.5 w-3.5 shrink-0" />
            <span>{labels.helplineLabel}</span>
          </a>
        </div>
      </footer>
    </div>
  );
};
