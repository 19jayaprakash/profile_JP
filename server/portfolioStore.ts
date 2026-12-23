import fs from 'fs';
import path from 'path';
import type { IncomingMessage } from 'http';
import { get as getBlob, put as putBlob } from '@vercel/blob';
import { Db, MongoClient } from 'mongodb';
import {
  DEFAULT_BLOG_POSTS,
  DEFAULT_EXPERIENCES,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
} from '../src/data/defaultPortfolio';
import {
  BlogPostItem,
  ContactMessageItem,
  ContactStatus,
  ExperienceItem,
  FIELD_LIMITS,
  ProfileData,
  ProjectCategory,
  ProjectItem,
  VALID_EMAIL_REGEX,
  VALID_SLUG_REGEX,
} from '../src/types/portfolio';

export type StorageMode = 'mongodb' | 'vercel-blob' | 'local-file';

export const ADMIN_EMAIL = 'jayaprakash.r024@gmail.com';

const BLOB_STATE_PATH = 'cms/portfolio-state.json';
const LOCAL_DB_DIR = path.resolve(process.cwd(), '.local-db');
const LOCAL_DB_FILE = path.resolve(LOCAL_DB_DIR, 'portfolio-db.json');
const DANGEROUS_SCHEME_RE = /^(javascript|data|vbscript):/i;

const VALID_PROJECT_CATEGORIES = new Set<ProjectCategory>([
  'Full Stack',
  'AI & Automation',
  'Frontend',
  'Architecture',
]);

const VALID_CONTACT_STATUSES = new Set<ContactStatus>(['unread', 'replied', 'archived']);

interface StoredContactDoc {
  _id: string;
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: ContactStatus;
  emailNotified: boolean;
  createdAt: string;
}

interface CmsState {
  initialized: boolean;
  updatedAt: string;
  profile: ProfileData;
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  posts: BlogPostItem[];
}

interface LocalDbFileState extends CmsState {
  contactMessages: StoredContactDoc[];
}

type MongoProfileDoc = ProfileData & {
  _id: string;
  updatedAt: string;
  updatedBy?: string;
};

type MongoProjectDoc = ProjectItem & {
  _id: string;
  updatedAt: string;
  createdAt?: string;
  authorId?: string;
};

type MongoExperienceDoc = ExperienceItem & {
  _id: string;
  updatedAt: string;
  createdAt?: string;
  authorId?: string;
};

type MongoPostDoc = BlogPostItem & {
  _id: string;
  updatedAt: string;
  createdAt?: string;
  authorId?: string;
};

declare global {
  var __jpMongoClientPromise: Promise<MongoClient> | undefined;
  var __jpMongoIndexesReady: Promise<void> | undefined;
}

export class HttpApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStorageMode(): StorageMode {
  if (process.env.MONGODB_URI && process.env.MONGODB_URI.trim()) {
    return 'mongodb';
  }
  if (
    (process.env.BLOB_STORE_ID && process.env.BLOB_STORE_ID.trim()) ||
    (process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim())
  ) {
    return 'vercel-blob';
  }
  return 'local-file';
}

function getFirebaseApiKey(): string | null {
  if (process.env.FIREBASE_WEB_API_KEY && process.env.FIREBASE_WEB_API_KEY.trim()) {
    return process.env.FIREBASE_WEB_API_KEY.trim();
  }
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(cfgPath, 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: unknown };
    return typeof parsed.apiKey === 'string' && parsed.apiKey.trim()
      ? parsed.apiKey.trim()
      : null;
  } catch {
    return null;
  }
}

export async function verifyAdminAuthHeader(
  req: IncomingMessage
): Promise<{ uid: string; email: string }> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new HttpApiError(401, 'Missing Authorization bearer token.');
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    throw new HttpApiError(401, 'Invalid authentication token.');
  }

  const apiKey = getFirebaseApiKey();
  if (!apiKey) {
    throw new HttpApiError(500, 'Firebase configuration unavailable.');
  }

  let lookupRes: Response;
  try {
    lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
  } catch {
    throw new HttpApiError(502, 'Unable to reach Firebase token verification service.');
  }

  if (!lookupRes.ok) {
    throw new HttpApiError(401, 'Authentication token rejected or expired.');
  }

  const data = (await lookupRes.json()) as {
    users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
  };
  const user = data.users?.[0];
  if (!user || !user.localId || !user.email) {
    throw new HttpApiError(401, 'Unable to resolve authenticated user.');
  }
  if (user.email.toLowerCase() !== ADMIN_EMAIL || user.emailVerified !== true) {
    throw new HttpApiError(
      403,
      'Only the verified portfolio owner account can modify CMS data.'
    );
  }
  return { uid: user.localId, email: user.email };
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function clampStringArray(val: unknown, maxItems: number, maxItemLen = 120): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim().slice(0, maxItemLen) : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

function validateSafeUrl(val: unknown, maxLen: number, label: string): string {
  const trimmed = typeof val === 'string' ? val.trim() : '';
  if (trimmed.length > maxLen) {
    throw new HttpApiError(
      400,
      `${label} must be ${maxLen} characters or fewer (currently ${trimmed.length}).`
    );
  }
  if (trimmed && DANGEROUS_SCHEME_RE.test(trimmed)) {
    throw new HttpApiError(400, `${label} contains a disallowed URL scheme.`);
  }
  return trimmed;
}

export function sanitizeDocId(input: unknown): string {
  const raw = typeof input === 'string' ? input : '';
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96);
  return cleaned || `item-${Date.now()}`;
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

function normalizeProfile(raw: Record<string, unknown>, strict = true): ProfileData {
  const profile: ProfileData = {
    name: clampString(raw.name ?? (strict ? '' : DEFAULT_PROFILE.name), FIELD_LIMITS.PROFILE_NAME),
    role: clampString(raw.role ?? (strict ? '' : DEFAULT_PROFILE.role), FIELD_LIMITS.PROFILE_ROLE),
    location: clampString(
      raw.location ?? (strict ? '' : DEFAULT_PROFILE.location),
      FIELD_LIMITS.PROFILE_LOCATION
    ),
    email: clampString(raw.email ?? (strict ? '' : DEFAULT_PROFILE.email), FIELD_LIMITS.PROFILE_EMAIL),
    phone: clampString(raw.phone ?? (strict ? '' : DEFAULT_PROFILE.phone), FIELD_LIMITS.PROFILE_PHONE),
    linkedinUrl: validateSafeUrl(
      raw.linkedinUrl ?? (strict ? '' : DEFAULT_PROFILE.linkedinUrl),
      FIELD_LIMITS.PROFILE_URL,
      'LinkedIn URL'
    ),
    githubUrl: validateSafeUrl(
      raw.githubUrl ?? (strict ? '' : DEFAULT_PROFILE.githubUrl),
      FIELD_LIMITS.PROFILE_URL,
      'GitHub URL'
    ),
    portfolioUrl: validateSafeUrl(
      raw.portfolioUrl ?? '',
      FIELD_LIMITS.PROFILE_URL,
      'Portfolio URL'
    ),
    twitterUrl: validateSafeUrl(
      raw.twitterUrl ?? '',
      FIELD_LIMITS.PROFILE_URL,
      'X / Twitter URL'
    ),
    instagramUrl: validateSafeUrl(
      raw.instagramUrl ?? '',
      FIELD_LIMITS.PROFILE_URL,
      'Instagram URL'
    ),
    summary: clampString(
      raw.summary ?? (strict ? '' : DEFAULT_PROFILE.summary),
      FIELD_LIMITS.PROFILE_SUMMARY
    ),
    resumeUrl: validateSafeUrl(
      raw.resumeUrl ?? (strict ? '' : DEFAULT_PROFILE.resumeUrl),
      FIELD_LIMITS.PROFILE_RESUME_URL,
      'Resume PDF URL'
    ),
    heroImageUrl: validateSafeUrl(
      raw.heroImageUrl ?? (strict ? '' : DEFAULT_PROFILE.heroImageUrl),
      FIELD_LIMITS.PROFILE_IMAGE_URL,
      'Hero image URL'
    ),
    bioImageUrl: validateSafeUrl(
      raw.bioImageUrl ?? (strict ? '' : DEFAULT_PROFILE.bioImageUrl),
      FIELD_LIMITS.PROFILE_IMAGE_URL,
      'Bio image URL'
    ),
    heroFirstWord: clampString(raw.heroFirstWord ?? '', FIELD_LIMITS.PROFILE_HERO_WORD),
    heroSecondWord: clampString(raw.heroSecondWord ?? '', FIELD_LIMITS.PROFILE_HERO_WORD),
    heroTagline: clampString(raw.heroTagline ?? '', FIELD_LIMITS.PROFILE_HERO_TAGLINE),
    heroDesc: clampString(raw.heroDesc ?? '', FIELD_LIMITS.PROFILE_HERO_DESC),
    statementText: clampString(raw.statementText ?? '', FIELD_LIMITS.PROFILE_STATEMENT),
    manifestoText: clampString(raw.manifestoText ?? '', FIELD_LIMITS.PROFILE_MANIFESTO),
    footerCtaTitle: clampString(raw.footerCtaTitle ?? '', FIELD_LIMITS.PROFILE_FOOTER_TEXT),
    footerRemoteLabel: clampString(raw.footerRemoteLabel ?? '', FIELD_LIMITS.PROFILE_FOOTER_TEXT),
    stackMarquee: clampStringArray(raw.stackMarquee ?? (strict ? [] : DEFAULT_PROFILE.stackMarquee), 25),
    availability: clampString(
      raw.availability ?? (strict ? '' : DEFAULT_PROFILE.availability),
      FIELD_LIMITS.PROFILE_AVAILABILITY
    ),
    skillsFrontend: clampStringArray(
      raw.skillsFrontend ?? (strict ? [] : DEFAULT_PROFILE.skillsFrontend),
      20
    ),
    skillsTools: clampStringArray(
      raw.skillsTools ?? (strict ? [] : DEFAULT_PROFILE.skillsTools),
      20
    ),
    skillsDesign: clampStringArray(
      raw.skillsDesign ?? (strict ? [] : DEFAULT_PROFILE.skillsDesign),
      10
    ),
    languages: clampStringArray(
      raw.languages ?? (strict ? [] : DEFAULT_PROFILE.languages),
      10
    ),
    educationDegree: clampString(
      raw.educationDegree ?? (strict ? '' : DEFAULT_PROFILE.educationDegree),
      120
    ),
    educationInstitution: clampString(
      raw.educationInstitution ?? (strict ? '' : DEFAULT_PROFILE.educationInstitution),
      150
    ),
    educationPeriod: clampString(
      raw.educationPeriod ?? (strict ? '' : DEFAULT_PROFILE.educationPeriod),
      60
    ),
    educationCgpa: clampString(
      raw.educationCgpa ?? (strict ? '' : DEFAULT_PROFILE.educationCgpa),
      30
    ),
    isPublic: raw.isPublic !== false,
  };

  if (strict) {
    if (profile.name.length < 1 || profile.role.length < 1 || profile.location.length < 1) {
      throw new HttpApiError(400, 'Name, role, and location are required.');
    }
    if (profile.email.length < 3 || profile.phone.length < 3) {
      throw new HttpApiError(400, 'Public email and phone must be at least 3 characters.');
    }
    if (profile.availability.length < 1) {
      throw new HttpApiError(400, 'Availability banner is required.');
    }
    if (profile.summary.length < 10) {
      throw new HttpApiError(400, 'Profile summary must be at least 10 characters.');
    }
    if (
      profile.educationDegree.length < 1 ||
      profile.educationInstitution.length < 1 ||
      profile.educationPeriod.length < 1 ||
      profile.educationCgpa.length < 1
    ) {
      throw new HttpApiError(
        400,
        'All education fields (degree, institution, period, CGPA) are required.'
      );
    }
    if (
      profile.skillsFrontend.length < 1 ||
      profile.skillsTools.length < 1 ||
      profile.skillsDesign.length < 1 ||
      profile.languages.length < 1
    ) {
      throw new HttpApiError(400, 'Include at least one entry in each skill and language list.');
    }
  }

  return profile;
}

function normalizeProject(raw: Record<string, unknown>, strict = true): ProjectItem {
  const title = clampString(raw.title, FIELD_LIMITS.PROJECT_TITLE);
  const subtitle = clampString(raw.subtitle, FIELD_LIMITS.PROJECT_SUBTITLE);
  const summary = clampString(raw.summary, FIELD_LIMITS.PROJECT_SUMMARY);
  const categoryRaw = typeof raw.category === 'string' ? raw.category : 'Full Stack';
  const category = VALID_PROJECT_CATEGORIES.has(categoryRaw as ProjectCategory)
    ? (categoryRaw as ProjectCategory)
    : strict
      ? null
      : 'Full Stack';

  if (strict) {
    if (title.length < 1 || subtitle.length < 1) {
      throw new HttpApiError(400, 'Project title and subtitle are required.');
    }
    if (summary.length < 10) {
      throw new HttpApiError(400, 'Project summary must be at least 10 characters.');
    }
    if (!category) {
      throw new HttpApiError(400, 'Please choose a valid project category.');
    }
  }

  const techStack = clampStringArray(raw.techStack, 15);
  if (strict && techStack.length < 1) {
    throw new HttpApiError(400, 'Include at least one technology in the tech stack.');
  }

  const id = sanitizeDocId(raw.id || title);

  return {
    id,
    title,
    subtitle,
    summary,
    highlights: clampStringArray(raw.highlights, 10, 120),
    techStack: techStack.length ? techStack : ['TypeScript'],
    category: category || 'Full Stack',
    impactMetric: clampString(raw.impactMetric, FIELD_LIMITS.PROJECT_IMPACT),
    imageUrl: validateSafeUrl(raw.imageUrl ?? '', FIELD_LIMITS.PROJECT_IMAGE, 'Project image URL'),
    liveUrl: validateSafeUrl(raw.liveUrl ?? '', FIELD_LIMITS.PROJECT_URL, 'Live URL'),
    repoUrl: validateSafeUrl(raw.repoUrl ?? '', FIELD_LIMITS.PROJECT_URL, 'Repository URL'),
    featured: Boolean(raw.featured),
    published: raw.published !== false,
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
  };
}

function normalizeExperience(raw: Record<string, unknown>, strict = true): ExperienceItem {
  const role = clampString(raw.role, FIELD_LIMITS.EXPERIENCE_ROLE);
  const company = clampString(raw.company, FIELD_LIMITS.EXPERIENCE_COMPANY);
  const period = clampString(raw.period, FIELD_LIMITS.EXPERIENCE_PERIOD);
  const highlights = clampStringArray(raw.highlights, 12, 120);

  if (strict) {
    if (role.length < 1 || company.length < 1 || period.length < 1) {
      throw new HttpApiError(400, 'Role, company, and period are required.');
    }
    if (highlights.length < 1) {
      throw new HttpApiError(400, 'Include at least one experience highlight.');
    }
  }

  const id = sanitizeDocId(raw.id || `${company}-${role}`);

  return {
    id,
    role,
    company,
    location: clampString(raw.location ?? '', 80),
    period,
    summary: clampString(raw.summary ?? '', FIELD_LIMITS.EXPERIENCE_SUMMARY),
    highlights: highlights.length ? highlights : ['Software Engineering'],
    techStack: clampStringArray(raw.techStack, 15),
    published: raw.published !== false,
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
  };
}

function normalizeBlogPost(raw: Record<string, unknown>, strict = true): BlogPostItem {
  const title = clampString(raw.title, FIELD_LIMITS.BLOG_TITLE);
  const rawSlug = clampString(raw.slug, FIELD_LIMITS.BLOG_SLUG);
  const slug = VALID_SLUG_REGEX.test(rawSlug) ? rawSlug : slugify(rawSlug || title);
  const excerpt = clampString(raw.excerpt, FIELD_LIMITS.BLOG_EXCERPT);
  const content = clampString(raw.content, FIELD_LIMITS.BLOG_CONTENT);

  if (strict) {
    if (title.length < 1 || slug.length < 1) {
      throw new HttpApiError(400, 'Article title and slug are required.');
    }
    if (!VALID_SLUG_REGEX.test(slug)) {
      throw new HttpApiError(
        400,
        'Article slug may only contain lowercase letters, numbers, and hyphens.'
      );
    }
    if (excerpt.length < 10) {
      throw new HttpApiError(400, 'Article excerpt must be at least 10 characters.');
    }
    if (content.length < 20) {
      throw new HttpApiError(400, 'Article content must be at least 20 characters.');
    }
  }

  const id = sanitizeDocId(raw.id || slug);

  return {
    id,
    title,
    slug,
    excerpt,
    content,
    category: clampString(raw.category || 'Engineering', FIELD_LIMITS.BLOG_CATEGORY),
    readTime: clampString(raw.readTime || '5 min read', FIELD_LIMITS.BLOG_READ_TIME),
    coverImage: validateSafeUrl(
      raw.coverImage ?? '',
      FIELD_LIMITS.PROJECT_IMAGE,
      'Article cover image URL'
    ),
    tags: clampStringArray(raw.tags, 8),
    published: raw.published !== false,
    publishedDate: clampString(raw.publishedDate || 'Dec 2026', FIELD_LIMITS.BLOG_DATE),
  };
}

function formatIsoDateLabel(iso?: string): string {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function createDefaultCmsState(initialized: boolean): CmsState {
  return {
    initialized,
    updatedAt: new Date().toISOString(),
    profile: { ...DEFAULT_PROFILE },
    projects: DEFAULT_PROJECTS.map((p) => ({ ...p })),
    experiences: DEFAULT_EXPERIENCES.map((e) => ({ ...e })),
    posts: DEFAULT_BLOG_POSTS.map((p) => ({ ...p })),
  };
}

// ============================================================================
// MONGODB DRIVER BACKEND
// ============================================================================

async function getMongoDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new HttpApiError(500, 'MONGODB_URI is not configured.');
  }

  if (!globalThis.__jpMongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
    });
    globalThis.__jpMongoClientPromise = client.connect().catch((err) => {
      globalThis.__jpMongoClientPromise = undefined;
      const rawMsg = err instanceof Error ? err.message : String(err || 'MongoDB connection failed.');
      throw new HttpApiError(
        500,
        `MongoDB connection error: ${rawMsg}. Verify MONGODB_URI (remove any < > brackets around the password) and MongoDB Atlas Network Access (allow 0.0.0.0/0).`
      );
    });
  }

  const client = await globalThis.__jpMongoClientPromise;
  const dbName = process.env.MONGODB_DB_NAME?.trim() || 'portfolio_jp';
  const db = client.db(dbName);

  if (!globalThis.__jpMongoIndexesReady) {
    globalThis.__jpMongoIndexesReady = Promise.all([
      db.collection('portfolio_projects').createIndex({ sortOrder: 1 }),
      db.collection('portfolio_experiences').createIndex({ sortOrder: 1 }),
      db.collection('portfolio_posts').createIndex({ updatedAt: -1 }),
      db.collection('contact_messages').createIndex({ createdAt: -1 }),
    ])
      .then(() => undefined)
      .catch(() => {
        globalThis.__jpMongoIndexesReady = undefined;
      });
  }
  await globalThis.__jpMongoIndexesReady;
  return db;
}

async function seedMongoDefaultsIfNeeded(db: Db, forceDefaults: boolean, uid = 'system'): Promise<void> {
  const profileCol = db.collection<MongoProfileDoc>('portfolio_profile');
  const projectsCol = db.collection<MongoProjectDoc>('portfolio_projects');
  const expCol = db.collection<MongoExperienceDoc>('portfolio_experiences');
  const postsCol = db.collection<MongoPostDoc>('portfolio_posts');

  const now = new Date().toISOString();

  const [existingProfile, projCount, expCount, postCount] = await Promise.all([
    profileCol.findOne({ _id: 'main' }),
    projectsCol.countDocuments(),
    expCol.countDocuments(),
    postsCol.countDocuments(),
  ]);

  if (forceDefaults || !existingProfile) {
    await profileCol.updateOne(
      { _id: 'main' },
      { $set: { ...DEFAULT_PROFILE, _id: 'main', updatedAt: now, updatedBy: uid } },
      { upsert: true }
    );
  }

  if (forceDefaults || projCount === 0) {
    for (const p of DEFAULT_PROJECTS) {
      const id = sanitizeDocId(p.id);
      await projectsCol.updateOne(
        { _id: id },
        {
          $set: { ...p, id, _id: id, updatedAt: now, authorId: uid },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true }
      );
    }
  }

  if (forceDefaults || expCount === 0) {
    for (const exp of DEFAULT_EXPERIENCES) {
      const id = sanitizeDocId(exp.id);
      await expCol.updateOne(
        { _id: id },
        {
          $set: { ...exp, id, _id: id, updatedAt: now, authorId: uid },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true }
      );
    }
  }

  if (forceDefaults || postCount === 0) {
    for (const post of DEFAULT_BLOG_POSTS) {
      const id = sanitizeDocId(post.id);
      await postsCol.updateOne(
        { _id: id },
        {
          $set: { ...post, id, _id: id, updatedAt: now, authorId: uid },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true }
      );
    }
  }
}

async function readMongoState(): Promise<CmsState> {
  const db = await getMongoDb();
  const profileCol = db.collection<MongoProfileDoc>('portfolio_profile');
  const projectsCol = db.collection<MongoProjectDoc>('portfolio_projects');
  const expCol = db.collection<MongoExperienceDoc>('portfolio_experiences');
  const postsCol = db.collection<MongoPostDoc>('portfolio_posts');

  let [profileDoc, projDocs, expDocs, postDocs] = await Promise.all([
    profileCol.findOne({ _id: 'main' }),
    projectsCol.find({}).sort({ sortOrder: 1 }).limit(100).toArray(),
    expCol.find({}).sort({ sortOrder: 1 }).limit(50).toArray(),
    postsCol.find({}).sort({ updatedAt: -1 }).limit(100).toArray(),
  ]);

  let initialized = Boolean(
    profileDoc || projDocs.length > 0 || expDocs.length > 0 || postDocs.length > 0
  );

  if (!initialized) {
    await seedMongoDefaultsIfNeeded(db, true, 'auto-seed');
    [profileDoc, projDocs, expDocs, postDocs] = await Promise.all([
      profileCol.findOne({ _id: 'main' }),
      projectsCol.find({}).sort({ sortOrder: 1 }).limit(100).toArray(),
      expCol.find({}).sort({ sortOrder: 1 }).limit(50).toArray(),
      postsCol.find({}).sort({ updatedAt: -1 }).limit(100).toArray(),
    ]);
    initialized = true;
  }

  return {
    initialized,
    updatedAt: profileDoc?.updatedAt || new Date().toISOString(),
    profile: profileDoc
      ? normalizeProfile(profileDoc as unknown as Record<string, unknown>, false)
      : { ...DEFAULT_PROFILE },
    projects: projDocs.map((d) =>
      normalizeProject({ ...(d as unknown as Record<string, unknown>), id: d._id }, false)
    ),
    experiences: expDocs.map((d) =>
      normalizeExperience({ ...(d as unknown as Record<string, unknown>), id: d._id }, false)
    ),
    posts: postDocs.map((d) =>
      normalizeBlogPost({ ...(d as unknown as Record<string, unknown>), id: d._id }, false)
    ),
  };
}

// ============================================================================
// VERCEL BLOB JSON BACKEND (PUBLIC PORTFOLIO DATA ONLY — NEVER CONTACT PII)
// ============================================================================

async function readBlobState(): Promise<CmsState> {
  try {
    const result = await getBlob(BLOB_STATE_PATH, { access: 'public', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return createDefaultCmsState(false);
    }
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text) as Partial<CmsState>;
    return {
      initialized: parsed.initialized !== false,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      profile: parsed.profile
        ? normalizeProfile(parsed.profile as unknown as Record<string, unknown>, false)
        : { ...DEFAULT_PROFILE },
      projects: Array.isArray(parsed.projects)
        ? parsed.projects.map((p) =>
            normalizeProject(p as unknown as Record<string, unknown>, false)
          )
        : DEFAULT_PROJECTS.map((p) => ({ ...p })),
      experiences: Array.isArray(parsed.experiences)
        ? parsed.experiences.map((e) =>
            normalizeExperience(e as unknown as Record<string, unknown>, false)
          )
        : DEFAULT_EXPERIENCES.map((e) => ({ ...e })),
      posts: Array.isArray(parsed.posts)
        ? parsed.posts.map((p) =>
            normalizeBlogPost(p as unknown as Record<string, unknown>, false)
          )
        : DEFAULT_BLOG_POSTS.map((p) => ({ ...p })),
    };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const msg = err instanceof Error ? err.message : '';
    if (name === 'BlobNotFoundError' || msg.toLowerCase().includes('not found')) {
      return createDefaultCmsState(false);
    }
    throw err;
  }
}

async function writeBlobState(state: CmsState): Promise<void> {
  const cleanState: CmsState = {
    initialized: true,
    updatedAt: new Date().toISOString(),
    profile: state.profile,
    projects: state.projects,
    experiences: state.experiences,
    posts: state.posts,
  };
  await putBlob(BLOB_STATE_PATH, JSON.stringify(cleanState, null, 2), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 0,
  });
}

// ============================================================================
// LOCAL FILE BACKEND (LOCAL DEV SERVER ONLY)
// ============================================================================

function ensureLocalDbDir(): void {
  if (!fs.existsSync(LOCAL_DB_DIR)) {
    fs.mkdirSync(LOCAL_DB_DIR, { recursive: true });
  }
}

function readLocalDbFile(): LocalDbFileState {
  ensureLocalDbDir();
  if (!LOCAL_DB_FILE.startsWith(LOCAL_DB_DIR + path.sep)) {
    throw new HttpApiError(500, 'Invalid local storage path.');
  }
  if (!fs.existsSync(LOCAL_DB_FILE)) {
    return {
      ...createDefaultCmsState(false),
      contactMessages: [],
    };
  }
  const raw = fs.readFileSync(LOCAL_DB_FILE, 'utf8');
  const parsed = JSON.parse(raw) as Partial<LocalDbFileState>;
  return {
    initialized: Boolean(parsed.initialized),
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    profile: parsed.profile
      ? normalizeProfile(parsed.profile as unknown as Record<string, unknown>, false)
      : { ...DEFAULT_PROFILE },
    projects: Array.isArray(parsed.projects)
      ? parsed.projects.map((p) => normalizeProject(p as unknown as Record<string, unknown>, false))
      : DEFAULT_PROJECTS.map((p) => ({ ...p })),
    experiences: Array.isArray(parsed.experiences)
      ? parsed.experiences.map((e) =>
          normalizeExperience(e as unknown as Record<string, unknown>, false)
        )
      : DEFAULT_EXPERIENCES.map((e) => ({ ...e })),
    posts: Array.isArray(parsed.posts)
      ? parsed.posts.map((p) => normalizeBlogPost(p as unknown as Record<string, unknown>, false))
      : DEFAULT_BLOG_POSTS.map((p) => ({ ...p })),
    contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
  };
}

function writeLocalDbFile(state: LocalDbFileState): void {
  ensureLocalDbDir();
  if (!LOCAL_DB_FILE.startsWith(LOCAL_DB_DIR + path.sep)) {
    throw new HttpApiError(500, 'Invalid local storage path.');
  }
  const tmpFile = `${LOCAL_DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, LOCAL_DB_FILE);
}

// ============================================================================
// UNIFIED PORTFOLIO CRUD OPERATIONS
// ============================================================================

export async function getPortfolioSnapshot(includeDrafts: boolean): Promise<{
  storageMode: StorageMode;
  hasCloudData: boolean;
  profile: ProfileData;
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  posts: BlogPostItem[];
}> {
  const storageMode = getStorageMode();
  let state: CmsState;

  if (storageMode === 'mongodb') {
    state = await readMongoState();
  } else if (storageMode === 'vercel-blob') {
    state = await readBlobState();
  } else {
    state = readLocalDbFile();
  }

  const projects = [...state.projects]
    .filter((p) => includeDrafts || p.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const experiences = [...state.experiences]
    .filter((e) => includeDrafts || e.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const posts = [...state.posts].filter((p) => includeDrafts || p.published);

  return {
    storageMode,
    hasCloudData: state.initialized,
    profile: state.profile,
    projects,
    experiences,
    posts,
  };
}

export async function seedPortfolioDefaults(uid: string): Promise<{ storageMode: StorageMode }> {
  const storageMode = getStorageMode();
  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await seedMongoDefaultsIfNeeded(db, true, uid);
    return { storageMode };
  }

  if (storageMode === 'vercel-blob') {
    await writeBlobState(createDefaultCmsState(true));
    return { storageMode };
  }

  const current = readLocalDbFile();
  writeLocalDbFile({
    ...createDefaultCmsState(true),
    contactMessages: current.contactMessages,
  });
  return { storageMode };
}

export async function saveProfileData(
  raw: unknown,
  uid: string
): Promise<{ storageMode: StorageMode }> {
  if (!raw || typeof raw !== 'object') {
    throw new HttpApiError(400, 'Invalid profile payload.');
  }
  const profile = normalizeProfile(raw as Record<string, unknown>, true);
  const storageMode = getStorageMode();
  const now = new Date().toISOString();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await seedMongoDefaultsIfNeeded(db, false, uid);
    await db
      .collection<MongoProfileDoc>('portfolio_profile')
      .updateOne(
        { _id: 'main' },
        { $set: { ...profile, _id: 'main', updatedAt: now, updatedBy: uid } },
        { upsert: true }
      );
    return { storageMode };
  }

  if (storageMode === 'vercel-blob') {
    const state = await readBlobState();
    await writeBlobState({ ...state, initialized: true, profile });
    return { storageMode };
  }

  const localState = readLocalDbFile();
  writeLocalDbFile({ ...localState, initialized: true, updatedAt: now, profile });
  return { storageMode };
}

export async function saveProjectItem(
  raw: unknown,
  uid: string
): Promise<{ id: string; storageMode: StorageMode }> {
  if (!raw || typeof raw !== 'object') {
    throw new HttpApiError(400, 'Invalid project payload.');
  }
  const project = normalizeProject(raw as Record<string, unknown>, true);
  const storageMode = getStorageMode();
  const now = new Date().toISOString();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await seedMongoDefaultsIfNeeded(db, false, uid);
    await db.collection<MongoProjectDoc>('portfolio_projects').updateOne(
      { _id: project.id },
      {
        $set: { ...project, _id: project.id, updatedAt: now, authorId: uid },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
    return { id: project.id, storageMode };
  }

  if (storageMode === 'vercel-blob') {
    const state = await readBlobState();
    const idx = state.projects.findIndex((p) => p.id === project.id);
    const nextProjects =
      idx >= 0
        ? state.projects.map((p, i) => (i === idx ? project : p))
        : [...state.projects, project];
    await writeBlobState({ ...state, initialized: true, projects: nextProjects });
    return { id: project.id, storageMode };
  }

  const localState = readLocalDbFile();
  const idx = localState.projects.findIndex((p) => p.id === project.id);
  const nextProjects =
    idx >= 0
      ? localState.projects.map((p, i) => (i === idx ? project : p))
      : [...localState.projects, project];
  writeLocalDbFile({ ...localState, initialized: true, updatedAt: now, projects: nextProjects });
  return { id: project.id, storageMode };
}

export async function deleteProjectItem(
  rawId: unknown,
  uid: string
): Promise<{ storageMode: StorageMode }> {
  const id = sanitizeDocId(rawId);
  const storageMode = getStorageMode();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await seedMongoDefaultsIfNeeded(db, false, uid);
    await db.collection<MongoProjectDoc>('portfolio_projects').deleteOne({ _id: id });
    return { storageMode };
  }

  if (storageMode === 'vercel-blob') {
    const state = await readBlobState();
    await writeBlobState({
      ...state,
      initialized: true,
      projects: state.projects.filter((p) => p.id !== id),
    });
    return { storageMode };
  }

  const localState = readLocalDbFile();
  writeLocalDbFile({
    ...localState,
    initialized: true,
    updatedAt: new Date().toISOString(),
    projects: localState.projects.filter((p) => p.id !== id),
  });
  return { storageMode };
}

export async function saveExperienceItem(
  raw: unknown,
  uid: string
): Promise<{ id: string; storageMode: StorageMode }> {
  if (!raw || typeof raw !== 'object') {
    throw new HttpApiError(400, 'Invalid experience payload.');
  }
  const exp = normalizeExperience(raw as Record<string, unknown>, true);
  const storageMode = getStorageMode();
  const now = new Date().toISOString();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await seedMongoDefaultsIfNeeded(db, false, uid);
    await db.collection<MongoExperienceDoc>('portfolio_experiences').updateOne(
      { _id: exp.id },
      {
        $set: { ...exp, _id: exp.id, updatedAt: now, authorId: uid },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
    return { id: exp.id, storageMode };
  }

  if (storageMode === 'vercel-blob') {
    const state = await readBlobState();
    const idx = state.experiences.findIndex((e) => e.id === exp.id);
    const nextExps =
      idx >= 0
        ? state.experiences.map((e, i) => (i === idx ? exp : e))
        : [...state.experiences, exp];
    await writeBlobState({ ...state, initialized: true, experiences: nextExps });
    return { id: exp.id, storageMode };
  }

  const localState = readLocalDbFile();
  const idx = localState.experiences.findIndex((e) => e.id === exp.id);
  const nextExps =
    idx >= 0
      ? localState.experiences.map((e, i) => (i === idx ? exp : e))
      : [...localState.experiences, exp];
  writeLocalDbFile({ ...localState, initialized: true, updatedAt: now, experiences: nextExps });
  return { id: exp.id, storageMode };
}

export async function deleteExperienceItem(
  rawId: unknown,
  uid: string
): Promise<{ storageMode: StorageMode }> {
  const id = sanitizeDocId(rawId);
  const storageMode = getStorageMode();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await seedMongoDefaultsIfNeeded(db, false, uid);
    await db.collection<MongoExperienceDoc>('portfolio_experiences').deleteOne({ _id: id });
    return { storageMode };
  }

  if (storageMode === 'vercel-blob') {
    const state = await readBlobState();
    await writeBlobState({
      ...state,
      initialized: true,
      experiences: state.experiences.filter((e) => e.id !== id),
    });
    return { storageMode };
  }

  const localState = readLocalDbFile();
  writeLocalDbFile({
    ...localState,
    initialized: true,
    updatedAt: new Date().toISOString(),
    experiences: localState.experiences.filter((e) => e.id !== id),
  });
  return { storageMode };
}

export async function saveBlogPostItem(
  raw: unknown,
  uid: string
): Promise<{ id: string; storageMode: StorageMode }> {
  if (!raw || typeof raw !== 'object') {
    throw new HttpApiError(400, 'Invalid blog post payload.');
  }
  const post = normalizeBlogPost(raw as Record<string, unknown>, true);
  const storageMode = getStorageMode();
  const now = new Date().toISOString();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await seedMongoDefaultsIfNeeded(db, false, uid);
    await db.collection<MongoPostDoc>('portfolio_posts').updateOne(
      { _id: post.id },
      {
        $set: { ...post, _id: post.id, updatedAt: now, authorId: uid },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
    return { id: post.id, storageMode };
  }

  if (storageMode === 'vercel-blob') {
    const state = await readBlobState();
    const idx = state.posts.findIndex((p) => p.id === post.id);
    const nextPosts =
      idx >= 0 ? state.posts.map((p, i) => (i === idx ? post : p)) : [post, ...state.posts];
    await writeBlobState({ ...state, initialized: true, posts: nextPosts });
    return { id: post.id, storageMode };
  }

  const localState = readLocalDbFile();
  const idx = localState.posts.findIndex((p) => p.id === post.id);
  const nextPosts =
    idx >= 0 ? localState.posts.map((p, i) => (i === idx ? post : p)) : [post, ...localState.posts];
  writeLocalDbFile({ ...localState, initialized: true, updatedAt: now, posts: nextPosts });
  return { id: post.id, storageMode };
}

export async function deleteBlogPostItem(
  rawId: unknown,
  uid: string
): Promise<{ storageMode: StorageMode }> {
  const id = sanitizeDocId(rawId);
  const storageMode = getStorageMode();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await seedMongoDefaultsIfNeeded(db, false, uid);
    await db.collection<MongoPostDoc>('portfolio_posts').deleteOne({ _id: id });
    return { storageMode };
  }

  if (storageMode === 'vercel-blob') {
    const state = await readBlobState();
    await writeBlobState({
      ...state,
      initialized: true,
      posts: state.posts.filter((p) => p.id !== id),
    });
    return { storageMode };
  }

  const localState = readLocalDbFile();
  writeLocalDbFile({
    ...localState,
    initialized: true,
    updatedAt: new Date().toISOString(),
    posts: localState.posts.filter((p) => p.id !== id),
  });
  return { storageMode };
}

// ============================================================================
// CONTACT INBOX OPERATIONS (MONGODB & LOCAL DEV ONLY — NEVER PUBLIC BLOB)
// ============================================================================

export async function saveContactInquiry(input: {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  emailNotified?: boolean;
}): Promise<{ id: string; storedInServerDb: boolean; storageMode: StorageMode }> {
  const senderName = clampString(input.senderName, FIELD_LIMITS.CONTACT_NAME);
  const senderEmail = clampString(input.senderEmail, FIELD_LIMITS.CONTACT_EMAIL);
  const subject = clampString(input.subject, FIELD_LIMITS.CONTACT_SUBJECT);
  const message = clampString(input.message, FIELD_LIMITS.CONTACT_MESSAGE);

  if (senderName.length < 2 || !VALID_EMAIL_REGEX.test(senderEmail) || subject.length < 2 || message.length < 10) {
    throw new HttpApiError(400, 'Please fill out all contact fields validly.');
  }

  const storageMode = getStorageMode();
  const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const doc: StoredContactDoc = {
    _id: id,
    id,
    senderName,
    senderEmail,
    subject,
    message,
    status: 'unread',
    emailNotified: Boolean(input.emailNotified),
    createdAt: new Date().toISOString(),
  };

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await db.collection<StoredContactDoc>('contact_messages').insertOne(doc);
    return { id, storedInServerDb: true, storageMode };
  }

  if (storageMode === 'local-file') {
    const localState = readLocalDbFile();
    localState.contactMessages = [doc, ...localState.contactMessages].slice(0, 200);
    writeLocalDbFile(localState);
    return { id, storedInServerDb: true, storageMode };
  }

  // Never store private visitor PII in public Vercel Blob
  return { id, storedInServerDb: false, storageMode };
}

export async function listContactInquiries(): Promise<{
  storageMode: StorageMode;
  messagesSupported: boolean;
  messages: ContactMessageItem[];
}> {
  const storageMode = getStorageMode();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    const docs = await db
      .collection<StoredContactDoc>('contact_messages')
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    return {
      storageMode,
      messagesSupported: true,
      messages: docs.map((d) => ({
        id: String(d._id || d.id),
        senderName: String(d.senderName || ''),
        senderEmail: String(d.senderEmail || ''),
        subject: String(d.subject || ''),
        message: String(d.message || ''),
        status: VALID_CONTACT_STATUSES.has(d.status) ? d.status : 'unread',
        emailNotified: Boolean(d.emailNotified),
        createdAtLabel: formatIsoDateLabel(d.createdAt),
      })),
    };
  }

  if (storageMode === 'local-file') {
    const localState = readLocalDbFile();
    return {
      storageMode,
      messagesSupported: true,
      messages: localState.contactMessages.map((d) => ({
        id: String(d.id || d._id),
        senderName: String(d.senderName || ''),
        senderEmail: String(d.senderEmail || ''),
        subject: String(d.subject || ''),
        message: String(d.message || ''),
        status: VALID_CONTACT_STATUSES.has(d.status) ? d.status : 'unread',
        emailNotified: Boolean(d.emailNotified),
        createdAtLabel: formatIsoDateLabel(d.createdAt),
      })),
    };
  }

  return {
    storageMode,
    messagesSupported: false,
    messages: [],
  };
}

export async function updateContactInquiry(
  rawId: unknown,
  rawStatus: unknown,
  emailNotified: unknown
): Promise<{ storageMode: StorageMode; updated: boolean }> {
  const id = sanitizeDocId(rawId);
  const status = VALID_CONTACT_STATUSES.has(rawStatus as ContactStatus)
    ? (rawStatus as ContactStatus)
    : null;
  if (!status) {
    throw new HttpApiError(400, 'Invalid contact status.');
  }

  const storageMode = getStorageMode();
  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await db
      .collection<StoredContactDoc>('contact_messages')
      .updateOne(
        { _id: id },
        { $set: { status, emailNotified: Boolean(emailNotified) } }
      );
    return { storageMode, updated: true };
  }

  if (storageMode === 'local-file') {
    const localState = readLocalDbFile();
    localState.contactMessages = localState.contactMessages.map((m) =>
      m.id === id ? { ...m, status, emailNotified: Boolean(emailNotified) } : m
    );
    writeLocalDbFile(localState);
    return { storageMode, updated: true };
  }

  return { storageMode, updated: false };
}

export async function deleteContactInquiry(
  rawId: unknown
): Promise<{ storageMode: StorageMode; deleted: boolean }> {
  const id = sanitizeDocId(rawId);
  const storageMode = getStorageMode();

  if (storageMode === 'mongodb') {
    const db = await getMongoDb();
    await db.collection<StoredContactDoc>('contact_messages').deleteOne({ _id: id });
    return { storageMode, deleted: true };
  }

  if (storageMode === 'local-file') {
    const localState = readLocalDbFile();
    localState.contactMessages = localState.contactMessages.filter((m) => m.id !== id);
    writeLocalDbFile(localState);
    return { storageMode, deleted: true };
  }

  return { storageMode, deleted: false };
}
