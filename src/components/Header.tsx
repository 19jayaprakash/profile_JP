import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Globe, Menu, Moon, Sun, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { NavSection } from '../types/portfolio';

interface HeaderProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  brandName: string;
}

export function Header({
  activeSection,
  onNavigate,
  theme,
  onToggleTheme,
  brandName,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();

  const navItems: { id: NavSection; label: string }[] = [
    { id: 'home', label: t.nav.overview },
    { id: 'work', label: t.nav.work },
    { id: 'experience', label: t.nav.experience },
    { id: 'blog', label: t.nav.thoughts },
  ];

  const handleNav = (section: NavSection) => {
    setMobileOpen(false);
    onNavigate(section);
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 w-full px-3 sm:px-6 pt-3 pb-2 pointer-events-none">
      {/* Floating Frosted Glass Navigation Bar */}
      <div className="pointer-events-auto relative max-w-7xl mx-auto rounded-2xl border border-neutral-900/10 dark:border-white/12 bg-white/78 dark:bg-[#0B0C10]/65 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] transition-colors">
        {/* Delicate specular glass top edge highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/90 dark:via-white/30 to-transparent"
        />

        <div className="px-4 sm:px-6 h-14 sm:h-15 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-display text-sm sm:text-base font-extrabold tracking-tight uppercase text-neutral-950 dark:text-neutral-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white rounded hover:opacity-75 transition-opacity"
          >
            {brandName}
          </button>

          {/* Zone 2: Clean single-line Rebirth Mono/Sans Nav Links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive =
                activeSection === item.id ||
                (item.id === 'work' && activeSection === 'project');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative px-4 py-1.5 rounded-full text-xs font-mono tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
                    isActive
                      ? 'text-neutral-950 dark:text-white font-semibold'
                      : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="header-glass-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-neutral-950/[0.08] dark:bg-white/[0.14] border border-neutral-950/10 dark:border-white/15"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Glass Language Switcher (EN | DE) + Theme Toggle + Contact CTA */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div
              role="group"
              aria-label={t.common.languageLabel}
              className="hidden sm:inline-flex items-center rounded-full border border-neutral-900/10 dark:border-white/12 bg-white/50 dark:bg-white/[0.06] backdrop-blur-md p-0.5"
            >
              <Globe className="w-3.5 h-3.5 text-neutral-500 dark:text-zinc-400 ml-2 mr-1" />
              {(['en', 'de'] as const).map((code) => {
                const active = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-full font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                        : 'text-neutral-600 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white'
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? t.common.switchToLight : t.common.switchToDark}
              title={theme === 'dark' ? t.common.switchToLight : t.common.switchToDark}
              className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-neutral-900/10 dark:border-white/12 bg-white/50 dark:bg-white/[0.06] backdrop-blur-md text-neutral-800 dark:text-zinc-200 hover:bg-white/80 dark:hover:bg-white/[0.12] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-neutral-800" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={() => handleNav('contact')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-85 text-xs font-mono uppercase tracking-wider whitespace-nowrap shrink-0 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white"
            >
              {t.nav.contact}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? t.common.closeMenu : t.common.openMenu}
              className="md:hidden w-9 h-9 inline-flex items-center justify-center rounded-full border border-neutral-900/10 dark:border-white/12 bg-white/50 dark:bg-white/[0.06] backdrop-blur-md text-neutral-900 dark:text-zinc-100 cursor-pointer"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Frosted Glass Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden overflow-hidden border-t border-neutral-900/10 dark:border-white/10"
            >
              <div className="px-4 py-4 space-y-2">
                <div className="space-y-1">
                  {navItems.map((item) => {
                    const isActive =
                      activeSection === item.id ||
                      (item.id === 'work' && activeSection === 'project');
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-neutral-950/[0.08] dark:bg-white/[0.12] text-neutral-950 dark:text-white font-semibold'
                            : 'text-neutral-700 dark:text-zinc-300 hover:bg-neutral-950/[0.05] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-neutral-900/10 dark:border-white/10 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-neutral-600 dark:text-zinc-300">
                    <Globe className="w-3.5 h-3.5" />
                    {lang === 'en' ? 'Language' : 'Sprache'}
                  </span>
                  <div className="inline-flex items-center rounded-full border border-neutral-900/10 dark:border-white/12 bg-white/40 dark:bg-white/[0.06] p-0.5">
                    {(['en', 'de'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLang(code)}
                        className={`px-3 py-1 rounded-full font-mono text-[11px] uppercase tracking-wider cursor-pointer ${
                          lang === code
                            ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                            : 'text-neutral-600 dark:text-zinc-300'
                        }`}
                      >
                        {code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleNav('contact')}
                  className="w-full mt-2 px-4 py-2.5 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 text-xs font-mono uppercase tracking-wider text-center cursor-pointer"
                >
                  {t.nav.contact}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
