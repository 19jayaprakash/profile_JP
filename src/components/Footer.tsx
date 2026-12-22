import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useRealtimeClock } from '../hooks/useRealtimeClock';
import { useLanguage } from '../i18n/LanguageContext';
import { NavSection, ProfileData } from '../types/portfolio';
import { RevealBlock } from './MotionPrimitives';

interface FooterProps {
  profile: ProfileData;
  onNavigate: (section: NavSection) => void;
}

export function Footer({ profile, onNavigate }: FooterProps) {
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const { time: istTime, dateLabel } = useRealtimeClock();
  const { t } = useLanguage();

  const copyValue = async (text: string, field: 'email' | 'phone') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <footer className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 border-t border-neutral-200/80 dark:border-zinc-800/80">
      {/* Dark Parametric Grid CTA Card matching Rebirth aesthetic */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-14">
        <RevealBlock direction="scale">
          <div className="relative overflow-hidden rounded-2xl bg-[#090B0E] text-white border border-zinc-800 p-8 sm:p-14 lg:p-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                backgroundSize: '42px 42px',
                transform: 'perspective(680px) rotateX(52deg) scale(1.45)',
                transformOrigin: 'center bottom',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090B0E] via-[#090B0E]/75 to-transparent"
            />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-6">
                <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
                  {profile.footerCtaTitle || t.footer.haveProject}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-full border border-white/40 hover:border-white hover:bg-white hover:text-neutral-950 text-xs font-mono uppercase tracking-wider text-white transition-colors cursor-pointer"
                >
                  {t.footer.sendMessage}
                </button>
              </div>

              <div className="lg:col-span-6 lg:text-right space-y-2">
                <p className="text-sm sm:text-base text-zinc-300 font-medium">
                  {profile.availability}
                </p>
                <p className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
                  {profile.footerRemoteLabel || t.footer.remoteLabel}
                </p>
              </div>
            </div>
          </div>
        </RevealBlock>
      </div>

      {/* Monumental Full-Width Display Name */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-8 overflow-hidden">
        <RevealBlock>
          <p className="font-display font-extrabold uppercase tracking-[-0.045em] leading-[0.88] text-neutral-950 dark:text-neutral-50 select-none text-[clamp(2.4rem,9.8vw,8.75rem)] whitespace-nowrap">
            {profile.name}
          </p>
        </RevealBlock>
      </div>

      {/* Clean 4-Column Rebirth Contact & Navigation Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pb-14 pt-6 border-t border-neutral-200/80 dark:border-zinc-800/80">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          {/* Col 1: Direct Email & Phone with Copy */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <a
                href={`mailto:${profile.email}`}
                className="text-neutral-900 dark:text-neutral-100 hover:underline truncate"
              >
                {profile.email}
              </a>
              <button
                type="button"
                onClick={() => copyValue(profile.email, 'email')}
                aria-label={t.common.copy}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer shrink-0"
              >
                {copiedField === 'email' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`tel:${profile.phone.replace(/\s+/g, '')}`}
                className="text-neutral-900 dark:text-neutral-100 hover:underline font-mono text-xs sm:text-sm"
              >
                {profile.phone}
              </a>
              <button
                type="button"
                onClick={() => copyValue(profile.phone, 'phone')}
                aria-label={t.common.copy}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer shrink-0"
              >
                {copiedField === 'phone' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Col 2: Local Time */}
          <div className="space-y-1">
            <p className="text-xs text-neutral-500 dark:text-zinc-400">
              {t.footer.currentTime}
            </p>
            <p className="font-mono text-base font-medium text-neutral-950 dark:text-neutral-100 tabular-nums">
              {istTime}{' '}
              <span className="font-sans text-sm font-normal text-neutral-600 dark:text-zinc-400">
                Bengaluru (IST)
              </span>
            </p>
            <p className="font-mono text-xs text-neutral-500 dark:text-zinc-400 tabular-nums">
              {dateLabel}
            </p>
          </div>

          {/* Col 3: Location & Credentials */}
          <div className="space-y-1 text-neutral-600 dark:text-zinc-400 leading-relaxed">
            <p className="text-neutral-900 dark:text-neutral-100 font-medium">
              {profile.location}
            </p>
            <p>{profile.educationDegree}</p>
            <p className="text-xs font-mono">
              {profile.languages.join(' · ')}
            </p>
          </div>

          {/* Col 4: Navigation & Socials */}
          <div className="flex flex-col sm:items-end space-y-1.5 text-sm">
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors"
              >
                GitHub
              </a>
            )}
            {profile.linkedinUrl && (
              <a
                href={profile.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors"
              >
                LinkedIn
              </a>
            )}
            {profile.twitterUrl && (
              <a
                href={profile.twitterUrl}
                target="_blank"
                rel="noreferrer"
                className="text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors"
              >
                X / Twitter
              </a>
            )}
            {profile.instagramUrl && (
              <a
                href={profile.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors"
              >
                Instagram
              </a>
            )}
            {profile.portfolioUrl && (
              <a
                href={profile.portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors"
              >
                Website
              </a>
            )}
            {profile.resumeUrl && (
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors"
              >
                {t.footer.resumePdf}
              </a>
            )}
            <button
              type="button"
              onClick={() => onNavigate('work')}
              className="text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.footer.work}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('blog')}
              className="text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.footer.thoughts}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
