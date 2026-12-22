import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Github,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { NavSection, ProjectItem } from '../types/portfolio';
import { RevealBlock, SafeImage, useBallCursor } from './MotionPrimitives';

interface ProjectDetailViewProps {
  project: ProjectItem;
  allProjects: ProjectItem[];
  onBack: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onNavigate: (section: NavSection) => void;
}

export function ProjectDetailView({
  project,
  allProjects,
  onBack,
  onSelectProject,
  onNavigate,
}: ProjectDetailViewProps) {
  const { setMode } = useBallCursor();
  const { t, localizeCategory } = useLanguage();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setMode('default');
    return () => setMode('default');
  }, [project.id, setMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMode('default');
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, setMode]);

  const publishedProjects = allProjects.filter((p) => p.published);
  const currentIndex = publishedProjects.findIndex((p) => p.id === project.id);
  const projectNumber =
    currentIndex >= 0 ? String(currentIndex + 1).padStart(2, '0') : '01';
  const totalCount = String(Math.max(1, publishedProjects.length)).padStart(2, '0');

  const hasSiblings = publishedProjects.length > 1 && currentIndex >= 0;
  const prevProject = hasSiblings
    ? publishedProjects[(currentIndex - 1 + publishedProjects.length) % publishedProjects.length]
    : null;
  const nextProject = hasSiblings
    ? publishedProjects[(currentIndex + 1) % publishedProjects.length]
    : null;

  const handleOpenProject = (target: ProjectItem) => {
    setMode('default');
    onSelectProject(target);
  };

  return (
    <article className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50">
      {/* Top Back Bar & Editorial Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => {
              setMode('default');
              onBack();
            }}
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-neutral-700 dark:text-zinc-300 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer group"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            {t.project.backToWork}
          </button>

          <p className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400 tabular-nums">
            {t.project.caseStudyLabel} {projectNumber} / {totalCount}
          </p>
        </div>
      </div>

      {/* Monumental Case Study Hero Header */}
      <header className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 pb-10 sm:pb-14">
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-6"
        >
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
            {localizeCategory(project.category)}
            {project.impactMetric ? ` · ${project.impactMetric}` : ''}
          </p>

          <h1
            style={{ textWrap: 'balance' }}
            className="font-display font-extrabold tracking-[-0.035em] leading-[0.96] text-[clamp(2.4rem,6vw,5.25rem)] text-neutral-950 dark:text-neutral-50 max-w-5xl"
          >
            {project.title}
          </h1>

          <p className="text-lg sm:text-2xl text-neutral-600 dark:text-zinc-300 leading-relaxed max-w-3xl font-normal">
            {project.subtitle}
          </p>

          {/* Actions Row */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-85 text-xs font-mono uppercase tracking-wider transition-opacity"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t.project.liveDemo}
              </a>
            )}
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 text-neutral-900 dark:text-zinc-100 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 text-xs font-mono uppercase tracking-wider transition-colors"
              >
                <Github className="w-3.5 h-3.5" />
                {t.project.sourceCode}
              </a>
            )}
          </div>
        </motion.div>

        {/* Unboxed Rebirth Metadata Strip */}
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 pt-6 border-t border-neutral-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs font-mono"
        >
          <div>
            <p className="uppercase tracking-[0.18em] text-neutral-400 dark:text-zinc-500">
              {t.project.discipline}
            </p>
            <p className="mt-1.5 text-sm font-sans font-medium text-neutral-950 dark:text-neutral-100">
              {localizeCategory(project.category)}
            </p>
          </div>
          <div>
            <p className="uppercase tracking-[0.18em] text-neutral-400 dark:text-zinc-500">
              {t.project.measuredOutcome}
            </p>
            <p className="mt-1.5 text-sm font-sans font-medium text-neutral-950 dark:text-neutral-100">
              {project.impactMetric || t.project.productionDelivered}
            </p>
          </div>
          <div>
            <p className="uppercase tracking-[0.18em] text-neutral-400 dark:text-zinc-500">
              {t.project.primaryStack}
            </p>
            <p className="mt-1.5 text-sm font-sans font-medium text-neutral-950 dark:text-neutral-100">
              {project.techStack.slice(0, 4).join(' · ')}
            </p>
          </div>
        </motion.div>
      </header>

      {/* Wide Case Study Showcase Visual */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24">
        <RevealBlock direction="scale">
          <div className="relative aspect-[16/9] max-h-[640px] w-full rounded-2xl overflow-hidden bg-neutral-100 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800">
            <SafeImage
              src={project.imageUrl}
              alt={project.title}
              titleFallback={project.title}
              className="w-full h-full object-cover"
            />
          </div>
        </RevealBlock>
      </section>

      {/* Editorial Numbered Narrative Sections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-20 sm:pb-28 space-y-16 sm:space-y-20">
        {/* 01 / Overview & Architecture */}
        <RevealBlock>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-12 pt-10 border-t border-neutral-200 dark:border-zinc-800">
            <div className="md:col-span-4">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                {t.project.section01}
              </p>
            </div>
            <div className="md:col-span-8 space-y-5">
              <p className="font-display text-xl sm:text-2xl font-medium leading-[1.5] text-neutral-900 dark:text-neutral-100">
                {project.summary}
              </p>
            </div>
          </div>
        </RevealBlock>

        {/* 02 / Execution & Impact */}
        {project.highlights.length > 0 && (
          <RevealBlock delay={0.05}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-12 pt-10 border-t border-neutral-200 dark:border-zinc-800">
              <div className="md:col-span-4">
                <p className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                  {t.project.section02}
                </p>
              </div>
              <div className="md:col-span-8">
                <ul className="divide-y divide-neutral-200 dark:divide-zinc-800 border-b border-neutral-200 dark:border-zinc-800">
                  {project.highlights.map((bullet, idx) => (
                    <li
                      key={`${idx}-${bullet.slice(0, 12)}`}
                      className="py-5 first:pt-0 flex items-start gap-6"
                    >
                      <span className="font-mono text-xs text-neutral-400 dark:text-zinc-500 pt-1 tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <p className="text-base sm:text-lg text-neutral-800 dark:text-zinc-200 leading-relaxed">
                        {bullet}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </RevealBlock>
        )}

        {/* 03 / Technology Stack */}
        {project.techStack.length > 0 && (
          <RevealBlock delay={0.08}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-12 pt-10 border-t border-neutral-200 dark:border-zinc-800">
              <div className="md:col-span-4">
                <p className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                  {t.project.section03}
                </p>
              </div>
              <div className="md:col-span-8">
                <div className="divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
                  {project.techStack.map((tech, idx) => (
                    <div
                      key={tech}
                      className="py-4 flex items-center justify-between text-xs sm:text-sm font-mono uppercase tracking-[0.14em] text-neutral-900 dark:text-zinc-200"
                    >
                      <span>{tech}</span>
                      <span className="text-neutral-400 dark:text-zinc-500 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </RevealBlock>
        )}

        {/* Subtle CTA Row */}
        <RevealBlock delay={0.1}>
          <div className="pt-10 border-t border-neutral-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                {t.project.ctaEyebrow}
              </p>
              <p className="mt-1.5 font-display text-xl sm:text-2xl font-semibold text-neutral-950 dark:text-neutral-50">
                {t.project.ctaTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode('default');
                onNavigate('contact');
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-85 text-xs font-mono uppercase tracking-wider whitespace-nowrap shrink-0 transition-opacity cursor-pointer"
            >
              {t.project.ctaButton}
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </RevealBlock>
      </section>

      {/* Next / Previous Project Navigation */}
      {nextProject && (
        <section
          onMouseLeave={() => setMode('default')}
          className="border-t border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
            <div className="flex items-center justify-between gap-4 mb-8">
              <p className="font-mono text-xs uppercase tracking-[0.28em] text-neutral-500 dark:text-zinc-400">
                {t.project.nextCaseStudy}
              </p>
              {prevProject && prevProject.id !== nextProject.id && (
                <button
                  type="button"
                  onClick={() => handleOpenProject(prevProject)}
                  className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-neutral-600 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {t.project.previousPrefix}: {prevProject.title}
                </button>
              )}
            </div>

            <div
              role="button"
              tabIndex={0}
              onMouseEnter={() => setMode('project')}
              onMouseLeave={() => setMode('default')}
              onClick={() => handleOpenProject(nextProject)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleOpenProject(nextProject);
                }
              }}
              className="group grid grid-cols-1 lg:grid-cols-12 gap-8 items-center cursor-pointer"
            >
              <div className="lg:col-span-7 space-y-3">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
                  {localizeCategory(nextProject.category)}
                  {nextProject.impactMetric ? ` · ${nextProject.impactMetric}` : ''}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50 group-hover:translate-x-2 transition-transform duration-300">
                  {nextProject.title}
                </h2>
                <p className="text-sm sm:text-base text-neutral-600 dark:text-zinc-400 max-w-xl">
                  {nextProject.subtitle}
                </p>
                <span className="inline-flex items-center gap-2 pt-2 font-mono text-xs uppercase tracking-wider text-neutral-950 dark:text-white">
                  {t.project.viewProject}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>

              <div className="lg:col-span-5">
                <div className="aspect-[16/10] rounded-xl overflow-hidden bg-neutral-200 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800">
                  <SafeImage
                    src={nextProject.imageUrl}
                    alt={nextProject.title}
                    titleFallback={nextProject.title}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
