import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Download, FileText, Globe2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ExperienceItem, ProfileData } from '../types/portfolio';
import { RevealBlock } from './MotionPrimitives';

interface ExperienceViewProps {
  profile: ProfileData;
  experiences: ExperienceItem[];
}

function getLanguageMeta(entry: string): {
  name: string;
  level: string;
  percent: number;
} {
  const parts = entry.split(/—|–|-/);
  const name = (parts[0] || entry).trim();
  const level = (parts.slice(1).join('—') || '').trim();
  const lower = entry.toLowerCase();

  let percent = 70;
  if (lower.includes('native') || lower.includes('muttersprache')) {
    percent = 100;
  } else if (
    lower.includes('professional') ||
    lower.includes('verhandlungssicher') ||
    lower.includes('fluent') ||
    lower.includes('c1') ||
    lower.includes('c2')
  ) {
    percent = 92;
  } else if (lower.includes('b2')) {
    percent = 75;
  } else if (lower.includes('b1')) {
    percent = 60;
  } else if (lower.includes('a2') || lower.includes('elementary') || lower.includes('grundlagen')) {
    percent = 40;
  } else if (lower.includes('a1')) {
    percent = 25;
  }

  return { name, level, percent };
}

export function ExperienceView({ profile, experiences }: ExperienceViewProps) {
  const { t } = useLanguage();
  const prefersReduced = useReducedMotion();

  const visibleExperiences = experiences.filter((e) => e.published);
  const totalSkillsCount =
    profile.skillsFrontend.length + profile.skillsTools.length + profile.skillsDesign.length;

  const skillRows = [
    {
      index: '01',
      label: t.experience.skillsFrontend,
      items: profile.skillsFrontend,
    },
    {
      index: '02',
      label: t.experience.skillsTools,
      items: profile.skillsTools,
    },
    {
      index: '03',
      label: t.experience.skillsDesign,
      items: profile.skillsDesign,
    },
  ];

  return (
    <article className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50">
      {/* HERO HEADER */}
      <header className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 sm:pt-20 pb-12 sm:pb-16">
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end"
        >
          <div className="lg:col-span-8 space-y-5">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-neutral-500 dark:text-zinc-400">
              {t.experience.eyebrow}
            </p>
            <h1
              style={{ textWrap: 'balance' }}
              className="font-display font-extrabold tracking-[-0.04em] leading-[0.95] text-[clamp(2.6rem,6.5vw,5.5rem)] text-neutral-950 dark:text-neutral-50"
            >
              {t.experience.title}
            </h1>
            <p className="text-base sm:text-xl text-neutral-600 dark:text-zinc-400 leading-[1.6] max-w-3xl">
              {profile.summary}
            </p>
          </div>

          {profile.resumeUrl && (
            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 text-neutral-900 dark:text-zinc-100 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 text-xs font-mono uppercase tracking-wider whitespace-nowrap transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                {t.experience.viewPdf}
              </a>
              <a
                href={profile.resumeUrl}
                download="Jayaprakash_R_Resume.pdf"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-85 text-xs font-mono uppercase tracking-wider whitespace-nowrap transition-opacity"
              >
                <Download className="w-3.5 h-3.5" />
                {t.experience.downloadResume}
              </a>
            </div>
          )}
        </motion.div>

        {/* Unboxed 4-Column Rebirth Metrics Strip */}
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mt-14 pt-8 border-t border-neutral-200 dark:border-zinc-800 grid grid-cols-2 lg:grid-cols-4 gap-8"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
              {t.experience.statExperienceLabel}
            </p>
            <p className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50 tabular-nums">
              {t.experience.statExperienceValue}
            </p>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
              {t.experience.statRolesLabel}
            </p>
            <p className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50 tabular-nums">
              {String(visibleExperiences.length).padStart(2, '0')}
            </p>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
              {t.experience.statStackLabel}
            </p>
            <p className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50 tabular-nums">
              {totalSkillsCount}
            </p>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
              {t.experience.statLanguagesLabel}
            </p>
            <p className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50 tabular-nums">
              {String(profile.languages.length).padStart(2, '0')}
            </p>
          </div>
        </motion.div>
      </header>

      {/* SECTION 01: EDITORIAL CAREER TIMELINE */}
      <section className="bg-neutral-50 dark:bg-[#111113] border-t border-b border-neutral-200 dark:border-zinc-800 py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <RevealBlock className="mb-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-zinc-800">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
                {t.experience.sectionTimeline}
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50">
                {t.experience.timelineHeading}
              </h2>
            </div>
          </RevealBlock>

          <div className="divide-y divide-neutral-200 dark:divide-zinc-800">
            {visibleExperiences.map((exp, idx) => (
              <RevealBlock key={exp.id} delay={idx * 0.06}>
                <article className="py-10 sm:py-14 first:pt-2 last:pb-2 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                  {/* Left Meta Column */}
                  <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-3">
                    <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400 tabular-nums">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <span className="h-[1px] w-8 bg-neutral-300 dark:bg-zinc-700" aria-hidden="true" />
                      <span>{exp.period}</span>
                    </div>
                    <p className="font-display text-xl sm:text-2xl font-semibold text-neutral-950 dark:text-neutral-50">
                      {exp.company}
                    </p>
                    {exp.location && (
                      <p className="font-mono text-xs uppercase tracking-[0.18em] text-neutral-500 dark:text-zinc-400">
                        {exp.location}
                      </p>
                    )}
                  </div>

                  {/* Right Narrative Column */}
                  <div className="lg:col-span-8 space-y-8">
                    <div className="space-y-4">
                      <h3 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-neutral-950 dark:text-neutral-50">
                        {exp.role}
                      </h3>
                      {exp.summary && (
                        <p className="text-base sm:text-lg text-neutral-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
                          {exp.summary}
                        </p>
                      )}
                    </div>

                    {exp.highlights.length > 0 && (
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400 mb-4">
                          {t.experience.keyResponsibilities}
                        </p>
                        <ul className="divide-y divide-neutral-200/80 dark:divide-zinc-800/80 border-t border-b border-neutral-200/80 dark:border-zinc-800/80">
                          {exp.highlights.map((bullet, bIdx) => (
                            <li
                              key={`${exp.id}-${bIdx}`}
                              className="py-4 flex items-start gap-5 text-sm sm:text-base text-neutral-800 dark:text-zinc-200 leading-relaxed"
                            >
                              <span className="font-mono text-xs text-neutral-400 dark:text-zinc-500 pt-1 tabular-nums shrink-0">
                                {String(bIdx + 1).padStart(2, '0')}
                              </span>
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {exp.techStack.length > 0 && (
                      <div className="pt-1 space-y-2">
                        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                          {t.experience.coreStack}
                        </p>
                        <p className="font-mono text-xs sm:text-sm text-neutral-900 dark:text-zinc-100 leading-relaxed">
                          {exp.techStack.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: TECHNICAL MATRIX */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-20 sm:py-28">
        <RevealBlock className="mb-12">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
            {t.experience.sectionCapabilities}
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50">
            {t.experience.capabilitiesHeading}
          </h2>
        </RevealBlock>

        <div className="divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
          {skillRows.map((row, idx) => (
            <RevealBlock key={row.index} delay={idx * 0.05}>
              <div className="py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-4 flex items-baseline gap-4">
                  <span className="font-mono text-xs text-neutral-400 dark:text-zinc-500 tabular-nums">
                    {row.index}
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-neutral-950 dark:text-neutral-50">
                    {row.label}
                  </h3>
                </div>
                <div className="lg:col-span-8 flex flex-wrap gap-x-8 gap-y-3 items-baseline">
                  {row.items.map((skill) => (
                    <span
                      key={skill}
                      className="font-mono text-xs sm:text-sm uppercase tracking-[0.12em] text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </RevealBlock>
          ))}
        </div>
      </section>

      {/* SECTION 03: ACADEMIC & LANGUAGES (WITH GERMAN A2) */}
      <section className="bg-neutral-50 dark:bg-[#111113] border-t border-neutral-200 dark:border-zinc-800 py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <RevealBlock className="mb-14">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
              {t.experience.sectionAcademic}
            </p>
          </RevealBlock>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Education Column */}
            <RevealBlock direction="left" className="lg:col-span-6 space-y-6">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50">
                {t.experience.educationHeading}
              </h2>

              <div className="pt-6 border-t border-neutral-200 dark:border-zinc-800 space-y-4">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400 tabular-nums">
                  {profile.educationPeriod}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-neutral-950 dark:text-neutral-50">
                  {profile.educationDegree}
                </h3>
                <p className="text-base text-neutral-600 dark:text-zinc-400">
                  {profile.educationInstitution}
                </p>
                <div className="pt-4 flex items-baseline gap-4">
                  <span className="font-display text-5xl sm:text-6xl font-bold tracking-[-0.04em] text-neutral-950 dark:text-neutral-50 tabular-nums">
                    {profile.educationCgpa}
                  </span>
                  <span className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                    {t.experience.cgpaLabel} / 10
                  </span>
                </div>
              </div>
            </RevealBlock>

            {/* Languages Column */}
            <RevealBlock direction="right" delay={0.08} className="lg:col-span-6 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50">
                  {t.experience.languagesHeading}
                </h2>
                <Globe2 className="w-6 h-6 text-neutral-400 dark:text-zinc-500" />
              </div>

              <div className="divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
                {profile.languages.map((entry, idx) => {
                  const meta = getLanguageMeta(entry);
                  return (
                    <div key={`${entry}-${idx}`} className="py-5 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-display text-xl sm:text-2xl font-semibold text-neutral-950 dark:text-neutral-50">
                          {meta.name}
                        </span>
                        {meta.level && (
                          <span className="font-mono text-xs uppercase tracking-[0.14em] text-neutral-500 dark:text-zinc-400">
                            {meta.level}
                          </span>
                        )}
                      </div>
                      <div className="h-[2px] w-full bg-neutral-200 dark:bg-zinc-800 overflow-hidden">
                        <motion.div
                          initial={prefersReduced ? { scaleX: meta.percent / 100 } : { scaleX: 0 }}
                          whileInView={{ scaleX: meta.percent / 100 }}
                          viewport={{ once: true, amount: 0.4 }}
                          transition={{
                            duration: 0.75,
                            delay: idx * 0.08,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{ transformOrigin: 'left center' }}
                          className="h-full w-full bg-neutral-950 dark:bg-white"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* SECTION 04: ENGINEERING APPROACH */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-20 sm:py-28 border-t border-neutral-200 dark:border-zinc-800">
        <RevealBlock className="mb-14">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
            {t.experience.sectionDelivery}
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50">
            {t.experience.deliveryHeading}
          </h2>
        </RevealBlock>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
          {t.experience.deliveryPillars.map((pillar, idx) => (
            <RevealBlock
              key={pillar.index}
              delay={idx * 0.08}
              className="pt-6 border-t border-neutral-300 dark:border-zinc-700 space-y-4"
            >
              <div className="flex items-center justify-between text-neutral-400 dark:text-zinc-500">
                <span className="font-mono text-xs tabular-nums">{pillar.index}</span>
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-neutral-50">
                {pillar.title}
              </h3>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-zinc-400 leading-relaxed">
                {pillar.description}
              </p>
            </RevealBlock>
          ))}
        </div>
      </section>
    </article>
  );
}
