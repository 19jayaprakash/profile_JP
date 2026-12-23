import React, { FormEvent, useEffect, useState } from 'react';
import {
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { motion } from 'framer-motion';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CloudUpload,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { useRealtimeClock } from '../hooks/useRealtimeClock';
import { useLanguage } from '../i18n/LanguageContext';
import { auth } from '../lib/firebase';
import {
  ADMIN_EMAIL,
  deleteBlogPost,
  deleteContactMessage,
  deleteExperience,
  deleteProject,
  fetchContactMessages,
  isAuthorizedAdminEmail,
  listAdminUploads,
  saveBlogPost,
  saveExperience,
  saveProfile,
  saveProject,
  seedDefaultPortfolioToCloud,
  updateContactMessageStatus,
  UploadedMediaItem,
} from '../lib/portfolioService';
import {
  BlogPostItem,
  ContactMessageItem,
  ExperienceItem,
  FIELD_LIMITS,
  ProfileData,
  ProjectCategory,
  ProjectItem,
  VALID_EMAIL_REGEX,
} from '../types/portfolio';
import { MediaUploadField } from './MediaUploadField';

interface AdminViewProps {
  user: User | null;
  authReady: boolean;
  hasCloudData: boolean;
  profile: ProfileData;
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  posts: BlogPostItem[];
  onRefreshData: () => Promise<void>;
  onBackToSite?: () => void;
}

type AdminTab = 'projects' | 'experience' | 'blog' | 'site' | 'profile' | 'inbox';

const PRESET_IMAGES = [
  { label: 'Workspace Desk', url: '/src/assets/images/hero_engineer_workspace_1797603925628.jpg' },
  { label: 'E-Learning Laptop', url: '/src/assets/images/project_elearning_platform_1797603928363.jpg' },
  { label: 'Analytics Monitor', url: '/src/assets/images/project_ai_marketing_1797603927507.jpg' },
  { label: 'Travel Booking', url: '/src/assets/images/project_travel_booking_1797603926619.jpg' },
  { label: 'Architecture Desk', url: '/src/assets/images/blog_architecture_cover_1797603929664.jpg' },
];

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#09090B] text-sm text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition-shadow';

const labelClass =
  'block font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-500 dark:text-zinc-400 mb-1.5';

const primaryBtnClass =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 hover:opacity-85 text-xs font-mono uppercase tracking-wider cursor-pointer transition-opacity disabled:opacity-50';

const outlineBtnClass =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-[#111113] text-neutral-800 dark:text-zinc-200 hover:bg-neutral-950 hover:text-white hover:border-neutral-950 dark:hover:bg-white dark:hover:text-neutral-950 dark:hover:border-white text-xs font-mono uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50';

const dangerBtnClass =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-rose-300/80 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-mono uppercase tracking-wider cursor-pointer transition-colors';

export function AdminView({
  user,
  authReady,
  hasCloudData,
  profile,
  projects,
  experiences,
  posts,
  onRefreshData,
  onBackToSite,
}: AdminViewProps) {
  const { t } = useLanguage();
  const clock = useRealtimeClock();
  const [tab, setTab] = useState<AdminTab>('projects');
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [uploadedLibrary, setUploadedLibrary] = useState<UploadedMediaItem[]>([]);

  // Email & Password sign-in state (never hardcode credentials)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [isNewProject, setIsNewProject] = useState(false);

  const [editingExp, setEditingExp] = useState<ExperienceItem | null>(null);
  const [isNewExp, setIsNewExp] = useState(false);

  const [editingPost, setEditingPost] = useState<BlogPostItem | null>(null);
  const [isNewPost, setIsNewPost] = useState(false);

  const [profileDraft, setProfileDraft] = useState<ProfileData>(profile);

  useEffect(() => {
    setProfileDraft(profile);
  }, [profile]);

  const isOwnerEmail = Boolean(user && isAuthorizedAdminEmail(user.email));
  const isAdmin = Boolean(user && user.emailVerified && isOwnerEmail);

  useEffect(() => {
    if (!isAdmin) return;
    fetchContactMessages()
      .then(setMessages)
      .catch(() => {
        // Silent fallback
      });
    listAdminUploads()
      .then(setUploadedLibrary)
      .catch(() => {
        // Silent fallback
      });
  }, [isAdmin]);

  const handleMediaUploaded = (item: { fileName: string; url: string; kind: 'image' | 'pdf' }) => {
    setUploadedLibrary((prev) => [item, ...prev.filter((x) => x.url !== item.url)]);
    showSuccess(`${item.kind === 'pdf' ? 'PDF' : 'Image'} uploaded. Click Save to publish.`);
  };

  const showSuccess = (text: string) => {
    setStatusBanner({ type: 'ok', text });
    setTimeout(() => setStatusBanner(null), 3500);
  };

  const showError = (err: unknown) => {
    if (err instanceof Error) {
      const raw = err.message;
      try {
        const parsed = JSON.parse(raw) as {
          error?: unknown;
          errorCode?: unknown;
          operationType?: unknown;
          path?: unknown;
        };
        if (parsed && typeof parsed === 'object' && typeof parsed.error === 'string') {
          const codePart = typeof parsed.errorCode === 'string' && parsed.errorCode ? `[${parsed.errorCode}] ` : '';
          const opPart =
            typeof parsed.operationType === 'string' && typeof parsed.path === 'string'
              ? ` (${parsed.operationType} · ${parsed.path})`
              : '';
          setStatusBanner({
            type: 'err',
            text: `${codePart}${parsed.error}${opPart}\n${raw}`,
          });
          return;
        }
      } catch {
        // Non-JSON error message; display verbatim below
      }
      const codePrefix =
        'code' in err && typeof (err as { code?: unknown }).code === 'string'
          ? `[${(err as { code: string }).code}] `
          : '';
      setStatusBanner({ type: 'err', text: `${codePrefix}${raw}` });
      return;
    }

    if (typeof err === 'string' && err.trim()) {
      setStatusBanner({ type: 'err', text: err });
      return;
    }

    try {
      setStatusBanner({ type: 'err', text: JSON.stringify(err) || String(err) });
    } catch {
      setStatusBanner({ type: 'err', text: String(err) });
    }
  };

  const mapAuthError = (err: unknown): string => {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-email'
    ) {
      return t.admin.errInvalidCredentials;
    }
    if (code === 'auth/operation-not-allowed') {
      return t.admin.errEmailDisabled;
    }
    if (code === 'auth/too-many-requests') {
      return t.admin.errTooManyRequests;
    }
    return err instanceof Error ? err.message : t.admin.errInvalidCredentials;
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const cleanEmail = loginEmail.trim();
    if (!VALID_EMAIL_REGEX.test(cleanEmail)) {
      setAuthError(t.admin.validationEmail);
      return;
    }
    if (!loginPassword) {
      setAuthError(t.admin.validationPassword);
      return;
    }

    setAuthSubmitting(true);
    setStatusBanner(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, loginPassword);
      await cred.user.getIdToken(true);
      setLoginPassword('');
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError(null);
    setAuthNotice(null);
    const cleanEmail = loginEmail.trim();
    if (!VALID_EMAIL_REGEX.test(cleanEmail)) {
      setAuthError(t.admin.enterEmailForReset);
      return;
    }
    setAuthSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setAuthNotice(`${t.admin.resetSentPrefix} ${cleanEmail}.`);
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSendVerification = async () => {
    if (!user) return;
    setAuthError(null);
    setAuthNotice(null);
    setAuthSubmitting(true);
    try {
      await sendEmailVerification(user);
      setAuthNotice(t.admin.verificationSent);
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    setAuthError(null);
    setAuthNotice(null);
    setStatusBanner(null);
    setAuthSubmitting(true);
    try {
      await user.reload();
      await user.getIdToken(true);
      await onRefreshData();
      window.location.reload();
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setAuthError(null);
    setAuthNotice(null);
    setStatusBanner(null);
    setBusy(false);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(mapAuthError(err));
      return;
    }
    setLoginPassword('');
    setMessages([]);
    setUploadedLibrary([]);
    setEditingProject(null);
    setIsNewProject(false);
    setEditingExp(null);
    setIsNewExp(false);
    setEditingPost(null);
    setIsNewPost(false);
    setProfileDraft(profile);
    setTab('projects');
  };

  const handleSeedCloud = async () => {
    setBusy(true);
    setStatusBanner(null);
    try {
      await seedDefaultPortfolioToCloud();
      await onRefreshData();
      showSuccess('Default resume & blog entries synced to Firestore.');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 min-h-[75vh] flex items-center justify-center px-4 sm:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
          {t.admin.checkingAuth}
        </p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 min-h-[82vh] flex items-center justify-center px-4 sm:px-8 py-14 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-5xl rounded-3xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Left Editorial Identity Column */}
          <div className="lg:col-span-5 bg-neutral-950 text-white dark:bg-[#09090B] p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-10 border-b lg:border-b-0 lg:border-r border-neutral-800/80">
            <div className="space-y-8">
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs uppercase tracking-[0.24em] text-zinc-400">
                  /admin
                </span>
                <span className="w-9 h-9 rounded-full border border-zinc-700/80 bg-zinc-900 inline-flex items-center justify-center text-white">
                  <Lock className="w-4 h-4" />
                </span>
              </div>

              <div className="space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
                  {t.admin.eyebrow}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.035em] leading-[1.05] text-white">
                  {t.admin.studioSideTitle}
                </h1>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  {t.admin.studioSideDesc}
                </p>
              </div>
            </div>

            <div className="space-y-6 pt-6 border-t border-zinc-800">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                    {t.admin.studioProtectedLabel}
                  </p>
                  <p className="mt-1 font-mono text-xs text-zinc-200">
                    {t.admin.studioSessionLabel}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                    {t.admin.studioLocalTimeLabel}
                  </p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-zinc-200">
                    {clock.time}
                  </p>
                </div>
              </div>

              {onBackToSite && (
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="group inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
                  {t.admin.backToSite}
                </button>
              )}
            </div>
          </div>

          {/* Right Email & Password Form Column */}
          <div className="lg:col-span-7 bg-white dark:bg-[#111113] p-8 sm:p-10 lg:p-12 flex flex-col justify-center">
            <div className="max-w-md w-full mx-auto space-y-8">
              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-neutral-500 dark:text-zinc-400">
                  01 / {clock.yearLabel}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50">
                  {t.admin.studioTitle}
                </h2>
                <p className="text-sm text-neutral-600 dark:text-zinc-400 leading-relaxed">
                  {t.admin.studioSubtitle}
                </p>
              </div>

              <form onSubmit={handleEmailLogin} className="space-y-5" noValidate>
                <div>
                  <label htmlFor="admin-email" className={labelClass}>
                    {t.admin.emailLabel}
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={t.admin.emailPlaceholder}
                    className={`${inputClass} py-3 rounded-xl`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="admin-password"
                      className="font-mono text-[11px] uppercase tracking-[0.14em] text-neutral-500 dark:text-zinc-400"
                    >
                      {t.admin.passwordLabel}
                    </label>
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={authSubmitting}
                      className="font-mono text-[11px] text-neutral-500 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {t.admin.forgotPassword}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder={t.admin.passwordPlaceholder}
                      className={`${inputClass} py-3 pr-11 rounded-xl`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? t.admin.hidePassword : t.admin.showPassword}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-mono leading-relaxed text-rose-700 dark:text-rose-200"
                  >
                    {authError}
                  </div>
                )}

                {authNotice && (
                  <div
                    role="status"
                    className="rounded-xl border border-neutral-300 dark:border-zinc-700 bg-neutral-100 dark:bg-zinc-900 px-4 py-3 text-xs font-mono leading-relaxed text-neutral-800 dark:text-zinc-200"
                  >
                    {authNotice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className={`${primaryBtnClass} w-full py-3.5 group`}
                >
                  <span>{authSubmitting ? t.admin.signingInBtn : t.admin.signInBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </form>
            </div>
          </div>
        </motion.div>
      </section>
    );
  }

  if (isOwnerEmail && !user.emailVerified) {
    return (
      <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 min-h-[75vh] flex items-center justify-center px-4 sm:px-8 py-20">
        <div className="w-full max-w-lg rounded-3xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-8 sm:p-10 space-y-6">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
              /admin
            </span>
            <span className="w-10 h-10 rounded-full border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-[#09090B] inline-flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50">
              {t.admin.verifyTitle}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-zinc-400 leading-relaxed">
              {t.admin.verifyDescPrefix}{' '}
              <span className="font-mono text-neutral-950 dark:text-white">{user.email}</span>.{' '}
              {t.admin.verifyDescSuffix}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-mono text-rose-700 dark:text-rose-200"
            >
              {authError}
            </div>
          )}

          {authNotice && (
            <div
              role="status"
              className="rounded-xl border border-neutral-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-3 text-xs font-mono text-neutral-800 dark:text-zinc-200"
            >
              {authNotice}
            </div>
          )}

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={authSubmitting}
              onClick={handleSendVerification}
              className={primaryBtnClass}
            >
              <Mail className="w-3.5 h-3.5" />
              {t.admin.resendVerification}
            </button>
            <button
              type="button"
              disabled={authSubmitting}
              onClick={handleRefreshVerification}
              className={outlineBtnClass}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {t.admin.refreshStatus}
            </button>
            <button type="button" onClick={handleLogout} className={outlineBtnClass}>
              <LogOut className="w-3.5 h-3.5" />
              {t.admin.signOut}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 min-h-[75vh] flex items-center justify-center px-4 sm:px-8 py-20">
        <div className="w-full max-w-lg rounded-3xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-8 sm:p-10 space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
            /admin
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-neutral-950 dark:text-neutral-50">
            {t.admin.accessRestricted}
          </h1>
          <p className="text-sm text-neutral-600 dark:text-zinc-400 leading-relaxed">
            {t.admin.signedInAs} <span className="font-mono text-neutral-950 dark:text-white">{user.email}</span>.{' '}
            {t.admin.ownerOnlyPrefix}{' '}
            <span className="font-mono text-neutral-950 dark:text-white">{ADMIN_EMAIL}</span>{' '}
            {t.admin.ownerOnlySuffix}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" onClick={handleLogout} className={outlineBtnClass}>
              <LogOut className="w-3.5 h-3.5" />
              {t.admin.signOutSwitch}
            </button>
            {onBackToSite && (
              <button type="button" onClick={onBackToSite} className={primaryBtnClass}>
                <ArrowLeft className="w-3.5 h-3.5" />
                {t.admin.backToSite}
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white dark:bg-[#09090B] text-neutral-950 dark:text-neutral-50 min-h-[80vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-10">
        {/* Top Admin Editorial Header */}
        <header className="pb-8 border-b border-neutral-200 dark:border-zinc-800 space-y-6">
          {onBackToSite && (
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-neutral-500 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer group"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
              {t.admin.backToSite}
            </button>
          )}

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-neutral-500 dark:text-zinc-400">
                {t.admin.cmsEyebrow} · {user.email}
              </p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-extrabold tracking-[-0.035em] text-neutral-950 dark:text-neutral-50">
                {t.admin.panelTitle}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!hasCloudData && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeedCloud}
                  className={primaryBtnClass}
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  {t.admin.initCloud}
                </button>
              )}
              <button type="button" onClick={handleLogout} className={outlineBtnClass}>
                <LogOut className="w-3.5 h-3.5" />
                {t.admin.signOut}
              </button>
            </div>
          </div>
        </header>

        {statusBanner && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-xs font-mono break-words ${
              statusBanner.type === 'ok'
                ? 'uppercase tracking-wider border-neutral-900/20 dark:border-white/20 bg-neutral-100 dark:bg-zinc-900 text-neutral-950 dark:text-neutral-100'
                : 'whitespace-pre-wrap border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200'
            }`}
          >
            {statusBanner.text}
          </div>
        )}

        {/* Rebirth Monochrome Segmented Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-neutral-100 dark:bg-[#111113] border border-neutral-200 dark:border-zinc-800 w-fit">
          {(
            [
              { id: 'projects', label: `${t.admin.tabs.projects} (${projects.length})` },
              { id: 'experience', label: `${t.admin.tabs.experience} (${experiences.length})` },
              { id: 'blog', label: `${t.admin.tabs.blog} (${posts.length})` },
              { id: 'site', label: t.admin.tabs.site },
              { id: 'profile', label: t.admin.tabs.profile },
              { id: 'inbox', label: `${t.admin.tabs.inbox} (${messages.length})` },
            ] as { id: AdminTab; label: string }[]
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative px-4 py-2 text-xs font-mono uppercase tracking-wider rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-zinc-400 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-tab-bg"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 bg-neutral-950 dark:bg-white rounded-full"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: PROJECTS */}
        {tab === 'projects' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
                {t.admin.manageProjects}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsNewProject(true);
                  setEditingProject({
                    id: `project-${Date.now()}`,
                    title: '',
                    subtitle: '',
                    summary: '',
                    highlights: ['Built responsive interface'],
                    techStack: ['Next.js', 'TypeScript'],
                    category: 'Full Stack',
                    impactMetric: '',
                    imageUrl: PRESET_IMAGES[1].url,
                    liveUrl: '',
                    repoUrl: '',
                    featured: true,
                    published: true,
                    sortOrder: projects.length + 1,
                  });
                }}
                className={primaryBtnClass}
              >
                <Plus className="w-3.5 h-3.5" />
                {t.admin.newProject}
              </button>
            </div>

            {editingProject && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  setStatusBanner(null);
                  try {
                    await saveProject(editingProject, isNewProject);
                    await onRefreshData();
                    setEditingProject(null);
                    showSuccess('Project saved to Firestore.');
                  } catch (err) {
                    showError(err);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Project Title</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.PROJECT_TITLE}
                      value={editingProject.title}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, title: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Subtitle</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.PROJECT_SUBTITLE}
                      value={editingProject.subtitle}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, subtitle: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Summary</label>
                  <textarea
                    required
                    rows={3}
                    maxLength={FIELD_LIMITS.PROJECT_SUMMARY}
                    value={editingProject.summary}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, summary: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Category</label>
                    <select
                      value={editingProject.category}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          category: e.target.value as ProjectCategory,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="Full Stack">Full Stack</option>
                      <option value="AI & Automation">AI & Automation</option>
                      <option value="Frontend">Frontend</option>
                      <option value="Architecture">Architecture</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Impact Metric</label>
                    <input
                      maxLength={FIELD_LIMITS.PROJECT_IMPACT}
                      value={editingProject.impactMetric}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, impactMetric: e.target.value })
                      }
                      placeholder="~40% Faster Load"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Sort Order</label>
                    <input
                      type="number"
                      value={editingProject.sortOrder}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          sortOrder: Number(e.target.value) || 1,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Tech Stack (comma separated)</label>
                  <input
                    required
                    value={editingProject.techStack.join(', ')}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        techStack: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <MediaUploadField
                  label="Project Cover Image (Upload or URL)"
                  kind="image"
                  maxLength={FIELD_LIMITS.PROJECT_IMAGE}
                  value={editingProject.imageUrl}
                  onChange={(url) => setEditingProject({ ...editingProject, imageUrl: url })}
                  presets={PRESET_IMAGES}
                  uploadedLibrary={uploadedLibrary}
                  onUploaded={handleMediaUploaded}
                />

                <div>
                  <label className={labelClass}>Highlights (one per line)</label>
                  <textarea
                    rows={3}
                    value={editingProject.highlights.join('\n')}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        highlights: e.target.value.split('\n'),
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Live URL</label>
                    <input
                      maxLength={FIELD_LIMITS.PROJECT_URL}
                      value={editingProject.liveUrl}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, liveUrl: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Repository URL</label>
                    <input
                      maxLength={FIELD_LIMITS.PROJECT_URL}
                      value={editingProject.repoUrl}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, repoUrl: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <label className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-neutral-700 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProject.featured}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, featured: e.target.checked })
                      }
                      className="accent-neutral-950 dark:accent-white"
                    />
                    {t.common.featured}
                  </label>
                  <label className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-neutral-700 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProject.published}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, published: e.target.checked })
                      }
                      className="accent-neutral-950 dark:accent-white"
                    />
                    {t.common.published}
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button type="submit" disabled={busy} className={primaryBtnClass}>
                    <Save className="w-3.5 h-3.5" />
                    {t.admin.saveProject}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProject(null)}
                    className={outlineBtnClass}
                  >
                    {t.common.cancel}
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                      <span>{p.category}</span>
                      <span>·</span>
                      <span>{p.published ? t.common.published : t.common.draft}</span>
                      {p.featured && (
                        <>
                          <span>·</span>
                          <span className="text-neutral-950 dark:text-white font-semibold">
                            {t.common.featured}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-semibold text-neutral-950 dark:text-neutral-50 mt-1">
                      {p.title}
                    </h3>
                    <p className="font-mono text-xs text-neutral-500 dark:text-zinc-400 mt-1">
                      {p.techStack.join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewProject(false);
                        setEditingProject(p);
                      }}
                      className={outlineBtnClass}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {t.common.edit}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await deleteProject(p.id);
                          await onRefreshData();
                          showSuccess('Project deleted.');
                        } catch (err) {
                          showError(err);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className={dangerBtnClass}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t.common.delete}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: EXPERIENCE */}
        {tab === 'experience' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
                {t.admin.manageExperience}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsNewExp(true);
                  setEditingExp({
                    id: `exp-${Date.now()}`,
                    role: '',
                    company: '',
                    location: 'Bengaluru',
                    period: '',
                    summary: '',
                    highlights: ['Developed full-stack features'],
                    techStack: ['React.js', 'Next.js'],
                    published: true,
                    sortOrder: experiences.length + 1,
                  });
                }}
                className={primaryBtnClass}
              >
                <Plus className="w-3.5 h-3.5" />
                {t.admin.addRole}
              </button>
            </div>

            {editingExp && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  setStatusBanner(null);
                  try {
                    await saveExperience(editingExp, isNewExp);
                    await onRefreshData();
                    setEditingExp(null);
                    showSuccess('Experience entry saved.');
                  } catch (err) {
                    showError(err);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Role Title</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.EXPERIENCE_ROLE}
                      value={editingExp.role}
                      onChange={(e) => setEditingExp({ ...editingExp, role: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Company</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.EXPERIENCE_COMPANY}
                      value={editingExp.company}
                      onChange={(e) => setEditingExp({ ...editingExp, company: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Period</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.EXPERIENCE_PERIOD}
                      value={editingExp.period}
                      onChange={(e) => setEditingExp({ ...editingExp, period: e.target.value })}
                      placeholder="Sep 2024 – Nov 2025"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Location</label>
                    <input
                      maxLength={80}
                      value={editingExp.location}
                      onChange={(e) => setEditingExp({ ...editingExp, location: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Sort Order</label>
                    <input
                      type="number"
                      value={editingExp.sortOrder}
                      onChange={(e) =>
                        setEditingExp({ ...editingExp, sortOrder: Number(e.target.value) || 1 })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Summary</label>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.EXPERIENCE_SUMMARY}
                    value={editingExp.summary}
                    onChange={(e) => setEditingExp({ ...editingExp, summary: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Highlights (one per line)</label>
                  <textarea
                    required
                    rows={4}
                    value={editingExp.highlights.join('\n')}
                    onChange={(e) =>
                      setEditingExp({ ...editingExp, highlights: e.target.value.split('\n') })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Tech Stack (comma separated)</label>
                  <input
                    value={editingExp.techStack.join(', ')}
                    onChange={(e) =>
                      setEditingExp({
                        ...editingExp,
                        techStack: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <label className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-neutral-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingExp.published}
                    onChange={(e) => setEditingExp({ ...editingExp, published: e.target.checked })}
                    className="accent-neutral-950 dark:accent-white"
                  />
                  {t.common.published}
                </label>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button type="submit" disabled={busy} className={primaryBtnClass}>
                    <Save className="w-3.5 h-3.5" />
                    {t.admin.saveExperience}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingExp(null)}
                    className={outlineBtnClass}
                  >
                    {t.common.cancel}
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
              {experiences.map((exp) => (
                <div
                  key={exp.id}
                  className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-xs uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                      {exp.period} · {exp.published ? t.common.published : t.common.draft}
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-semibold text-neutral-950 dark:text-neutral-50 mt-1">
                      {exp.role} — {exp.company}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewExp(false);
                        setEditingExp(exp);
                      }}
                      className={outlineBtnClass}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {t.common.edit}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await deleteExperience(exp.id);
                          await onRefreshData();
                          showSuccess('Experience deleted.');
                        } catch (err) {
                          showError(err);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className={dangerBtnClass}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t.common.delete}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: BLOG */}
        {tab === 'blog' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
                {t.admin.blogStudio}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsNewPost(true);
                  setEditingPost({
                    id: `post-${Date.now()}`,
                    title: '',
                    slug: `article-${Date.now()}`,
                    excerpt: '',
                    content: '## Overview\n\nWrite your article paragraphs here.',
                    category: 'Engineering',
                    readTime: '5 min read',
                    coverImage: PRESET_IMAGES[4].url,
                    tags: ['Next.js', 'TypeScript'],
                    published: true,
                    publishedDate: 'Dec 2026',
                  });
                }}
                className={primaryBtnClass}
              >
                <Plus className="w-3.5 h-3.5" />
                {t.admin.newArticle}
              </button>
            </div>

            {editingPost && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  setStatusBanner(null);
                  try {
                    await saveBlogPost(editingPost, isNewPost);
                    await onRefreshData();
                    setEditingPost(null);
                    showSuccess('Blog article saved.');
                  } catch (err) {
                    showError(err);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Title</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.BLOG_TITLE}
                      value={editingPost.title}
                      onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>URL Slug</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.BLOG_SLUG}
                      value={editingPost.slug}
                      onChange={(e) =>
                        setEditingPost({
                          ...editingPost,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                        })
                      }
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Category</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.BLOG_CATEGORY}
                      value={editingPost.category}
                      onChange={(e) =>
                        setEditingPost({ ...editingPost, category: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Published Date</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.BLOG_DATE}
                      value={editingPost.publishedDate}
                      onChange={(e) =>
                        setEditingPost({ ...editingPost, publishedDate: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Read Time</label>
                    <input
                      required
                      maxLength={FIELD_LIMITS.BLOG_READ_TIME}
                      value={editingPost.readTime}
                      onChange={(e) =>
                        setEditingPost({ ...editingPost, readTime: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Tags (comma separated)</label>
                  <input
                    value={editingPost.tags.join(', ')}
                    onChange={(e) =>
                      setEditingPost({
                        ...editingPost,
                        tags: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <MediaUploadField
                  label="Article Cover Image (Upload or URL)"
                  kind="image"
                  maxLength={FIELD_LIMITS.PROJECT_IMAGE}
                  value={editingPost.coverImage}
                  onChange={(url) => setEditingPost({ ...editingPost, coverImage: url })}
                  presets={PRESET_IMAGES}
                  uploadedLibrary={uploadedLibrary}
                  onUploaded={handleMediaUploaded}
                />

                <div>
                  <label className={labelClass}>Excerpt (10–400 chars)</label>
                  <textarea
                    required
                    rows={2}
                    maxLength={FIELD_LIMITS.BLOG_EXCERPT}
                    value={editingPost.excerpt}
                    onChange={(e) => setEditingPost({ ...editingPost, excerpt: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Article Body (supports ##, ###, - lists)</label>
                  <textarea
                    required
                    rows={9}
                    maxLength={FIELD_LIMITS.BLOG_CONTENT}
                    value={editingPost.content}
                    onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <label className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-neutral-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPost.published}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, published: e.target.checked })
                    }
                    className="accent-neutral-950 dark:accent-white"
                  />
                  {t.common.published}
                </label>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button type="submit" disabled={busy} className={primaryBtnClass}>
                    <Save className="w-3.5 h-3.5" />
                    {t.admin.saveArticle}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPost(null)}
                    className={outlineBtnClass}
                  >
                    {t.common.cancel}
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-xs uppercase tracking-wider text-neutral-500 dark:text-zinc-400">
                      {post.category} · {post.publishedDate} ·{' '}
                      {post.published ? t.common.published : t.common.draft}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-neutral-950 dark:text-neutral-50 mt-1">
                      {post.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewPost(false);
                        setEditingPost(post);
                      }}
                      className={outlineBtnClass}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {t.common.edit}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await deleteBlogPost(post.id);
                          await onRefreshData();
                          showSuccess('Article deleted.');
                        } catch (err) {
                          showError(err);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className={dangerBtnClass}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {t.common.delete}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: SITE CONTENT & MEDIA */}
        {tab === 'site' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setStatusBanner(null);
              try {
                await saveProfile(profileDraft);
                await onRefreshData();
                showSuccess('Site content, images & resume PDF saved to Firestore.');
              } catch (err) {
                showError(err);
              } finally {
                setBusy(false);
              }
            }}
            className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-6 sm:p-8 space-y-8"
          >
            <div className="space-y-1 pb-5 border-b border-neutral-200 dark:border-zinc-800">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
                Home · Footer · Media Assets
              </p>
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
                {t.admin.tabs.site}
              </h2>
            </div>

            {/* Media Uploads */}
            <div className="space-y-4">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-neutral-900 dark:text-neutral-100">
                01 / Images & Resume PDF
              </p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <MediaUploadField
                  label="Hero Background Image"
                  kind="image"
                  maxLength={FIELD_LIMITS.PROFILE_IMAGE_URL}
                  value={profileDraft.heroImageUrl}
                  onChange={(url) => setProfileDraft({ ...profileDraft, heroImageUrl: url })}
                  presets={PRESET_IMAGES}
                  uploadedLibrary={uploadedLibrary}
                  onUploaded={handleMediaUploaded}
                />
                <MediaUploadField
                  label="Bio / Portrait Image"
                  kind="image"
                  maxLength={FIELD_LIMITS.PROFILE_IMAGE_URL}
                  value={profileDraft.bioImageUrl}
                  onChange={(url) => setProfileDraft({ ...profileDraft, bioImageUrl: url })}
                  presets={PRESET_IMAGES}
                  uploadedLibrary={uploadedLibrary}
                  onUploaded={handleMediaUploaded}
                />
              </div>

              <MediaUploadField
                label="Resume PDF (Upload New or Paste URL)"
                kind="pdf"
                maxLength={FIELD_LIMITS.PROFILE_RESUME_URL}
                value={profileDraft.resumeUrl}
                onChange={(url) => setProfileDraft({ ...profileDraft, resumeUrl: url })}
                uploadedLibrary={uploadedLibrary}
                onUploaded={handleMediaUploaded}
              />
            </div>

            {/* Hero Copy */}
            <div className="space-y-4 pt-6 border-t border-neutral-200 dark:border-zinc-800">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-neutral-900 dark:text-neutral-100">
                02 / Hero Section Copy
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Hero Top Word</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_HERO_WORD}
                    value={profileDraft.heroFirstWord}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, heroFirstWord: e.target.value })
                    }
                    placeholder="JAYAPRAKASH"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Hero Bottom Word</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_HERO_WORD}
                    value={profileDraft.heroSecondWord}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, heroSecondWord: e.target.value })
                    }
                    placeholder="ENGINEER"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Hero Tagline (leave blank for EN/DE default)</label>
                <input
                  maxLength={FIELD_LIMITS.PROFILE_HERO_TAGLINE}
                  value={profileDraft.heroTagline}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, heroTagline: e.target.value })
                  }
                  placeholder="SOFTWARE ENGINEER CRAFTING SCALABLE WEB EXPERIENCES"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Hero Right Description (optional override)</label>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.PROFILE_HERO_DESC}
                  value={profileDraft.heroDesc}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, heroDesc: e.target.value })
                  }
                  placeholder="Full-stack & frontend interfaces built with React, Next.js, TypeScript, GSAP, and Node.js."
                  className={inputClass}
                />
              </div>
            </div>

            {/* Statement, Manifesto & Footer */}
            <div className="space-y-4 pt-6 border-t border-neutral-200 dark:border-zinc-800">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-neutral-900 dark:text-neutral-100">
                03 / Statement, Manifesto & Footer
              </p>

              <div>
                <label className={labelClass}>Scroll-Illuminated Statement (optional override)</label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.PROFILE_STATEMENT}
                  value={profileDraft.statementText}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, statementText: e.target.value })
                  }
                  placeholder="Software engineer with 1+ years of experience building responsive, scalable web applications..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Collaboration Manifesto Heading (optional override)</label>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.PROFILE_MANIFESTO}
                  value={profileDraft.manifestoText}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, manifestoText: e.target.value })
                  }
                  placeholder="I've built full-stack web applications, workflow automations, and expressive interfaces..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Tech Stack Marquee Items (comma separated)</label>
                <input
                  value={(profileDraft.stackMarquee || []).join(', ')}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      stackMarquee: e.target.value.split(',').map((s) => s.trim()),
                    })
                  }
                  placeholder="React.js, Next.js, TypeScript, Angular, Tailwind CSS, GSAP, Node.js"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Footer CTA Heading (optional override)</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_FOOTER_TEXT}
                    value={profileDraft.footerCtaTitle}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, footerCtaTitle: e.target.value })
                    }
                    placeholder="Have a project?"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Footer Location Label (optional override)</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_FOOTER_TEXT}
                    value={profileDraft.footerRemoteLabel}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, footerRemoteLabel: e.target.value })
                    }
                    placeholder="Bengaluru & Remote"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <button type="submit" disabled={busy} className={primaryBtnClass}>
              <Save className="w-3.5 h-3.5" />
              Save Site & Media
            </button>
          </form>
        )}

        {/* TAB 5: PROFILE, LINKS, SKILLS & EDUCATION */}
        {tab === 'profile' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setStatusBanner(null);
              try {
                await saveProfile(profileDraft);
                await onRefreshData();
                showSuccess('Profile, links, skills & education updated.');
              } catch (err) {
                showError(err);
              } finally {
                setBusy(false);
              }
            }}
            className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-6 sm:p-8 space-y-8"
          >
            <div className="space-y-1 pb-5 border-b border-neutral-200 dark:border-zinc-800">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-500 dark:text-zinc-400">
                Identity · Links · Resume · Skills
              </p>
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
                {t.admin.profileTitle}
              </h2>
            </div>

            {/* Identity */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Name</label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.PROFILE_NAME}
                    value={profileDraft.name}
                    onChange={(e) => setProfileDraft({ ...profileDraft, name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Role</label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.PROFILE_ROLE}
                    value={profileDraft.role}
                    onChange={(e) => setProfileDraft({ ...profileDraft, role: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Location</label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.PROFILE_LOCATION}
                    value={profileDraft.location}
                    onChange={(e) => setProfileDraft({ ...profileDraft, location: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Public Email</label>
                  <input
                    type="email"
                    required
                    maxLength={FIELD_LIMITS.PROFILE_EMAIL}
                    value={profileDraft.email}
                    onChange={(e) => setProfileDraft({ ...profileDraft, email: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Phone</label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.PROFILE_PHONE}
                    value={profileDraft.phone}
                    onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Availability Banner</label>
                  <input
                    required
                    maxLength={FIELD_LIMITS.PROFILE_AVAILABILITY}
                    value={profileDraft.availability}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, availability: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Professional Summary</label>
                <textarea
                  required
                  rows={4}
                  maxLength={FIELD_LIMITS.PROFILE_SUMMARY}
                  value={profileDraft.summary}
                  onChange={(e) => setProfileDraft({ ...profileDraft, summary: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            {/* Social & External Links */}
            <div className="space-y-4 pt-6 border-t border-neutral-200 dark:border-zinc-800">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-neutral-900 dark:text-neutral-100">
                Links & Resume PDF
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>LinkedIn URL</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_URL}
                    value={profileDraft.linkedinUrl}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, linkedinUrl: e.target.value })
                    }
                    placeholder="https://www.linkedin.com/in/..."
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>GitHub URL</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_URL}
                    value={profileDraft.githubUrl}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, githubUrl: e.target.value })
                    }
                    placeholder="https://github.com/..."
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Website / Portfolio URL</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_URL}
                    value={profileDraft.portfolioUrl}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, portfolioUrl: e.target.value })
                    }
                    placeholder="https://yourdomain.com"
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>X / Twitter URL</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_URL}
                    value={profileDraft.twitterUrl}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, twitterUrl: e.target.value })
                    }
                    placeholder="https://x.com/..."
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Instagram URL</label>
                  <input
                    maxLength={FIELD_LIMITS.PROFILE_URL}
                    value={profileDraft.instagramUrl}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, instagramUrl: e.target.value })
                    }
                    placeholder="https://instagram.com/..."
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              <MediaUploadField
                label="Resume PDF"
                kind="pdf"
                maxLength={FIELD_LIMITS.PROFILE_RESUME_URL}
                value={profileDraft.resumeUrl}
                onChange={(url) => setProfileDraft({ ...profileDraft, resumeUrl: url })}
                uploadedLibrary={uploadedLibrary}
                onUploaded={handleMediaUploaded}
              />
            </div>

            {/* Skills & Languages */}
            <div className="space-y-4 pt-6 border-t border-neutral-200 dark:border-zinc-800">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-neutral-900 dark:text-neutral-100">
                Skills & Languages
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Frontend Skills (comma separated)</label>
                  <input
                    required
                    value={profileDraft.skillsFrontend.join(', ')}
                    onChange={(e) =>
                      setProfileDraft({
                        ...profileDraft,
                        skillsFrontend: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Tools & UI Skills (comma separated)</label>
                  <input
                    required
                    value={profileDraft.skillsTools.join(', ')}
                    onChange={(e) =>
                      setProfileDraft({
                        ...profileDraft,
                        skillsTools: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Design Skills (comma separated)</label>
                  <input
                    required
                    value={profileDraft.skillsDesign.join(', ')}
                    onChange={(e) =>
                      setProfileDraft({
                        ...profileDraft,
                        skillsDesign: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>{t.admin.languagesLabel}</label>
                <textarea
                  rows={3}
                  value={profileDraft.languages.join('\n')}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      languages: e.target.value
                        .split('\n')
                        .map((line) => line.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder={'English — Professional Working Proficiency\nTamil — Native\nGerman — A2 (Elementary)'}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            {/* Education */}
            <div className="space-y-4 pt-6 border-t border-neutral-200 dark:border-zinc-800">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-neutral-900 dark:text-neutral-100">
                Education
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Degree</label>
                  <input
                    required
                    maxLength={120}
                    value={profileDraft.educationDegree}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, educationDegree: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Institution</label>
                  <input
                    required
                    maxLength={150}
                    value={profileDraft.educationInstitution}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, educationInstitution: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Period</label>
                  <input
                    required
                    maxLength={60}
                    value={profileDraft.educationPeriod}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, educationPeriod: e.target.value })
                    }
                    placeholder="2020 – 2024"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>CGPA / Grade</label>
                  <input
                    required
                    maxLength={30}
                    value={profileDraft.educationCgpa}
                    onChange={(e) =>
                      setProfileDraft({ ...profileDraft, educationCgpa: e.target.value })
                    }
                    placeholder="7.78"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <button type="submit" disabled={busy} className={primaryBtnClass}>
              <Save className="w-3.5 h-3.5" />
              {t.admin.saveProfile}
            </button>
          </form>
        )}

        {/* TAB 5: CONTACT INBOX */}
        {tab === 'inbox' && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
              {t.admin.inboxTitle}
            </h2>

            {messages.length === 0 ? (
              <div className="rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#111113] p-12 text-center text-sm text-neutral-500 dark:text-zinc-400">
                {t.admin.inboxEmpty}
              </div>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-zinc-800 border-t border-b border-neutral-200 dark:border-zinc-800">
                {messages.map((msg) => (
                  <div key={msg.id} className="py-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-neutral-500 dark:text-zinc-400">
                        <span className="text-neutral-950 dark:text-neutral-100 font-semibold">
                          {msg.senderName}
                        </span>
                        <span>·</span>
                        <span>{msg.senderEmail}</span>
                        <span>·</span>
                        <span>{msg.createdAtLabel}</span>
                      </div>
                      <span className="font-mono text-xs uppercase tracking-wider text-neutral-950 dark:text-neutral-100">
                        {msg.status}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-semibold text-neutral-950 dark:text-neutral-50">
                      {msg.subject}
                    </h3>
                    <p className="text-sm sm:text-base text-neutral-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                      {msg.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={`mailto:${msg.senderEmail}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                        className={primaryBtnClass}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        {t.admin.replyEmail}
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateContactMessageStatus(msg.id, 'replied', msg.emailNotified);
                            setMessages((prev) =>
                              prev.map((m) => (m.id === msg.id ? { ...m, status: 'replied' } : m))
                            );
                          } catch (err) {
                            showError(err);
                          }
                        }}
                        className={outlineBtnClass}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.admin.markReplied}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateContactMessageStatus(msg.id, 'archived', msg.emailNotified);
                            setMessages((prev) =>
                              prev.map((m) => (m.id === msg.id ? { ...m, status: 'archived' } : m))
                            );
                          } catch (err) {
                            showError(err);
                          }
                        }}
                        className={outlineBtnClass}
                      >
                        <Archive className="w-3.5 h-3.5" />
                        {t.admin.archive}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteContactMessage(msg.id);
                            setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                          } catch (err) {
                            showError(err);
                          }
                        }}
                        className={`${dangerBtnClass} sm:ml-auto`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {t.common.delete}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
