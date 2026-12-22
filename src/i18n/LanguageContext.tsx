import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  BlogPostItem,
  ExperienceItem,
  ProfileData,
  ProjectCategory,
  ProjectItem,
} from '../types/portfolio';
import {
  ensureGermanA2Language,
  GERMAN_EXPERIENCES_BY_ID,
  GERMAN_POSTS_BY_ID,
  GERMAN_PROFILE_DEFAULTS,
  GERMAN_PROJECTS_BY_ID,
  Language,
  localizeLanguageEntry,
  SiteTranslations,
  TRANSLATIONS,
} from './translations';

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: SiteTranslations;
  localizeProfile: (profile: ProfileData) => ProfileData;
  localizeProjects: (projects: ProjectItem[]) => ProjectItem[];
  localizeExperiences: (experiences: ExperienceItem[]) => ExperienceItem[];
  localizePosts: (posts: BlogPostItem[]) => BlogPostItem[];
  localizeCategory: (cat: 'All' | ProjectCategory) => string;
}

const STORAGE_KEY = 'jp-lang';

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => undefined,
  t: TRANSLATIONS.en,
  localizeProfile: (p) => p,
  localizeProjects: (p) => p,
  localizeExperiences: (e) => e,
  localizePosts: (p) => p,
  localizeCategory: (c) => c,
});

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'de' || saved === 'en') return saved;
  } catch {
    // Storage unavailable
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage unavailable
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const t = TRANSLATIONS[lang];

  const localizeProfile = useCallback(
    (profile: ProfileData): ProfileData => {
      const normalizedLanguages = ensureGermanA2Language(profile.languages);
      if (lang === 'en') {
        return {
          ...profile,
          languages: normalizedLanguages,
        };
      }
      return {
        ...profile,
        role: GERMAN_PROFILE_DEFAULTS.role || profile.role,
        location: GERMAN_PROFILE_DEFAULTS.location || profile.location,
        summary: GERMAN_PROFILE_DEFAULTS.summary || profile.summary,
        availability: GERMAN_PROFILE_DEFAULTS.availability || profile.availability,
        educationDegree: GERMAN_PROFILE_DEFAULTS.educationDegree || profile.educationDegree,
        languages: normalizedLanguages.map((entry) => localizeLanguageEntry(entry, 'de')),
      };
    },
    [lang]
  );

  const localizeProjects = useCallback(
    (projects: ProjectItem[]): ProjectItem[] => {
      if (lang === 'en') return projects;
      return projects.map((project) => {
        const de = GERMAN_PROJECTS_BY_ID[project.id];
        if (!de) return project;
        return {
          ...project,
          title: de.title ?? project.title,
          subtitle: de.subtitle ?? project.subtitle,
          summary: de.summary ?? project.summary,
          highlights: de.highlights ?? project.highlights,
          impactMetric: de.impactMetric ?? project.impactMetric,
        };
      });
    },
    [lang]
  );

  const localizeExperiences = useCallback(
    (experiences: ExperienceItem[]): ExperienceItem[] => {
      if (lang === 'en') return experiences;
      return experiences.map((exp) => {
        const de = GERMAN_EXPERIENCES_BY_ID[exp.id];
        if (!de) return exp;
        return {
          ...exp,
          role: de.role ?? exp.role,
          period: de.period ?? exp.period,
          summary: de.summary ?? exp.summary,
          highlights: de.highlights ?? exp.highlights,
        };
      });
    },
    [lang]
  );

  const localizePosts = useCallback(
    (posts: BlogPostItem[]): BlogPostItem[] => {
      if (lang === 'en') return posts;
      return posts.map((post) => {
        const de = GERMAN_POSTS_BY_ID[post.id];
        if (!de) return post;
        return {
          ...post,
          title: de.title ?? post.title,
          excerpt: de.excerpt ?? post.excerpt,
          category: de.category ?? post.category,
          readTime: de.readTime ?? post.readTime,
          publishedDate: de.publishedDate ?? post.publishedDate,
          content: de.content ?? post.content,
        };
      });
    },
    [lang]
  );

  const localizeCategory = useCallback(
    (cat: 'All' | ProjectCategory) => t.categories[cat] ?? cat,
    [t]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t,
      localizeProfile,
      localizeProjects,
      localizeExperiences,
      localizePosts,
      localizeCategory,
    }),
    [
      lang,
      setLang,
      t,
      localizeProfile,
      localizeProjects,
      localizeExperiences,
      localizePosts,
      localizeCategory,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
