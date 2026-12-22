import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ProjectCategory, ProjectItem } from '../types/portfolio';
import { RevealBlock, SafeImage, useBallCursor } from './MotionPrimitives';

interface WorkViewProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

const CATEGORIES: ('All' | ProjectCategory)[] = [
  'All',
  'Full Stack',
  'AI & Automation',
  'Frontend',
  'Architecture',
];

const PAGE_SIZE_OPTIONS = [6, 9, 12] as const;

export function WorkView({ projects, onSelectProject }: WorkViewProps) {
  const [filter, setFilter] = useState<'All' | ProjectCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'index'>('grid');
  const [pageSize, setPageSize] = useState<number>(6);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const listTopRef = useRef<HTMLDivElement>(null);

  const { setMode } = useBallCursor();
  const { t, localizeCategory } = useLanguage();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    return () => setMode('default');
  }, [setMode]);

  const publishedProjects = useMemo(
    () => projects.filter((p) => p.published),
    [projects]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: publishedProjects.length };
    for (const p of publishedProjects) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [publishedProjects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedProjects.filter((p) => {
      const matchesCat = filter === 'All' || p.category === filter;
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.techStack.some((tech) => tech.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [publishedProjects, filter, searchQuery]);

  // Reset to page 1 when filters/search/pageSize change
  useEffect(() => {
    setCurrentPage(1);
  }, [filter, searchQuery, pageSize]);

  const effectivePageSize = pageSize <= 0 ? Math.max(1, filteredProjects.length) : pageSize;
  const totalPages = Math.max(1, Math.ceil(filteredProjects.length / effectivePageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedProjects = useMemo(() => {
    const start = (safePage - 1) * effectivePageSize;
    return filteredProjects.slice(start, start + effectivePageSize);
  }, [filteredProjects, safePage, effectivePageSize]);

  const rangeStart =
    filteredProjects.length === 0 ? 0 : (safePage - 1) * effectivePageSize + 1;
  const rangeEnd = Math.min(safePage * effectivePageSize, filteredProjects.length);

  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    listTopRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const handleOpenProject = (project: ProjectItem) => {
    setMode('default');
    onSelectProject(project);
  };

  const clearFilters = () => {
    setFilter('All');
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Build compact pagination list (supports 10+ pages gracefully with ellipsis)
  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const items: (number | 'ellipsis')[] = [1];
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    if (start > 2) items.push('ellipsis');
    for (let i = start; i <= end; i += 1) items.push(i);
    if (end < totalPages - 1) items.push('ellipsis');
    items.push(totalPages);
    return items;
  }, [totalPages, safePage]);

  const activeDisciplinesCount = Object.keys(categoryCounts).filter(
    (k) => k !== 'All' && categoryCounts[k] > 0
  ).length;

  return (
    <article className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50">
      {/* Editorial Rebirth Hero Header */}
      <header className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 sm:pt-20 pb-10 sm:pb-14">
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end"
        >
          <div className="lg:col-span-8 space-y-5">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-neutral-500 dark:text-zinc-400">
              {t.work.eyebrow}
            </p>
            <h1
              style={{ textWrap: 'balance' }}
              className="font-display font-extrabold tracking-[-0.04em] leading-[0.95] text-[clamp(2.5rem,6.2vw,5.25rem)] text-neutral-950 dark:text-neutral-50"
            >
              {t.work.title}
            </h1>
            <p className="text-base sm:text-xl text-neutral-600 dark:text-zinc-400 leading-[1.6] max-w-2xl">
              {t.work.description}
            </p>
          </div>

          <div className="lg:col-span-4 flex lg:justify-end gap-10 border-t lg:border-t-0 pt-6 lg:pt-0 border-neutral-200 dark:border-zinc-800">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
                {t.work.totalProjectsLabel}
              </p>
              <p className="mt-1.5 font-display text-4xl font-bold tracking-[-0.03em] tabular-nums">
                {String(publishedProjects.length).padStart(2, '0')}
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
                {t.work.categoriesLabel}
              </p>
              <p className="mt-1.5 font-display text-4xl font-bold tracking-[-0.03em] tabular-nums">
                {String(activeDisciplinesCount).padStart(2, '0')}
              </p>
            </div>
          </div>
        </motion.div>
      </header>

      {/* Sticky-Friendly Scalable Filter, Search & View Toolbar */}
      <div
        ref={listTopRef}
        className="scroll-mt-24 border-t border-b border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-[#111113]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 space-y-5">
          {/* Row 1: Category Filters + Grid/Index Toggle */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = filter === cat;
                const count = categoryCounts[cat] || 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilter(cat)}
                    className={`relative px-4 py-1.5 text-xs font-mono uppercase tracking-wider rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'text-white dark:text-neutral-950'
                        : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="work-filter-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-neutral-950 dark:bg-white rounded-full"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {localizeCategory(cat)}
                      <span
                        className={`text-[10px] tabular-nums ${
                          active
                            ? 'text-neutral-300 dark:text-neutral-600'
                            : 'text-neutral-400 dark:text-zinc-500'
                        }`}
                      >
                        {count}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Minimalist Search Input */}
              <div className="relative flex-1 sm:flex-none sm:w-64">
                <Search className="w-3.5 h-3.5 text-neutral-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.work.searchPlaceholder}
                  aria-label={t.work.searchAria}
                  className="w-full pl-9 pr-8 py-2 rounded-full border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] text-xs text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t.work.clearFilters}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Grid / Index Switch */}
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-full border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#09090B]">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label={t.work.grid}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider rounded-full cursor-pointer transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  {t.work.grid}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('index')}
                  aria-label={t.work.index}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider rounded-full cursor-pointer transition-colors ${
                    viewMode === 'index'
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  {t.work.index}
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Range Status & Per-Page Selector (Great for 10+ projects) */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-200/70 dark:border-zinc-800/70 text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-500 dark:text-zinc-400">
            <p className="tabular-nums">
              {t.work.showingPrefix} {rangeStart}–{rangeEnd} {t.work.showingOf}{' '}
              {filteredProjects.length} {t.work.projectsLabel}
              {totalPages > 1 ? ` · ${t.work.pageLabel} ${safePage}/${totalPages}` : ''}
            </p>

            <div className="flex items-center gap-2">
              <span>{t.work.perPageLabel}:</span>
              {PAGE_SIZE_OPTIONS.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setPageSize(size)}
                  className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors tabular-nums ${
                    pageSize === size
                      ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                      : 'hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  {size}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPageSize(0)}
                className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                  pageSize === 0
                    ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                    : 'hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                {t.work.allItems}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
        {filteredProjects.length === 0 ? (
          <div className="py-20 text-center space-y-5 border-t border-b border-neutral-200 dark:border-zinc-800">
            <p className="text-base text-neutral-600 dark:text-zinc-400">
              {t.work.emptyState}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 text-xs font-mono uppercase tracking-wider cursor-pointer transition-colors"
            >
              {t.work.clearFilters}
            </button>
          </div>
        ) : viewMode === 'index' ? (
          /* Clean Rebirth Index Rows (effortless scanning for 10+ projects) */
          <div
            onMouseLeave={() => setMode('default')}
            className="border-t border-b border-neutral-200 dark:border-zinc-800 divide-y divide-neutral-200 dark:divide-zinc-800"
          >
            <div className="hidden md:grid md:grid-cols-12 gap-4 py-3.5 text-[11px] font-mono uppercase tracking-[0.18em] text-neutral-400 dark:text-zinc-500">
              <span className="col-span-1">{t.work.colNo}</span>
              <span className="col-span-4">{t.work.colProject}</span>
              <span className="col-span-2">{t.work.colCategory}</span>
              <span className="col-span-3">{t.work.colStack}</span>
              <span className="col-span-2 text-right">{t.work.colOutcome}</span>
            </div>

            {paginatedProjects.map((project, idx) => {
              const absoluteNum = String(rangeStart + idx).padStart(2, '0');
              return (
                <motion.button
                  key={project.id}
                  type="button"
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.25), duration: 0.35 }}
                  onMouseEnter={() => setMode('project')}
                  onMouseLeave={() => setMode('default')}
                  onClick={() => handleOpenProject(project)}
                  className="group w-full text-left grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 py-6 items-center hover:bg-neutral-50/90 dark:hover:bg-[#111113] transition-colors cursor-pointer px-2 -mx-2 rounded-lg"
                >
                  <span className="md:col-span-1 font-mono text-xs text-neutral-400 dark:text-zinc-500 tabular-nums">
                    {absoluteNum}
                  </span>
                  <div className="md:col-span-4 space-y-1">
                    <p className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-neutral-950 dark:text-neutral-50 group-hover:translate-x-1.5 transition-transform duration-200">
                      {project.title}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-zinc-400 line-clamp-1">
                      {project.subtitle}
                    </p>
                  </div>
                  <span className="md:col-span-2 font-mono text-xs uppercase tracking-wider text-neutral-600 dark:text-zinc-300">
                    {localizeCategory(project.category)}
                  </span>
                  <span className="md:col-span-3 font-mono text-xs text-neutral-500 dark:text-zinc-400 truncate">
                    {project.techStack.join(' · ')}
                  </span>
                  <div className="md:col-span-2 flex items-center md:justify-end gap-2">
                    <span className="font-mono text-xs font-medium text-neutral-900 dark:text-neutral-100">
                      {project.impactMetric || t.work.inspect}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-950 dark:group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        ) : (
          /* Editorial Rebirth Case-Study Grid */
          <div
            onMouseLeave={() => setMode('default')}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14"
          >
            {paginatedProjects.map((project, idx) => {
              const absoluteNum = String(rangeStart + idx).padStart(2, '0');
              const isLead =
                idx === 0 &&
                safePage === 1 &&
                filter === 'All' &&
                !searchQuery.trim() &&
                paginatedProjects.length > 1;
              return (
                <RevealBlock
                  key={project.id}
                  delay={Math.min(idx * 0.05, 0.25)}
                  className={isLead ? 'md:col-span-2 lg:col-span-3' : ''}
                >
                  <article
                    role="button"
                    tabIndex={0}
                    onMouseEnter={() => setMode('project')}
                    onMouseLeave={() => setMode('default')}
                    onClick={() => handleOpenProject(project)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        handleOpenProject(project);
                      }
                    }}
                    className={`group cursor-pointer ${
                      isLead
                        ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pb-14 border-b border-neutral-200 dark:border-zinc-800'
                        : 'flex flex-col h-full'
                    }`}
                  >
                    <div
                      className={`overflow-hidden rounded-xl bg-neutral-100 dark:bg-[#111113] border border-neutral-200/80 dark:border-zinc-800/80 ${
                        isLead ? 'lg:col-span-7 aspect-[16/10]' : 'aspect-[16/11]'
                      }`}
                    >
                      <SafeImage
                        src={project.imageUrl}
                        alt={project.title}
                        titleFallback={project.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    </div>

                    <div
                      className={`flex flex-col justify-between ${
                        isLead ? 'lg:col-span-5 space-y-6' : 'flex-1 pt-5 space-y-4'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-neutral-500 dark:text-zinc-400">
                          <span className="tabular-nums">
                            {absoluteNum} / {localizeCategory(project.category)}
                          </span>
                          {project.impactMetric && (
                            <span className="text-neutral-950 dark:text-white font-medium">
                              {project.impactMetric}
                            </span>
                          )}
                        </div>

                        <h2
                          className={`font-display font-bold tracking-[-0.025em] text-neutral-950 dark:text-neutral-50 group-hover:translate-x-1 transition-transform duration-200 ${
                            isLead ? 'text-3xl sm:text-5xl leading-[1.04]' : 'text-2xl leading-tight'
                          }`}
                        >
                          {project.title}
                        </h2>

                        <p
                          className={`text-neutral-600 dark:text-zinc-400 leading-relaxed ${
                            isLead ? 'text-base sm:text-lg' : 'text-sm line-clamp-2'
                          }`}
                        >
                          {isLead ? project.summary : project.subtitle}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-4">
                        <span className="font-mono text-[11px] text-neutral-500 dark:text-zinc-400 truncate">
                          {project.techStack.slice(0, isLead ? 5 : 3).join(' · ')}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-neutral-950 dark:text-white shrink-0">
                          {t.work.caseStudy}
                          <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </div>
                    </div>
                  </article>
                </RevealBlock>
              );
            })}
          </div>
        )}

        {/* Scalable Pagination Bar */}
        {totalPages > 1 && (
          <nav
            aria-label="Projects pagination"
            className="mt-16 pt-8 border-t border-neutral-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4"
          >
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => goToPage(safePage - 1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 text-xs font-mono uppercase tracking-wider text-neutral-900 dark:text-zinc-100 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.work.previousPage}
            </button>

            <div className="flex items-center gap-1.5">
              {pageNumbers.map((item, idx) =>
                item === 'ellipsis' ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 font-mono text-xs text-neutral-400 dark:text-zinc-500"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => goToPage(item)}
                    aria-current={item === safePage ? 'page' : undefined}
                    className={`w-9 h-9 rounded-full font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                      item === safePage
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-semibold'
                        : 'text-neutral-600 dark:text-zinc-400 hover:bg-neutral-100 dark:hover:bg-zinc-900 hover:text-neutral-950 dark:hover:text-white'
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => goToPage(safePage + 1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 text-xs font-mono uppercase tracking-wider text-neutral-900 dark:text-zinc-100 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {t.work.nextPage}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </nav>
        )}
      </section>
    </article>
  );
}
