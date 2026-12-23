import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEFAULT_BLOG_POSTS,
  DEFAULT_EXPERIENCES,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
} from '../data/defaultPortfolio';
import {
  BlogPostItem,
  ContactMessageItem,
  ContactStatus,
  ExperienceItem,
  FIELD_LIMITS,
  ProfileData,
  ProjectItem,
  VALID_EMAIL_REGEX,
  VALID_SLUG_REGEX,
} from '../types/portfolio';
import { uploadPresigned as uploadToVercelBlob } from '@vercel/blob/client';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export const ADMIN_EMAIL = 'jayaprakash.r024@gmail.com';

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.toLowerCase() === ADMIN_EMAIL);
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function clampList(items: string[], maxItems: number, maxItemLen = 120): string[] {
  return items
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, FIELD_LIMITS.BLOG_SLUG);
  return cleaned || `post-${Date.now()}`;
}

export function sanitizeDocId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96);
  return cleaned || `item-${Date.now()}`;
}

function formatCreatedAt(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    const d = (val as { toDate: () => Date }).toDate();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return 'Recent';
}

function validateUrlLength(url: string, maxLen: number, label: string): string {
  const trimmed = url.trim();
  if (trimmed.length > maxLen) {
    throw new Error(`${label} must be ${maxLen} characters or fewer (currently ${trimmed.length}).`);
  }
  return trimmed;
}

const VALID_PROJECT_CATEGORIES = new Set<string>([
  'Full Stack',
  'AI & Automation',
  'Frontend',
  'Architecture',
]);

async function portfolioApiRequest<T>(
  url: string,
  options: { method: string; body?: unknown; requireAuth?: boolean }
): Promise<T> {
  const doFetch = async (idToken?: string) => {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`;
    }
    return fetch(url, {
      method: options.method,
      cache: 'no-store',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  };

  let token: string | undefined;
  if (options.requireAuth) {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Authentication required. Please sign in again.');
    }
    if (!isAuthorizedAdminEmail(currentUser.email) || !currentUser.emailVerified) {
      throw new Error('Only the verified portfolio owner account can modify CMS data.');
    }
    token = await currentUser.getIdToken();
  }

  let res = await doFetch(token);

  if (options.requireAuth && res.status === 401 && auth.currentUser) {
    token = await auth.currentUser.getIdToken(true);
    res = await doFetch(token);
  }

  const contentType = res.headers.get('content-type') || '';
  let payload: Record<string, unknown> | null = null;
  if (contentType.includes('application/json')) {
    payload = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  }

  if (!res.ok || !payload || payload.ok !== true) {
    const errText =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error.trim()
        : `Server returned HTTP ${res.status}${res.statusText ? ` (${res.statusText})` : ''}.`;
    throw new Error(`[HTTP ${res.status}] ${errText}`);
  }

  return payload as T;
}

export interface PortfolioSnapshot {
  profile: ProfileData;
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  posts: BlogPostItem[];
  hasCloudData: boolean;
}

export async function fetchPortfolioSnapshot(includeDrafts: boolean): Promise<PortfolioSnapshot> {
  const canQueryDrafts = Boolean(
    includeDrafts &&
      auth.currentUser &&
      isAuthorizedAdminEmail(auth.currentUser.email) &&
      auth.currentUser.emailVerified
  );

  try {
    const data = await portfolioApiRequest<{
      ok: boolean;
      hasCloudData?: boolean;
      profile?: ProfileData;
      projects?: ProjectItem[];
      experiences?: ExperienceItem[];
      posts?: BlogPostItem[];
    }>(canQueryDrafts ? '/api/portfolio?includeDrafts=1' : '/api/portfolio', {
      method: 'GET',
      requireAuth: canQueryDrafts,
    });

    const hasCloudData = Boolean(data.hasCloudData);
    return {
      profile: data.profile || DEFAULT_PROFILE,
      projects: Array.isArray(data.projects) ? data.projects : DEFAULT_PROJECTS,
      experiences: Array.isArray(data.experiences) ? data.experiences : DEFAULT_EXPERIENCES,
      posts: Array.isArray(data.posts) ? data.posts : DEFAULT_BLOG_POSTS,
      hasCloudData,
    };
  } catch (err) {
    if (canQueryDrafts) {
      try {
        const publicData = await portfolioApiRequest<{
          ok: boolean;
          hasCloudData?: boolean;
          profile?: ProfileData;
          projects?: ProjectItem[];
          experiences?: ExperienceItem[];
          posts?: BlogPostItem[];
        }>('/api/portfolio', { method: 'GET', requireAuth: false });
        return {
          profile: publicData.profile || DEFAULT_PROFILE,
          projects: Array.isArray(publicData.projects) ? publicData.projects : DEFAULT_PROJECTS,
          experiences: Array.isArray(publicData.experiences)
            ? publicData.experiences
            : DEFAULT_EXPERIENCES,
          posts: Array.isArray(publicData.posts) ? publicData.posts : DEFAULT_BLOG_POSTS,
          hasCloudData: Boolean(publicData.hasCloudData),
        };
      } catch {
        // Fall through to bundled defaults if server unreachable
      }
    }
    console.warn('Failed to fetch portfolio snapshot, falling back to defaults:', err);
    return {
      profile: DEFAULT_PROFILE,
      projects: DEFAULT_PROJECTS,
      experiences: DEFAULT_EXPERIENCES,
      posts: DEFAULT_BLOG_POSTS,
      hasCloudData: false,
    };
  }
}

export async function seedDefaultPortfolioToCloud(): Promise<void> {
  await portfolioApiRequest('/api/portfolio', {
    method: 'POST',
    requireAuth: true,
    body: { action: 'seed' },
  });
}

export async function saveProfile(data: ProfileData): Promise<void> {
  const payload: ProfileData = {
    name: clampString(data.name, FIELD_LIMITS.PROFILE_NAME),
    role: clampString(data.role, FIELD_LIMITS.PROFILE_ROLE),
    location: clampString(data.location, FIELD_LIMITS.PROFILE_LOCATION),
    email: clampString(data.email, FIELD_LIMITS.PROFILE_EMAIL),
    phone: clampString(data.phone, FIELD_LIMITS.PROFILE_PHONE),
    linkedinUrl: validateUrlLength(data.linkedinUrl, FIELD_LIMITS.PROFILE_URL, 'LinkedIn URL'),
    githubUrl: validateUrlLength(data.githubUrl, FIELD_LIMITS.PROFILE_URL, 'GitHub URL'),
    portfolioUrl: validateUrlLength(data.portfolioUrl || '', FIELD_LIMITS.PROFILE_URL, 'Portfolio URL'),
    twitterUrl: validateUrlLength(data.twitterUrl || '', FIELD_LIMITS.PROFILE_URL, 'X / Twitter URL'),
    instagramUrl: validateUrlLength(data.instagramUrl || '', FIELD_LIMITS.PROFILE_URL, 'Instagram URL'),
    summary: clampString(data.summary, FIELD_LIMITS.PROFILE_SUMMARY),
    resumeUrl: validateUrlLength(data.resumeUrl, FIELD_LIMITS.PROFILE_RESUME_URL, 'Resume PDF URL'),
    heroImageUrl: validateUrlLength(data.heroImageUrl || '', FIELD_LIMITS.PROFILE_IMAGE_URL, 'Hero image URL'),
    bioImageUrl: validateUrlLength(data.bioImageUrl || '', FIELD_LIMITS.PROFILE_IMAGE_URL, 'Bio image URL'),
    heroFirstWord: clampString(data.heroFirstWord || '', FIELD_LIMITS.PROFILE_HERO_WORD),
    heroSecondWord: clampString(data.heroSecondWord || '', FIELD_LIMITS.PROFILE_HERO_WORD),
    heroTagline: clampString(data.heroTagline || '', FIELD_LIMITS.PROFILE_HERO_TAGLINE),
    heroDesc: clampString(data.heroDesc || '', FIELD_LIMITS.PROFILE_HERO_DESC),
    statementText: clampString(data.statementText || '', FIELD_LIMITS.PROFILE_STATEMENT),
    manifestoText: clampString(data.manifestoText || '', FIELD_LIMITS.PROFILE_MANIFESTO),
    footerCtaTitle: clampString(data.footerCtaTitle || '', FIELD_LIMITS.PROFILE_FOOTER_TEXT),
    footerRemoteLabel: clampString(data.footerRemoteLabel || '', FIELD_LIMITS.PROFILE_FOOTER_TEXT),
    stackMarquee: clampList(data.stackMarquee || [], 25),
    availability: clampString(data.availability, FIELD_LIMITS.PROFILE_AVAILABILITY),
    skillsFrontend: clampList(data.skillsFrontend, 20),
    skillsTools: clampList(data.skillsTools, 20),
    skillsDesign: clampList(data.skillsDesign, 10),
    languages: clampList(data.languages, 10),
    educationDegree: clampString(data.educationDegree, 120),
    educationInstitution: clampString(data.educationInstitution, 150),
    educationPeriod: clampString(data.educationPeriod, 60),
    educationCgpa: clampString(data.educationCgpa, 30),
    isPublic: true,
  };

  if (payload.name.length < 1 || payload.role.length < 1 || payload.location.length < 1) {
    throw new Error('Name, role, and location are required.');
  }
  if (payload.email.length < 3 || payload.phone.length < 3) {
    throw new Error('Public email and phone must be at least 3 characters.');
  }
  if (payload.availability.length < 1) {
    throw new Error('Availability banner is required.');
  }
  if (payload.summary.length < 10) {
    throw new Error('Profile summary must be at least 10 characters.');
  }
  if (
    payload.educationDegree.length < 1 ||
    payload.educationInstitution.length < 1 ||
    payload.educationPeriod.length < 1 ||
    payload.educationCgpa.length < 1
  ) {
    throw new Error('All education fields (degree, institution, period, CGPA) are required.');
  }
  if (
    payload.skillsFrontend.length < 1 ||
    payload.skillsTools.length < 1 ||
    payload.skillsDesign.length < 1 ||
    payload.languages.length < 1
  ) {
    throw new Error('Include at least one entry in each skill and language list.');
  }

  await portfolioApiRequest('/api/portfolio', {
    method: 'POST',
    requireAuth: true,
    body: { action: 'saveProfile', profile: payload },
  });
}

export async function saveProject(project: ProjectItem, isNew: boolean): Promise<string> {
  const docId = sanitizeDocId(project.id || project.title);

  const payload: ProjectItem = {
    id: docId,
    title: clampString(project.title, FIELD_LIMITS.PROJECT_TITLE),
    subtitle: clampString(project.subtitle, FIELD_LIMITS.PROJECT_SUBTITLE),
    summary: clampString(project.summary, FIELD_LIMITS.PROJECT_SUMMARY),
    highlights: clampList(project.highlights, 10, 120),
    techStack: clampList(project.techStack.length ? project.techStack : ['TypeScript'], 15),
    category: project.category,
    impactMetric: clampString(project.impactMetric, FIELD_LIMITS.PROJECT_IMPACT),
    imageUrl: validateUrlLength(project.imageUrl, FIELD_LIMITS.PROJECT_IMAGE, 'Project image URL'),
    liveUrl: validateUrlLength(project.liveUrl, FIELD_LIMITS.PROJECT_URL, 'Live URL'),
    repoUrl: validateUrlLength(project.repoUrl, FIELD_LIMITS.PROJECT_URL, 'Repository URL'),
    featured: Boolean(project.featured),
    published: Boolean(project.published),
    sortOrder: Number.isFinite(project.sortOrder) ? project.sortOrder : 1,
  };

  if (payload.title.length < 1 || payload.subtitle.length < 1) {
    throw new Error('Project title and subtitle are required.');
  }
  if (payload.summary.length < 10) {
    throw new Error('Project summary must be at least 10 characters.');
  }
  if (!VALID_PROJECT_CATEGORIES.has(payload.category)) {
    throw new Error('Please choose a valid project category.');
  }
  if (payload.techStack.length < 1) {
    throw new Error('Include at least one technology in the tech stack.');
  }

  const res = await portfolioApiRequest<{ ok: boolean; id?: string }>('/api/portfolio', {
    method: 'POST',
    requireAuth: true,
    body: { action: 'saveProject', project: payload, isNew },
  });

  return res.id || docId;
}

export async function deleteProject(id: string): Promise<void> {
  const docId = sanitizeDocId(id);
  await portfolioApiRequest(`/api/portfolio?resource=project&id=${encodeURIComponent(docId)}`, {
    method: 'DELETE',
    requireAuth: true,
  });
}

export async function saveExperience(exp: ExperienceItem, isNew: boolean): Promise<string> {
  const docId = sanitizeDocId(exp.id || `${exp.company}-${exp.role}`);

  const payload: ExperienceItem = {
    id: docId,
    role: clampString(exp.role, FIELD_LIMITS.EXPERIENCE_ROLE),
    company: clampString(exp.company, FIELD_LIMITS.EXPERIENCE_COMPANY),
    location: clampString(exp.location, 80),
    period: clampString(exp.period, FIELD_LIMITS.EXPERIENCE_PERIOD),
    summary: clampString(exp.summary, FIELD_LIMITS.EXPERIENCE_SUMMARY),
    highlights: clampList(exp.highlights.length ? exp.highlights : ['Software Engineering'], 12, 120),
    techStack: clampList(exp.techStack, 15),
    published: Boolean(exp.published),
    sortOrder: Number.isFinite(exp.sortOrder) ? exp.sortOrder : 1,
  };

  if (payload.role.length < 1 || payload.company.length < 1 || payload.period.length < 1) {
    throw new Error('Role, company, and period are required.');
  }
  if (payload.highlights.length < 1) {
    throw new Error('Include at least one experience highlight.');
  }

  const res = await portfolioApiRequest<{ ok: boolean; id?: string }>('/api/portfolio', {
    method: 'POST',
    requireAuth: true,
    body: { action: 'saveExperience', experience: payload, isNew },
  });

  return res.id || docId;
}

export async function deleteExperience(id: string): Promise<void> {
  const docId = sanitizeDocId(id);
  await portfolioApiRequest(`/api/portfolio?resource=experience&id=${encodeURIComponent(docId)}`, {
    method: 'DELETE',
    requireAuth: true,
  });
}

export async function saveBlogPost(post: BlogPostItem, isNew: boolean): Promise<string> {
  const validSlug = VALID_SLUG_REGEX.test(post.slug) ? post.slug : slugify(post.slug || post.title);
  const docId = sanitizeDocId(post.id || validSlug);

  const payload: BlogPostItem = {
    id: docId,
    title: clampString(post.title, FIELD_LIMITS.BLOG_TITLE),
    slug: validSlug.slice(0, FIELD_LIMITS.BLOG_SLUG),
    excerpt: clampString(post.excerpt, FIELD_LIMITS.BLOG_EXCERPT),
    content: clampString(post.content, FIELD_LIMITS.BLOG_CONTENT),
    category: clampString(post.category || 'Engineering', FIELD_LIMITS.BLOG_CATEGORY),
    readTime: clampString(post.readTime || '5 min read', FIELD_LIMITS.BLOG_READ_TIME),
    coverImage: validateUrlLength(post.coverImage, FIELD_LIMITS.PROJECT_IMAGE, 'Article cover image URL'),
    tags: clampList(post.tags, 8),
    published: Boolean(post.published),
    publishedDate: clampString(post.publishedDate || 'Dec 2026', FIELD_LIMITS.BLOG_DATE),
  };

  if (payload.title.length < 1 || payload.slug.length < 1) {
    throw new Error('Article title and slug are required.');
  }
  if (!VALID_SLUG_REGEX.test(payload.slug)) {
    throw new Error('Article slug may only contain lowercase letters, numbers, and hyphens.');
  }
  if (payload.excerpt.length < 10) {
    throw new Error('Article excerpt must be at least 10 characters.');
  }
  if (payload.content.length < 20) {
    throw new Error('Article content must be at least 20 characters.');
  }

  const res = await portfolioApiRequest<{ ok: boolean; id?: string }>('/api/portfolio', {
    method: 'POST',
    requireAuth: true,
    body: { action: 'saveBlogPost', post: payload, isNew },
  });

  return res.id || docId;
}

export async function deleteBlogPost(id: string): Promise<void> {
  const docId = sanitizeDocId(id);
  await portfolioApiRequest(`/api/portfolio?resource=post&id=${encodeURIComponent(docId)}`, {
    method: 'DELETE',
    requireAuth: true,
  });
}

export async function createContactMessageRecord(input: {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}): Promise<string> {
  const senderEmail = clampString(input.senderEmail, FIELD_LIMITS.CONTACT_EMAIL);
  if (!VALID_EMAIL_REGEX.test(senderEmail)) {
    throw new Error('Please provide a valid email address.');
  }

  const docId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `contactMessages/${docId}`;
  try {
    await setDoc(doc(db, 'contactMessages', docId), {
      senderName: clampString(input.senderName, FIELD_LIMITS.CONTACT_NAME),
      senderEmail,
      subject: clampString(input.subject, FIELD_LIMITS.CONTACT_SUBJECT),
      message: clampString(input.message, FIELD_LIMITS.CONTACT_MESSAGE),
      status: 'unread',
      emailNotified: false,
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchContactMessages(): Promise<ContactMessageItem[]> {
  const res = await portfolioApiRequest<{
    ok: boolean;
    messagesSupported?: boolean;
    messages?: ContactMessageItem[];
  }>('/api/portfolio?resource=messages', {
    method: 'GET',
    requireAuth: true,
  });

  if (res.messagesSupported) {
    return Array.isArray(res.messages) ? res.messages : [];
  }

  try {
    const snap = await getDocs(query(collection(db, 'contactMessages'), limit(50)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        senderName: String(d.senderName ?? ''),
        senderEmail: String(d.senderEmail ?? ''),
        subject: String(d.subject ?? ''),
        message: String(d.message ?? ''),
        status: (d.status as ContactStatus) || 'unread',
        emailNotified: Boolean(d.emailNotified),
        createdAtLabel: formatCreatedAt(d.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'contactMessages');
  }
}

export async function updateContactMessageStatus(
  id: string,
  status: ContactStatus,
  emailNotified: boolean
): Promise<void> {
  const docId = sanitizeDocId(id);
  const res = await portfolioApiRequest<{ ok: boolean; updated?: boolean }>('/api/portfolio', {
    method: 'PATCH',
    requireAuth: true,
    body: { id: docId, status, emailNotified },
  });

  if (res.updated) return;

  try {
    await updateDoc(doc(db, 'contactMessages', docId), { status, emailNotified });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${docId}`);
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  const docId = sanitizeDocId(id);
  const res = await portfolioApiRequest<{ ok: boolean; deleted?: boolean }>(
    `/api/portfolio?resource=message&id=${encodeURIComponent(docId)}`,
    {
      method: 'DELETE',
      requireAuth: true,
    }
  );

  if (res.deleted) return;

  try {
    await deleteDoc(doc(db, 'contactMessages', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `contactMessages/${docId}`);
  }
}

export interface UploadedMediaItem {
  fileName: string;
  url: string;
  kind: 'image' | 'pdf';
  sizeBytes?: number;
  modifiedAt?: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file contents.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

const ALLOWED_IMAGE_TYPES = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

function generateMediaId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
}

async function requestPresignStatus(
  pathname: string,
  idToken: string
): Promise<{ status: number; fallbackToExpress: boolean; error: string | null }> {
  try {
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        type: 'blob.generate-presigned-url',
        payload: { pathname, multipart: false },
      }),
    });
    const resType = res.headers.get('content-type') || '';
    if (resType.includes('application/json')) {
      const payload = (await res.json().catch(() => null)) as
        | { fallbackToExpress?: boolean; error?: string }
        | null;
      return {
        status: res.status,
        fallbackToExpress: res.status === 501 && payload?.fallbackToExpress === true,
        error: typeof payload?.error === 'string' && payload.error ? payload.error : null,
      };
    }
    return {
      status: res.status,
      fallbackToExpress: false,
      error: res.ok ? null : `Upload endpoint returned HTTP ${res.status}.`,
    };
  } catch (err) {
    return {
      status: 0,
      fallbackToExpress: false,
      error: err instanceof Error ? err.message : 'Network error reaching upload endpoint.',
    };
  }
}

export async function uploadAdminMedia(
  file: File,
  kind: 'image' | 'pdf'
): Promise<{ url: string; fileName: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in as admin before uploading files.');
  }
  if (!isAuthorizedAdminEmail(currentUser.email) || !currentUser.emailVerified) {
    throw new Error('Only the verified admin account can upload media.');
  }

  const maxBytes = kind === 'pdf' ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size === 0) {
    throw new Error('Selected file is empty.');
  }
  if (file.size > maxBytes) {
    throw new Error(`File exceeds ${kind === 'pdf' ? '10 MB' : '5 MB'} limit.`);
  }

  let ext = '.pdf';
  let contentType = 'application/pdf';
  if (kind === 'pdf') {
    const looksLikePdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!looksLikePdf) {
      throw new Error('Please choose a valid PDF file.');
    }
  } else {
    const mapped = ALLOWED_IMAGE_TYPES.get(file.type);
    if (!mapped) {
      throw new Error('Unsupported image format. Use JPG, PNG, WebP, or GIF.');
    }
    ext = mapped;
    contentType = file.type;
  }

  const folder = kind === 'pdf' ? 'pdfs' : 'images';
  const storedName = `${generateMediaId()}${ext}`;
  const pathname = `portfolio/${folder}/${storedName}`;
  let idToken = await currentUser.getIdToken();
  let blobErrorMessage: string | null = null;

  const attemptBlobUpload = async (token: string) =>
    uploadToVercelBlob(pathname, file, {
      access: 'public',
      contentType,
      handleUploadUrl: '/api/admin/upload',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

  // 1. Primary: Vercel Blob OIDC presigned upload
  try {
    const blob = await attemptBlobUpload(idToken);
    return { url: blob.url, fileName: storedName };
  } catch (err) {
    blobErrorMessage = err instanceof Error ? err.message : null;
  }

  let statusCheck = await requestPresignStatus(pathname, idToken);

  if (statusCheck.status === 401) {
    idToken = await currentUser.getIdToken(true);
    try {
      const blob = await attemptBlobUpload(idToken);
      return { url: blob.url, fileName: storedName };
    } catch (retryErr) {
      blobErrorMessage = retryErr instanceof Error ? retryErr.message : blobErrorMessage;
      statusCheck = await requestPresignStatus(pathname, idToken);
    }
  }

  // 2. Fallback: Express local disk upload when local dev signals 501 fallback
  if (statusCheck.fallbackToExpress) {
    const dataUrl = await readFileAsDataUrl(file);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        dataUrl,
        kind,
        fileName: file.name,
      }),
    });
    const resType = res.headers.get('content-type') || '';
    if (resType.includes('application/json')) {
      const payload = (await res.json().catch(() => null)) as
        | { ok?: boolean; url?: string; fileName?: string; error?: string }
        | null;
      if (res.ok && payload?.ok && payload.url && payload.fileName) {
        return { url: payload.url, fileName: payload.fileName };
      }
      if (payload?.error) {
        throw new Error(payload.error);
      }
    }
    throw new Error(`Local upload failed (HTTP ${res.status}).`);
  }

  if (statusCheck.error) {
    throw new Error(statusCheck.error);
  }

  throw new Error(
    blobErrorMessage && !blobErrorMessage.includes('Unexpected token')
      ? blobErrorMessage
      : 'Vercel Blob upload failed. Check Vercel → Storage → Blob connection and try again.'
  );
}

export async function listAdminUploads(): Promise<UploadedMediaItem[]> {
  const currentUser = auth.currentUser;
  if (!currentUser) return [];

  const fetchList = async (forceRefresh: boolean) => {
    const idToken = await currentUser.getIdToken(forceRefresh);
    return fetch('/api/admin/uploads', {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
  };

  try {
    let res = await fetchList(false);
    if (res.status === 401) {
      res = await fetchList(true);
    }
    const resType = res.headers.get('content-type') || '';
    if (res.ok && resType.includes('application/json')) {
      const payload = (await res.json().catch(() => null)) as
        | { ok?: boolean; items?: UploadedMediaItem[] }
        | null;
      if (payload?.ok && Array.isArray(payload.items)) {
        return payload.items;
      }
    }
  } catch {
    // Endpoint unavailable or not configured yet
  }

  return [];
}
