import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { BlogPostItem } from '../types/portfolio';
import { RevealBlock, SafeImage } from './MotionPrimitives';

interface BlogViewProps {
  posts: BlogPostItem[];
  selectedPost: BlogPostItem | null;
  onSelectPost: (post: BlogPostItem | null) => void;
}

const POSTS_PER_PAGE = 6;

function ArticleBodyRenderer({ content }: { content: string }) {
  const blocks = content.split(/\n\n+/);

  return (
    <div className="space-y-5 text-base sm:text-[1.06rem] text-neutral-700 dark:text-zinc-300 leading-[1.75]">
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('## ')) {
          return (
            <h2
              key={idx}
              className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-neutral-950 dark:text-neutral-50 pt-6"
            >
              {trimmed.slice(3)}
            </h2>
          );
        }

        if (trimmed.startsWith('### ')) {
          return (
            <h3
              key={idx}
              className="font-display text-xl font-semibold text-neutral-950 dark:text-neutral-100 pt-3"
            >
              {trimmed.slice(4)}
            </h3>
          );
        }

        const lines = trimmed.split('\n');
        const isBulletList = lines.every((line) => line.trim().startsWith('- '));
        if (isBulletList) {
          return (
            <ul key={idx} className="space-y-3 pl-1">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="flex items-start gap-4">
                  <span className="font-mono text-xs text-neutral-400 dark:text-zinc-500 pt-1.5 tabular-nums shrink-0">
                    {String(lIdx + 1).padStart(2, '0')}
                  </span>
                  <span>{line.trim().slice(2)}</span>
                </li>
              ))}
            </ul>
          );
        }

        return <p key={idx}>{trimmed}</p>;
      })}
    </div>
  );
}

export function BlogView({ posts, selectedPost, onSelectPost }: BlogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [readProgress, setReadProgress] = useState(0);
  const articleContainerRef = useRef<HTMLDivElement>(null);
  const listTopRef = useRef<HTMLDivElement>(null);

  const prefersReduced = useReducedMotion();
  const { t } = useLanguage();

  const publishedPosts = useMemo(() => posts.filter((p) => p.published), [posts]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(publishedPosts.map((p) => p.category)));
    return ['All', ...unique];
  }, [publishedPosts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedPosts.filter((post) => {
      const matchesCategory = activeCategory === 'All' || post.category === activeCategory;
      const matchesQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.tags.some((tag) => tag.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [publishedPosts, activeCategory, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / POSTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedPosts = useMemo(() => {
    const start = (safePage - 1) * POSTS_PER_PAGE;
    return filteredPosts.slice(start, start + POSTS_PER_PAGE);
  }, [filteredPosts, safePage]);

  const showLead =
    safePage === 1 &&
    activeCategory === 'All' &&
    !searchQuery.trim() &&
    paginatedPosts.length > 0;
  const leadPost = showLead ? paginatedPosts[0] : null;
  const gridPosts = showLead ? paginatedPosts.slice(1) : paginatedPosts;

  const rangeStart =
    filteredPosts.length === 0 ? 0 : (safePage - 1) * POSTS_PER_PAGE + 1;
  const rangeEnd = Math.min(safePage * POSTS_PER_PAGE, filteredPosts.length);

  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    listTopRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedPost) {
        onSelectPost(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPost, onSelectPost]);

  const handleReaderScroll = () => {
    const el = articleContainerRef.current;
    if (!el) return;
    const total = el.scrollHeight - el.clientHeight;
    if (total <= 0) {
      setReadProgress(1);
      return;
    }
    setReadProgress(Math.min(1, Math.max(0, el.scrollTop / total)));
  };

  const openPost = (post: BlogPostItem) => {
    setReadProgress(0);
    onSelectPost(post);
  };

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
          <div className="lg:col-span-9 space-y-5">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-neutral-500 dark:text-zinc-400">
              {t.blog.eyebrow}
            </p>
            <h1
              style={{ textWrap: 'balance' }}
              className="font-display font-extrabold tracking-[-0.04em] leading-[0.96] text-[clamp(2.4rem,5.8vw,5rem)] text-neutral-950 dark:text-neutral-50"
            >
              {t.blog.title}
            </h1>
            <p className="text-base sm:text-xl text-neutral-600 dark:text-zinc-400 leading-[1.6] max-w-2xl">
              {t.blog.description}
            </p>
          </div>

          <div className="lg:col-span-3 lg:text-right border-t lg:border-t-0 pt-6 lg:pt-0 border-neutral-200 dark:border-zinc-800">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
              {t.blog.totalArticlesLabel}
            </p>
            <p className="mt-1.5 font-display text-4xl font-bold tracking-[-0.03em] tabular-nums">
              {String(publishedPosts.length).padStart(2, '0')}
            </p>
          </div>
        </motion.div>
      </header>

      {/* Filter & Minimalist Search Toolbar */}
      <div
        ref={listTopRef}
        className="scroll-mt-24 border-t border-b border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-[#111113]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`relative px-4 py-1.5 text-xs font-mono uppercase tracking-wider rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="blog-filter-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-neutral-950 dark:bg-white rounded-full"
                    />
                  )}
                  <span className="relative z-10">{cat === 'All' ? t.common.all : cat}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <p className="hidden sm:block font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-500 dark:text-zinc-400 tabular-nums">
              {t.blog.showingPrefix} {rangeStart}–{rangeEnd} {t.blog.showingOf}{' '}
              {filteredPosts.length} {t.blog.articlesLabel}
            </p>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-neutral-400 dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.blog.searchPlaceholder}
                aria-label={t.blog.searchAria}
                className="w-full pl-9 pr-8 py-2 rounded-full border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] text-xs text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t.blog.clearFilters}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Articles Feed */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-16">
        {filteredPosts.length === 0 ? (
          <div className="py-20 text-center space-y-5 border-t border-b border-neutral-200 dark:border-zinc-800">
            <p className="text-base text-neutral-600 dark:text-zinc-400">
              {t.blog.emptyState}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 text-xs font-mono uppercase tracking-wider cursor-pointer transition-colors"
            >
              {t.blog.clearFilters}
            </button>
          </div>
        ) : (
          <>
            {/* Featured Lead Essay on Page 1 */}
            {leadPost && (
              <RevealBlock>
                <article
                  role="button"
                  tabIndex={0}
                  onClick={() => openPost(leadPost)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') openPost(leadPost);
                  }}
                  className="group grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pb-14 border-b border-neutral-200 dark:border-zinc-800 cursor-pointer"
                >
                  <div className="lg:col-span-7 aspect-[16/10] rounded-xl overflow-hidden bg-neutral-100 dark:bg-[#111113] border border-neutral-200/80 dark:border-zinc-800/80">
                    <SafeImage
                      src={leadPost.coverImage}
                      alt={leadPost.title}
                      titleFallback={leadPost.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  </div>

                  <div className="lg:col-span-5 space-y-5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
                      <span className="text-neutral-950 dark:text-white font-semibold">
                        {t.blog.featuredArticle}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{leadPost.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadPost.readTime}</span>
                    </div>

                    <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-neutral-950 dark:text-neutral-50 group-hover:translate-x-1 transition-transform duration-200">
                      {leadPost.title}
                    </h2>

                    <p className="text-base text-neutral-600 dark:text-zinc-400 leading-relaxed">
                      {leadPost.excerpt}
                    </p>

                    <div className="pt-4 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-4">
                      <span className="font-mono text-xs text-neutral-500 dark:text-zinc-400">
                        {leadPost.publishedDate}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-neutral-950 dark:text-white">
                        {t.blog.read}
                        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </article>
              </RevealBlock>
            )}

            {/* Clean Editorial Grid */}
            {gridPosts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                {gridPosts.map((post, idx) => (
                  <RevealBlock key={post.id} delay={Math.min(idx * 0.05, 0.25)}>
                    <article
                      role="button"
                      tabIndex={0}
                      onClick={() => openPost(post)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') openPost(post);
                      }}
                      className="group h-full flex flex-col cursor-pointer"
                    >
                      <div className="aspect-[16/10] rounded-xl overflow-hidden bg-neutral-100 dark:bg-[#111113] border border-neutral-200/80 dark:border-zinc-800/80">
                        <SafeImage
                          src={post.coverImage}
                          alt={post.title}
                          titleFallback={post.title}
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                      </div>

                      <div className="flex-1 flex flex-col justify-between pt-5 space-y-4">
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-neutral-500 dark:text-zinc-400">
                            <span className="text-neutral-950 dark:text-white font-medium">
                              {post.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{post.publishedDate}</span>
                            <span aria-hidden="true">·</span>
                            <span>{post.readTime}</span>
                          </div>

                          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] leading-snug text-neutral-950 dark:text-neutral-50 group-hover:translate-x-1 transition-transform duration-200">
                            {post.title}
                          </h2>

                          <p className="text-sm text-neutral-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                            {post.excerpt}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                          <span className="font-mono text-[11px] text-neutral-500 dark:text-zinc-400 truncate">
                            {post.tags.join(' · ')}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-neutral-950 dark:text-white shrink-0">
                            {t.blog.read}
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  </RevealBlock>
                ))}
              </div>
            )}

            {/* Pagination Bar (scales cleanly when posts reach 10+) */}
            {totalPages > 1 && (
              <nav
                aria-label="Articles pagination"
                className="pt-10 border-t border-neutral-200 dark:border-zinc-800 flex items-center justify-between gap-4"
              >
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 text-xs font-mono uppercase tracking-wider text-neutral-900 dark:text-zinc-100 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {t.blog.previousPage}
                </button>

                <span className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400 tabular-nums">
                  {safePage} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-neutral-300 dark:border-zinc-700 text-xs font-mono uppercase tracking-wider text-neutral-900 dark:text-zinc-100 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {t.blog.nextPage}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </nav>
            )}
          </>
        )}
      </section>

      {/* Editorial Monochrome Article Reader Modal */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            data-lenis-prevent
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6"
            onClick={() => onSelectPost(null)}
          >
            <motion.article
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="blog-reader-title"
              className="relative w-full max-w-3xl max-h-[90vh] rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] overflow-hidden flex flex-col"
            >
              {/* Monochrome Reading Progress Bar */}
              <div className="h-[2px] w-full bg-neutral-200 dark:bg-zinc-800 shrink-0">
                <div
                  style={{ transform: `scaleX(${readProgress})` }}
                  className="h-full bg-neutral-950 dark:bg-white origin-left transition-transform duration-75"
                />
              </div>

              <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectPost(null)}
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-neutral-600 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {t.blog.backToArticles}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPost(null)}
                  aria-label={t.blog.closeAria}
                  className="w-9 h-9 rounded-full border border-neutral-200 dark:border-zinc-800 inline-flex items-center justify-center text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                ref={articleContainerRef}
                onScroll={handleReaderScroll}
                className="overflow-y-auto p-6 sm:p-10 space-y-6"
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-neutral-500 dark:text-zinc-400">
                  <span className="text-neutral-950 dark:text-white font-semibold">
                    {selectedPost.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPost.publishedDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPost.readTime}</span>
                </div>

                <h2
                  id="blog-reader-title"
                  style={{ textWrap: 'balance' }}
                  className="font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50 leading-tight"
                >
                  {selectedPost.title}
                </h2>

                {selectedPost.coverImage && (
                  <div className="h-56 sm:h-72 rounded-xl overflow-hidden border border-neutral-200 dark:border-zinc-800">
                    <SafeImage
                      src={selectedPost.coverImage}
                      alt={selectedPost.title}
                      titleFallback={selectedPost.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <p className="text-base sm:text-lg text-neutral-600 dark:text-zinc-300 leading-relaxed font-medium">
                  {selectedPost.excerpt}
                </p>

                <div className="pt-4 border-t border-neutral-200 dark:border-zinc-800">
                  <ArticleBodyRenderer content={selectedPost.content} />
                </div>

                {selectedPost.tags.length > 0 && (
                  <div className="pt-6 border-t border-neutral-200 dark:border-zinc-800 font-mono text-xs uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                    {t.blog.topicsLabel}: {selectedPost.tags.join(' · ')}
                  </div>
                )}
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
