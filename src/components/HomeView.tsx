import React, { useEffect, useRef } from 'react';
import {
  motion,
  MotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import gsap from 'gsap';
import {
  ArrowDown,
  ArrowRight,
  Award,
  Briefcase,
  Code2,
  Cpu,
  FileText,
  Gauge,
  Github,
  Linkedin,
  Zap,
} from 'lucide-react';
import { HERO_WORKSPACE_IMAGE } from '../data/defaultPortfolio';
import { useRealtimeClock } from '../hooks/useRealtimeClock';
import { useLanguage } from '../i18n/LanguageContext';
import {
  BlogPostItem,
  ExperienceItem,
  NavSection,
  ProfileData,
  ProjectItem,
} from '../types/portfolio';
import {
  AnimatedCounter,
  MarqueeRibbon,
  RevealBlock,
  SafeImage,
  useBallCursor,
} from './MotionPrimitives';

interface HomeViewProps {
  profile: ProfileData;
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  posts: BlogPostItem[];
  onNavigate: (section: NavSection) => void;
  onSelectProject: (project: ProjectItem) => void;
  onSelectPost: (post: BlogPostItem) => void;
}

function ScrollWord({
  word,
  index,
  total,
  progress,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = index / total;
  const end = Math.min(1, start + 1.8 / total);
  const opacity = useTransform(progress, [start, end], [0.22, 1]);

  return (
    <motion.span style={{ opacity }} className="inline-block mr-[0.26em]">
      {word}
    </motion.span>
  );
}

function ScrollIlluminatedStatement({ statement }: { statement: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const words = statement.split(' ');
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.78', 'end 0.5'],
  });

  if (prefersReduced) {
    return (
      <div className="min-h-[72vh] sm:min-h-[82vh] flex items-center py-20 sm:py-28">
        <p className="font-display text-[clamp(1.85rem,3.6vw,3.15rem)] font-medium tracking-[-0.025em] leading-[1.2] text-white">
          {statement}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="min-h-[72vh] sm:min-h-[82vh] flex items-center py-20 sm:py-28"
    >
      <p className="font-display text-[clamp(1.85rem,3.6vw,3.15rem)] font-medium tracking-[-0.025em] leading-[1.2] text-white">
        {words.map((word, idx) => (
          <ScrollWord
            key={`${word}-${idx}`}
            word={word}
            index={idx}
            total={words.length}
            progress={scrollYProgress}
          />
        ))}
      </p>
    </div>
  );
}

interface ExpertiseTrack {
  index: string;
  title: string;
  description: string;
  items: string[];
}

function ExpertiseOverlayCard({
  track,
  index,
  total,
  scrollYProgress,
}: {
  track: ExpertiseTrack;
  index: number;
  total: number;
  scrollYProgress: MotionValue<number>;
}) {
  const prefersReduced = useReducedMotion();
  const startRange = index / total;
  const targetScale = 1 - (total - 1 - index) * 0.04;
  const scale = useTransform(
    scrollYProgress,
    [startRange, 1],
    prefersReduced ? [1, 1] : [1, targetScale]
  );
  const overlayDim = useTransform(
    scrollYProgress,
    [startRange, Math.min(1, startRange + 0.35)],
    prefersReduced ? [1, 1] : [1, index === total - 1 ? 1 : 0.86]
  );

  return (
    <div
      style={{
        top: `calc(5.25rem + ${index * 1.25}rem)`,
        zIndex: 10 + index,
      }}
      className="sticky pb-8 sm:pb-12"
    >
      <motion.article
        style={{ scale, opacity: overlayDim, transformOrigin: 'top center' }}
        className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-[0_-12px_40px_-16px_rgba(0,0,0,0.12)] dark:shadow-[0_-16px_45px_-16px_rgba(0,0,0,0.75)] p-7 sm:p-10 lg:p-12 transition-colors"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="font-mono text-xs text-neutral-400 dark:text-zinc-500">
              {track.index} —
            </p>
            <h3 className="font-display text-2xl sm:text-[2rem] font-semibold tracking-[-0.02em] text-neutral-950 dark:text-neutral-50">
              {track.title}
            </h3>
            <p className="text-sm sm:text-base text-neutral-600 dark:text-zinc-400 leading-relaxed max-w-md">
              {track.description}
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
            {track.items.map((label) => (
              <div
                key={label}
                className="py-4 flex items-center justify-between text-xs sm:text-sm font-mono tracking-[0.12em] uppercase text-neutral-800 dark:text-zinc-200"
              >
                <span>{label}</span>
                <Code2 className="w-3.5 h-3.5 text-neutral-400 dark:text-zinc-500 shrink-0" />
              </div>
            ))}
          </div>
        </div>
      </motion.article>
    </div>
  );
}

function ExpertiseParallaxStack({
  eyebrow,
  tracks,
}: {
  eyebrow: string;
  tracks: ExpertiseTrack[];
}) {
  const stackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: stackRef,
    offset: ['start start', 'end end'],
  });

  return (
    <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 py-20 sm:py-28 border-t border-neutral-200/80 dark:border-zinc-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-16 text-center">
        <RevealBlock>
          <p className="font-mono text-sm sm:text-base tracking-[0.35em] uppercase text-neutral-600 dark:text-zinc-400">
            {eyebrow}
          </p>
        </RevealBlock>
      </div>

      {/* Sticky Stacking Parallax Track */}
      <div ref={stackRef} className="max-w-7xl mx-auto px-4 sm:px-8 relative pb-6">
        {tracks.map((track, idx) => (
          <ExpertiseOverlayCard
            key={track.index}
            track={track}
            index={idx}
            total={tracks.length}
            scrollYProgress={scrollYProgress}
          />
        ))}
      </div>
    </section>
  );
}

interface HighlightCardData {
  id: string;
  body: string;
  name: string;
  role: string;
  initials: string;
  onClick: () => void;
}

function ThoughtsQuoteCarousel({ items }: { items: HighlightCardData[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced || !trackRef.current || items.length === 0) return;

    const ctx = gsap.context(() => {
      tweenRef.current = gsap.to(trackRef.current, {
        xPercent: -50,
        duration: 42,
        ease: 'none',
        repeat: -1,
      });
    }, trackRef);

    return () => ctx.revert();
  }, [prefersReduced, items.length]);

  const combined = [...items, ...items];

  return (
    <div
      className="relative max-w-[1440px] mx-auto overflow-hidden"
      onMouseEnter={() => tweenRef.current?.timeScale(0.15)}
      onMouseLeave={() => tweenRef.current?.timeScale(1)}
    >
      {/* Left & Right Rebirth-style Soft Edge Fades */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-36 z-20 bg-gradient-to-r from-white via-white/80 to-transparent dark:from-[#09090B] dark:via-[#09090B]/80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-36 z-20 bg-gradient-to-l from-white via-white/80 to-transparent dark:from-[#09090B] dark:via-[#09090B]/80"
      />

      <div ref={trackRef} className="flex w-max items-stretch gap-6 sm:gap-8 px-6 will-change-transform">
        {combined.map((item, idx) => (
          <article
            key={`${item.id}-${idx}`}
            role="button"
            tabIndex={0}
            onClick={item.onClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') item.onClick();
            }}
            className="group relative w-[310px] sm:w-[375px] shrink-0 min-h-[395px] rounded-xl bg-neutral-50/90 dark:bg-[#111113] border border-neutral-100 dark:border-zinc-800/80 p-8 sm:p-9 flex flex-col justify-between overflow-hidden cursor-pointer hover:border-neutral-300 dark:hover:border-zinc-700 transition-colors"
          >
            {/* Large Subtle Opening Quote Motif matching screenshot */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none font-display font-bold text-[10rem] leading-none text-neutral-200/75 dark:text-zinc-800/70 absolute -top-2 left-5"
            >
              “
            </span>

            <p className="relative z-10 text-lg sm:text-[1.22rem] leading-[1.45] font-normal text-neutral-800 dark:text-zinc-200 pt-2">
              {item.body}
            </p>

            <div className="relative z-10 pt-8 mt-6">
              <div className="w-10 h-10 rounded-full border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center font-mono text-xs font-semibold text-neutral-900 dark:text-neutral-100 mb-4 shadow-xs">
                {item.initials}
              </div>

              <p className="font-mono text-xs tracking-[0.15em] uppercase text-neutral-950 dark:text-neutral-100">
                {item.name}
              </p>

              <div className="border-t border-neutral-200/90 dark:border-zinc-800 my-2.5" />

              <p className="font-mono text-[11px] tracking-[0.12em] uppercase text-neutral-500 dark:text-zinc-400">
                {item.role}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function HomeView({
  profile,
  projects,
  experiences,
  posts,
  onNavigate,
  onSelectProject,
  onSelectPost,
}: HomeViewProps) {
  const bioRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();
  const { setMode } = useBallCursor();
  const { yearLabel } = useRealtimeClock();
  const { t, localizeCategory } = useLanguage();

  useEffect(() => {
    return () => setMode('default');
  }, [setMode]);

  const publishedProjects = projects.filter((p) => p.published);
  const featuredProject = publishedProjects[0];
  const primaryExperience = experiences.filter((e) => e.published)[0];
  const latestPosts = posts.filter((p) => p.published).slice(0, 4);

  const stackMarquee =
    profile.stackMarquee && profile.stackMarquee.length > 0
      ? profile.stackMarquee
      : [
          'React.js',
          'Next.js',
          'TypeScript',
          'Angular',
          'Tailwind CSS',
          'GSAP',
          'Framer Motion',
          'Node.js',
          'PHP',
          'MySQL',
          'MongoDB',
          'Figma',
          'Vercel',
        ];

  const heroImage = profile.heroImageUrl || HERO_WORKSPACE_IMAGE;
  const bioImage = profile.bioImageUrl || HERO_WORKSPACE_IMAGE;
  const heroFirstWord = profile.heroFirstWord || 'JAYAPRAKASH';
  const heroSecondWord = profile.heroSecondWord || 'ENGINEER';
  const heroTaglineText = profile.heroTagline || t.home.heroTagline;
  const heroDescText = profile.heroDesc || t.home.heroDesc;
  const statementBody = profile.statementText || t.home.statementText;
  const manifestoBody = profile.manifestoText || t.home.manifestoText;

  const quoteCards: HighlightCardData[] = [
    ...latestPosts.map((post) => ({
      id: post.id,
      body: post.excerpt,
      name: post.title,
      role: `${post.category} · ${post.readTime}`,
      initials: post.category.slice(0, 2).toUpperCase(),
      onClick: () => onSelectPost(post),
    })),
    ...(primaryExperience
      ? [
          {
            id: `exp-${primaryExperience.id}`,
            body: t.home.expCardBody,
            name: primaryExperience.company,
            role: `${primaryExperience.role} · ${primaryExperience.period}`,
            initials: 'GK',
            onClick: () => onNavigate('experience'),
          },
        ]
      : []),
    {
      id: 'edu-ngp',
      body: t.home.eduCardBody,
      name: profile.educationInstitution,
      role: `${profile.educationDegree} · ${t.home.cgpaLabel} ${profile.educationCgpa}`,
      initials: 'IT',
      onClick: () => onNavigate('experience'),
    },
  ];

  const scrollToBio = () => {
    bioRef.current?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <div>
      {/* SECTION 0: MONUMENTAL REBIRTH FULL-BLEED SPLIT HERO */}
      <section className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#0A1413] text-white px-4 sm:px-8 pt-24 sm:pt-28 pb-10 sm:pb-12">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
          <SafeImage
            src={heroImage}
            alt={`${profile.name} software engineering environment`}
            titleFallback={profile.name}
            className="w-full h-full object-cover opacity-50 scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#071110]/90 via-[#0B1716]/65 to-[#060909]/92" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full pt-2">
          <motion.h1
            initial={prefersReduced ? { opacity: 1 } : { y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="font-display font-extrabold uppercase tracking-[-0.045em] leading-[0.84] text-[clamp(3.3rem,10.5vw,9.2rem)] text-white select-none"
          >
            {heroFirstWord}
          </motion.h1>
          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.16, duration: 0.5 }}
            className="mt-4 font-mono text-sm sm:text-base tracking-widest text-zinc-200 tabular-nums"
          >
            {yearLabel}
          </motion.p>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full my-8 flex items-center justify-between">
          <div className="flex flex-col items-start gap-6">
            <span aria-hidden="true" className="w-[1px] h-20 bg-white/55 ml-2" />
            <span
              style={{ writingMode: 'vertical-rl' }}
              className="rotate-180 font-mono text-[11px] tracking-[0.22em] text-zinc-300 uppercase"
            >
              ./ {t.home.heroSublabel}
            </span>
          </div>

          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24, duration: 0.6 }}
            className="hidden sm:flex flex-col items-end text-right space-y-2 max-w-sm"
          >
            <span className="font-mono text-xs tracking-wider text-sky-300 uppercase">
              {profile.availability}
            </span>
            <p className="text-sm text-zinc-300 leading-relaxed">
              {heroDescText}
            </p>
          </motion.div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-2">
          <div className="space-y-4">
            <p className="font-mono text-xs sm:text-sm tracking-[0.14em] uppercase text-zinc-200 leading-relaxed max-w-xs">
              {heroTaglineText}
            </p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={scrollToBio}
                aria-label={t.home.scrollBioAria}
                className="w-10 h-10 rounded-full border border-white/30 hover:border-white hover:bg-white hover:text-neutral-950 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              {profile.resumeUrl && (
                <a
                  href={profile.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-zinc-200 hover:text-white underline underline-offset-4"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {t.home.resumePdf}
                </a>
              )}
            </div>
          </div>

          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="font-display font-extrabold uppercase tracking-[-0.045em] leading-[0.84] text-[clamp(3.3rem,10.5vw,9.2rem)] text-white lg:text-right select-none"
          >
            {heroSecondWord}
          </motion.p>
        </div>
      </section>

      {/* SECTION 1: SCROLL-ILLUMINATED STATEMENT + BIO SPLIT */}
      <section ref={bioRef} className="bg-black text-white px-4 sm:px-8 pt-16 sm:pt-20 pb-28 sm:pb-36">
        <div className="max-w-5xl mx-auto space-y-12 sm:space-y-16">
          <ScrollIlluminatedStatement statement={statementBody} />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-start pt-12 border-t border-zinc-800/80">
            <RevealBlock direction="left" className="md:col-span-5">
              <div className="aspect-[4/5] rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800">
                <SafeImage
                  src={bioImage}
                  alt={`${profile.name} engineering studio`}
                  titleFallback={profile.name}
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-500"
                />
              </div>
            </RevealBlock>

            <RevealBlock direction="right" delay={0.08} className="md:col-span-7 space-y-6">
              <p className="text-lg sm:text-xl text-zinc-400 leading-[1.55]">
                {t.home.bioPart1}
                <span className="text-white font-medium">{t.home.bioHighlight1}</span>
                {t.home.bioPart2}
                <span className="text-white font-medium">{t.home.bioHighlight2}</span>
                {t.home.bioPart3}
                <span className="text-white font-medium">{t.home.bioHighlight3}</span>.
              </p>

              {primaryExperience && (
                <div className="pt-4 border-t border-zinc-800 space-y-2">
                  <p className="font-mono text-xs uppercase tracking-wider text-sky-400">
                    {primaryExperience.period}
                  </p>
                  <p className="font-display text-lg sm:text-xl font-semibold text-white">
                    {primaryExperience.role} — {primaryExperience.company}
                  </p>
                  <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                    {primaryExperience.summary}
                  </p>
                </div>
              )}

              <div className="pt-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('experience')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-neutral-950 hover:bg-zinc-200 text-xs font-mono uppercase tracking-wider font-medium transition-colors cursor-pointer"
                >
                  {t.home.fullExperienceBtn}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {profile.githubUrl && (
                  <a
                    href={profile.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-300 hover:text-white transition-colors"
                  >
                    <Github className="w-4 h-4" />
                    GitHub
                  </a>
                )}
                {profile.linkedinUrl && (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-300 hover:text-white transition-colors"
                  >
                    <Linkedin className="w-4 h-4" />
                    LinkedIn
                  </a>
                )}
              </div>
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* SECTION 2: FEATURED PROJECT WITH MORPHING BALL -> VIEW PROJECT CURSOR */}
      {featuredProject && (
        <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 pt-20 sm:pt-28">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-10 text-center">
            <RevealBlock>
              <p className="font-mono text-sm sm:text-base tracking-[0.35em] uppercase text-neutral-600 dark:text-zinc-400">
                {t.home.featuredProjectEyebrow}
              </p>
            </RevealBlock>
          </div>

          <RevealBlock direction="scale">
            <div
              onClick={() => {
                setMode('default');
                onSelectProject(featuredProject);
              }}
              onMouseEnter={() => setMode('project')}
              onMouseLeave={() => setMode('default')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setMode('default');
                  onSelectProject(featuredProject);
                }
              }}
              className="group relative h-[62vh] min-h-[420px] max-h-[640px] w-full overflow-hidden bg-neutral-900 cursor-pointer flex items-center justify-center text-center"
            >
              <SafeImage
                src={featuredProject.imageUrl}
                alt={featuredProject.title}
                titleFallback={featuredProject.title}
                className="absolute inset-0 w-full h-full object-cover blur-[2px] scale-105 opacity-70 transition-all duration-700 group-hover:blur-0 group-hover:scale-100 group-hover:opacity-60"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/55"
              />

              <div className="relative z-10 px-6 flex flex-col items-center">
                <div className="md:hidden w-24 h-24 rounded-full bg-white text-neutral-950 font-mono text-[11px] leading-tight uppercase tracking-wider flex flex-col items-center justify-center shadow-2xl mb-6">
                  <span>{t.home.viewLabel}</span>
                  <span>{t.home.projectLabel}</span>
                </div>

                <p className="font-mono text-xs uppercase tracking-[0.26em] text-zinc-200 mb-2">
                  {localizeCategory(featuredProject.category)} · {featuredProject.impactMetric}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight text-white">
                  {featuredProject.title}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-zinc-200 max-w-xl">
                  {featuredProject.subtitle}
                </p>
              </div>
            </div>
          </RevealBlock>
        </section>
      )}

      {/* SECTION 3: BOLD COLLABORATION MANIFESTO + STACK MARQUEE */}
      <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 min-h-[70vh] sm:min-h-[80vh] flex flex-col justify-between pt-28 sm:pt-36 pb-20 sm:pb-24">
        <div className="flex-1 flex items-center justify-center max-w-4xl mx-auto px-4 sm:px-8 text-center py-12 sm:py-16">
          <RevealBlock>
            <h2
              style={{ textWrap: 'balance' }}
              className="font-display text-[clamp(2rem,4vw,3.5rem)] font-semibold tracking-[-0.025em] leading-[1.15] text-neutral-950 dark:text-neutral-50"
            >
              {manifestoBody}
            </h2>
          </RevealBlock>
        </div>

        <MarqueeRibbon items={stackMarquee} />
      </section>

      {/* SECTION 4: SELECTED PROJECTS WITH SMOOTH BALL -> VIEW PROJECT MORPH */}
      <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-14 text-center">
          <RevealBlock>
            <p className="font-mono text-sm sm:text-base tracking-[0.35em] uppercase text-neutral-600 dark:text-zinc-400">
              {t.home.selectedProjectsEyebrow}
            </p>
          </RevealBlock>
        </div>

        <div
          onMouseLeave={() => setMode('default')}
          className="max-w-7xl mx-auto px-4 sm:px-8 border-t border-neutral-200 dark:border-zinc-800"
        >
          {publishedProjects.map((project, idx) => (
            <RevealBlock key={project.id} delay={idx * 0.05}>
              <div
                role="button"
                tabIndex={0}
                onMouseEnter={() => setMode('project')}
                onMouseLeave={() => setMode('default')}
                onClick={() => {
                  setMode('default');
                  onSelectProject(project);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setMode('default');
                    onSelectProject(project);
                  }
                }}
                className="group py-8 sm:py-10 border-b border-neutral-200 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-6 items-center cursor-pointer"
              >
                <div className="md:col-span-6 space-y-2">
                  <h3 className="font-display text-2xl sm:text-[2.25rem] font-medium tracking-[-0.02em] text-neutral-950 dark:text-neutral-50 group-hover:translate-x-2 transition-transform duration-300">
                    {project.title}
                  </h3>
                  <p className="font-mono text-xs text-neutral-500 dark:text-zinc-400">
                    {localizeCategory(project.category)}
                    {project.impactMetric ? ` · ${project.impactMetric}` : ''} ·{' '}
                    {project.techStack.slice(0, 4).join(' · ')}
                  </p>
                </div>

                <div className="md:col-span-2 flex md:justify-center">
                  <span className="md:hidden inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                    {t.home.viewProject}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                <div className="md:col-span-4 flex md:justify-end">
                  <div className="w-full md:w-72 h-36 sm:h-40 rounded-lg overflow-hidden bg-neutral-100 dark:bg-zinc-900 border border-neutral-200/70 dark:border-zinc-800">
                    <SafeImage
                      src={project.imageUrl}
                      alt={project.title}
                      titleFallback={project.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                    />
                  </div>
                </div>
              </div>
            </RevealBlock>
          ))}
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate('work')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-neutral-300 dark:border-zinc-700 hover:bg-neutral-950 hover:text-white dark:hover:bg-white dark:hover:text-neutral-950 text-xs font-mono uppercase tracking-wider transition-colors cursor-pointer"
          >
            {t.home.viewAllWork}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* SECTION 5: ENGINEERING EXPERTISE STICKY PARALLAX OVERLAY CARD STACK */}
      <ExpertiseParallaxStack
        eyebrow={t.home.expertiseEyebrow}
        tracks={t.home.expertiseTracks}
      />

      {/* SECTION 6: METRIC HIGHLIGHTS GIANT NUMBERS + RESUME BREAKDOWN */}
      <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 py-20 sm:py-28 border-t border-neutral-200/80 dark:border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-16 text-center">
          <RevealBlock>
            <p className="font-mono text-sm sm:text-base tracking-[0.35em] uppercase text-neutral-600 dark:text-zinc-400">
              {t.home.metricsEyebrow}
            </p>
          </RevealBlock>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-16">
          <RevealBlock>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start pb-12 border-b border-neutral-200 dark:border-zinc-800">
              <div className="md:col-span-5 space-y-4">
                <div className="flex items-center gap-3 text-neutral-500 dark:text-zinc-400">
                  <Zap className="w-6 h-6 shrink-0" />
                  <span className="font-mono text-xs uppercase tracking-wider">
                    {t.home.metric1Label}
                  </span>
                </div>
                <p className="font-display text-[4.25rem] sm:text-[5.5rem] font-bold tracking-[-0.04em] leading-none text-neutral-800 dark:text-neutral-100">
                  ~<AnimatedCounter target={40} suffix="%" />
                </p>
              </div>
              <div className="md:col-span-7 space-y-2.5 text-xl sm:text-[1.6rem] font-display font-medium leading-[1.35]">
                {t.home.metric1Items.map((label, idx) => (
                  <p key={label} className="flex items-baseline gap-4">
                    <span className="font-mono text-lg text-neutral-950 dark:text-white w-12">
                      0{idx + 1}
                    </span>
                    <span className="text-neutral-400 dark:text-zinc-400">{label}</span>
                  </p>
                ))}
              </div>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.06}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start pb-12 border-b border-neutral-200 dark:border-zinc-800">
              <div className="md:col-span-5 space-y-4">
                <div className="flex items-center gap-3 text-neutral-500 dark:text-zinc-400">
                  <Cpu className="w-6 h-6 shrink-0" />
                  <span className="font-mono text-xs uppercase tracking-wider">
                    {t.home.metric2Label}
                  </span>
                </div>
                <p className="font-display text-[4.25rem] sm:text-[5.5rem] font-bold tracking-[-0.04em] leading-none text-neutral-800 dark:text-neutral-100">
                  ~<AnimatedCounter target={60} suffix="%" />
                </p>
              </div>
              <div className="md:col-span-7 space-y-2.5 text-xl sm:text-[1.6rem] font-display font-medium leading-[1.35]">
                {t.home.metric2Items.map((label, idx) => (
                  <p key={label} className="flex items-baseline gap-4">
                    <span className="font-mono text-lg text-neutral-950 dark:text-white w-12">
                      0{idx + 1}
                    </span>
                    <span className="text-neutral-400 dark:text-zinc-400">{label}</span>
                  </p>
                ))}
              </div>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.12}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-5 space-y-4">
                <div className="flex items-center gap-3 text-neutral-500 dark:text-zinc-400">
                  <Award className="w-6 h-6 shrink-0" />
                  <span className="font-mono text-xs uppercase tracking-wider">
                    {t.home.metric3Label}
                  </span>
                </div>
                <p className="font-display text-[4.25rem] sm:text-[5.5rem] font-bold tracking-[-0.04em] leading-none text-neutral-800 dark:text-neutral-100">
                  <AnimatedCounter target={7.78} decimals={2} />
                </p>
              </div>
              <div className="md:col-span-7 space-y-2.5 text-xl sm:text-[1.6rem] font-display font-medium leading-[1.35]">
                <p className="flex items-baseline gap-4">
                  <span className="font-mono text-lg text-neutral-950 dark:text-white w-12">1+</span>
                  <span className="text-neutral-400 dark:text-zinc-400">
                    {t.home.metric3Items[0]}
                  </span>
                </p>
                <p className="flex items-baseline gap-4">
                  <span className="font-mono text-lg text-neutral-950 dark:text-white w-12">3</span>
                  <span className="text-neutral-400 dark:text-zinc-400">
                    {t.home.metric3Items[1]}
                  </span>
                </p>
                <p className="flex items-baseline gap-4">
                  <span className="font-mono text-lg text-neutral-950 dark:text-white w-12">
                    {profile.languages.length}
                  </span>
                  <span className="text-neutral-400 dark:text-zinc-400">
                    {t.home.metric3Items[2]}
                  </span>
                </p>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* SECTION 7: EDGE-FADED QUOTE-CARD THOUGHTS & HIGHLIGHTS */}
      <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 py-20 sm:py-28 border-t border-neutral-200/80 dark:border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-14 text-center">
          <RevealBlock>
            <p className="font-mono text-sm sm:text-base tracking-[0.35em] uppercase text-neutral-600 dark:text-zinc-400">
              {t.home.thoughtsEyebrow}
            </p>
          </RevealBlock>
        </div>

        <ThoughtsQuoteCarousel items={quoteCards} />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-neutral-200/80 dark:border-zinc-800/80 text-xs font-mono text-neutral-600 dark:text-zinc-400">
          <span className="inline-flex items-center gap-2">
            <Briefcase className="w-3.5 h-3.5" />
            {profile.educationInstitution} ({profile.educationPeriod}) · {t.home.cgpaLabel}{' '}
            {profile.educationCgpa}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('blog')}
            className="inline-flex items-center gap-1.5 text-neutral-950 dark:text-white hover:underline cursor-pointer"
          >
            <Gauge className="w-3.5 h-3.5" />
            {t.home.allThoughts}
          </button>
        </div>
      </section>
    </div>
  );
}
