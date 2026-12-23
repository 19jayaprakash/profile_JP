/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AnimatePresence } from 'framer-motion';
import { AdminView } from './components/AdminView';
import { BlogView } from './components/BlogView';
import { ContactView } from './components/ContactView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExperienceView } from './components/ExperienceView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import {
  CursorProvider,
  GlobalBallCursor,
  PageTransition,
  SmoothScrollController,
  TopScrollProgressBar,
} from './components/MotionPrimitives';
import { ProjectDetailView } from './components/ProjectDetailView';
import { TechBackground3D } from './components/TechBackground3D';
import { WorkView } from './components/WorkView';
import {
  DEFAULT_BLOG_POSTS,
  DEFAULT_EXPERIENCES,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
} from './data/defaultPortfolio';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { auth, testFirestoreConnection } from './lib/firebase';
import { fetchPortfolioSnapshot, isAuthorizedAdminEmail } from './lib/portfolioService';
import {
  BlogPostItem,
  ExperienceItem,
  NavSection,
  ProfileData,
  ProjectItem,
} from './types/portfolio';

const VALID_SECTIONS: NavSection[] = [
  'home',
  'work',
  'experience',
  'blog',
  'contact',
  'admin',
];

function parseCurrentRoute(pathname: string, hash: string): {
  section: NavSection;
  projectId: string | null;
} {
  // Support direct /admin URL cleanly
  const cleanPath = pathname.replace(/\/+$/, '');
  if (cleanPath === '/admin') {
    return { section: 'admin', projectId: null };
  }

  const cleanedHash = hash.replace(/^#\/?/, '').trim();
  if (!cleanedHash) return { section: 'home', projectId: null };

  if (cleanedHash.startsWith('work/')) {
    const projectId = decodeURIComponent(cleanedHash.slice('work/'.length));
    if (projectId) return { section: 'project', projectId };
  }
  if ((VALID_SECTIONS as string[]).includes(cleanedHash)) {
    return { section: cleanedHash as NavSection, projectId: null };
  }
  return { section: 'home', projectId: null };
}

function PortfolioShell() {
  const {
    localizeProfile,
    localizeProjects,
    localizeExperiences,
    localizePosts,
  } = useLanguage();

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [rawProfile, setRawProfile] = useState<ProfileData>(DEFAULT_PROFILE);
  const [rawProjects, setRawProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [rawExperiences, setRawExperiences] =
    useState<ExperienceItem[]>(DEFAULT_EXPERIENCES);
  const [rawPosts, setRawPosts] = useState<BlogPostItem[]>(DEFAULT_BLOG_POSTS);
  const [hasCloudData, setHasCloudData] = useState(false);
  const [portfolioLoaded, setPortfolioLoaded] = useState(false);

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  // Localized views for public portfolio (Admin always edits raw source data)
  const profile = useMemo(() => localizeProfile(rawProfile), [localizeProfile, rawProfile]);
  const projects = useMemo(
    () => localizeProjects(rawProjects),
    [localizeProjects, rawProjects]
  );
  const experiences = useMemo(
    () => localizeExperiences(rawExperiences),
    [localizeExperiences, rawExperiences]
  );
  const posts = useMemo(() => localizePosts(rawPosts), [localizePosts, rawPosts]);

  const selectedProject = selectedProjectId
    ? projects.find((p) => p.id === selectedProjectId) ?? null
    : null;
  const selectedPost = selectedPostId
    ? posts.find((p) => p.id === selectedPostId) ?? null
    : null;

  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadPortfolio = useCallback(async () => {
    const includeDrafts = Boolean(
      user && user.emailVerified && isAuthorizedAdminEmail(user.email)
    );
    const snapshot = await fetchPortfolioSnapshot(includeDrafts);
    setRawProfile(snapshot.profile);
    setRawProjects(snapshot.projects);
    setRawExperiences(snapshot.experiences);
    setRawPosts(snapshot.posts);
    setHasCloudData(snapshot.hasCloudData);
    setPortfolioLoaded(true);
  }, [user]);

  useEffect(() => {
    if (!authReady) return;
    loadPortfolio().catch(() => {
      setPortfolioLoaded(true);
    });
  }, [authReady, loadPortfolio]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('jp-theme', next);
    } catch {
      // Storage unavailable
    }
  };

  const syncFromLocation = useCallback(() => {
    const parsed = parseCurrentRoute(window.location.pathname, window.location.hash);
    if (parsed.section === 'project' && parsed.projectId) {
      setSelectedProjectId(parsed.projectId);
      setActiveSection('project');
    } else {
      setSelectedProjectId(null);
      setActiveSection(parsed.section);
    }
  }, []);

  useEffect(() => {
    syncFromLocation();
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, [syncFromLocation]);

  const navigateTo = useCallback((section: NavSection) => {
    const nextSection = section === 'project' ? 'work' : section;
    setActiveSection(nextSection);
    setSelectedProjectId(null);
    setSelectedPostId(null);

    if (nextSection === 'admin') {
      if (window.location.pathname !== '/admin' || window.location.hash) {
        window.history.pushState(null, '', '/admin');
      }
      return;
    }

    const nextHash = nextSection === 'home' ? '#/' : `#/${nextSection}`;
    const targetUrl = `/${nextHash}`;
    if (window.location.pathname !== '/' || window.location.hash !== nextHash) {
      window.history.pushState(null, '', targetUrl);
    }
  }, []);

  const openProject = useCallback((project: ProjectItem) => {
    setSelectedProjectId(project.id);
    setActiveSection('project');
    const nextUrl = `/#/work/${encodeURIComponent(project.id)}`;
    if (window.location.pathname !== '/' || window.location.hash !== `#/work/${encodeURIComponent(project.id)}`) {
      window.history.pushState(null, '', nextUrl);
    }
  }, []);

  // If a hash references a project id that no longer exists after cloud sync, return to Work
  useEffect(() => {
    if (
      portfolioLoaded &&
      activeSection === 'project' &&
      selectedProjectId &&
      projects.length > 0
    ) {
      const exists = projects.some((p) => p.id === selectedProjectId);
      if (!exists) {
        navigateTo('work');
      }
    }
  }, [portfolioLoaded, activeSection, selectedProjectId, projects, navigateTo]);

  const routeKey =
    activeSection === 'project' && selectedProject
      ? `project-${selectedProject.id}`
      : activeSection;

  const isAdminRoute = activeSection === 'admin';

  return (
    <div className="relative min-h-screen flex flex-col bg-white text-neutral-950 dark:bg-[#09090B] dark:text-neutral-50">
      <GlobalBallCursor />
      <SmoothScrollController routeKey={routeKey} />
      <TechBackground3D theme={theme} />
      <TopScrollProgressBar />

      <Header
        activeSection={activeSection}
        onNavigate={navigateTo}
        theme={theme}
        onToggleTheme={toggleTheme}
        brandName={profile.name}
      />

      <main className={`relative z-10 flex-1 ${activeSection === 'home' ? '' : 'pt-20 sm:pt-24'}`}>
        <AnimatePresence mode="wait">
          {activeSection === 'home' && (
            <PageTransition routeKey="home">
              <HomeView
                profile={profile}
                projects={projects}
                experiences={experiences}
                posts={posts}
                onNavigate={navigateTo}
                onSelectProject={openProject}
                onSelectPost={(post) => {
                  setSelectedPostId(post.id);
                  navigateTo('blog');
                }}
              />
            </PageTransition>
          )}

          {activeSection === 'work' && (
            <PageTransition routeKey="work">
              <WorkView projects={projects} onSelectProject={openProject} />
            </PageTransition>
          )}

          {activeSection === 'project' && selectedProject && (
            <PageTransition routeKey={`project-${selectedProject.id}`}>
              <ProjectDetailView
                project={selectedProject}
                allProjects={projects}
                onBack={() => navigateTo('work')}
                onSelectProject={openProject}
                onNavigate={navigateTo}
              />
            </PageTransition>
          )}

          {activeSection === 'experience' && (
            <PageTransition routeKey="experience">
              <ExperienceView profile={profile} experiences={experiences} />
            </PageTransition>
          )}

          {activeSection === 'blog' && (
            <PageTransition routeKey="blog">
              <BlogView
                posts={posts}
                selectedPost={selectedPost}
                onSelectPost={(post) => setSelectedPostId(post ? post.id : null)}
              />
            </PageTransition>
          )}

          {activeSection === 'contact' && (
            <PageTransition routeKey="contact">
              <ContactView profile={profile} />
            </PageTransition>
          )}

          {activeSection === 'admin' && (
            <PageTransition routeKey="admin">
              <AdminView
                user={user}
                authReady={authReady}
                hasCloudData={hasCloudData}
                profile={rawProfile}
                projects={rawProjects}
                experiences={rawExperiences}
                posts={rawPosts}
                onRefreshData={loadPortfolio}
                onBackToSite={() => navigateTo('home')}
              />
            </PageTransition>
          )}
        </AnimatePresence>
      </main>

      {!isAdminRoute && <Footer profile={profile} onNavigate={navigateTo} />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <CursorProvider>
          <PortfolioShell />
        </CursorProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
