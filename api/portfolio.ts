import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { list as listBlobs, put as putBlob } from '@vercel/blob';
import { Db, MongoClient } from 'mongodb';

type StorageMode = 'mongodb' | 'vercel-blob' | 'local-file';
type ProjectCategory = 'Full Stack' | 'AI & Automation' | 'Frontend' | 'Architecture';
type ContactStatus = 'unread' | 'replied' | 'archived';

interface ProfileData {
  name: string;
  role: string;
  location: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  twitterUrl: string;
  instagramUrl: string;
  summary: string;
  resumeUrl: string;
  heroImageUrl: string;
  bioImageUrl: string;
  heroFirstWord: string;
  heroSecondWord: string;
  heroTagline: string;
  heroDesc: string;
  statementText: string;
  manifestoText: string;
  footerCtaTitle: string;
  footerRemoteLabel: string;
  stackMarquee: string[];
  availability: string;
  skillsFrontend: string[];
  skillsTools: string[];
  skillsDesign: string[];
  languages: string[];
  educationDegree: string;
  educationInstitution: string;
  educationPeriod: string;
  educationCgpa: string;
  isPublic: boolean;
}

interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  highlights: string[];
  techStack: string[];
  category: ProjectCategory;
  impactMetric: string;
  imageUrl: string;
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  published: boolean;
  sortOrder: number;
}

interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  summary: string;
  highlights: string[];
  techStack: string[];
  published: boolean;
  sortOrder: number;
}

interface BlogPostItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  readTime: string;
  coverImage: string;
  tags: string[];
  published: boolean;
  publishedDate: string;
}

interface ContactMessageItem {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: ContactStatus;
  emailNotified: boolean;
  createdAtLabel: string;
}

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

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

declare global {
  var __jpMongoClientPromise: Promise<MongoClient> | undefined;
  var __jpMongoIndexesReady: Promise<void> | undefined;
}

const ADMIN_EMAIL = 'jayaprakash.r024@gmail.com';
const BLOB_STATE_PATH = 'cms/portfolio-state.json';
const LOCAL_DB_DIR = path.resolve(process.cwd(), '.local-db');
const LOCAL_DB_FILE = path.resolve(LOCAL_DB_DIR, 'portfolio-db.json');
const DANGEROUS_SCHEME_RE = /^(javascript|data|vbscript):/i;
const VALID_SLUG_REGEX = /^[a-z0-9-]+$/;

const FIELD_LIMITS = {
  PROFILE_NAME: 80,
  PROFILE_ROLE: 80,
  PROFILE_LOCATION: 80,
  PROFILE_EMAIL: 120,
  PROFILE_PHONE: 40,
  PROFILE_URL: 500,
  PROFILE_RESUME_URL: 1000,
  PROFILE_IMAGE_URL: 1000,
  PROFILE_HERO_WORD: 40,
  PROFILE_HERO_TAGLINE: 160,
  PROFILE_HERO_DESC: 300,
  PROFILE_STATEMENT: 600,
  PROFILE_MANIFESTO: 400,
  PROFILE_FOOTER_TEXT: 80,
  PROFILE_SUMMARY: 1500,
  PROFILE_AVAILABILITY: 80,
  PROJECT_TITLE: 120,
  PROJECT_SUBTITLE: 140,
  PROJECT_SUMMARY: 1200,
  PROJECT_IMPACT: 80,
  PROJECT_URL: 500,
  PROJECT_IMAGE: 1000,
  EXPERIENCE_ROLE: 120,
  EXPERIENCE_COMPANY: 120,
  EXPERIENCE_PERIOD: 60,
  EXPERIENCE_SUMMARY: 800,
  BLOG_TITLE: 160,
  BLOG_SLUG: 120,
  BLOG_EXCERPT: 400,
  BLOG_CONTENT: 20000,
  BLOG_CATEGORY: 60,
  BLOG_READ_TIME: 30,
  BLOG_DATE: 30,
} as const;

const VALID_PROJECT_CATEGORIES = new Set<ProjectCategory>([
  'Full Stack',
  'AI & Automation',
  'Frontend',
  'Architecture',
]);

const VALID_CONTACT_STATUSES = new Set<ContactStatus>(['unread', 'replied', 'archived']);

const HERO_WORKSPACE_IMAGE = '/src/assets/images/hero_engineer_workspace_1797603925628.jpg';

const DEFAULT_PROFILE: ProfileData = {
  name: 'Jayaprakash R',
  role: 'Software Engineer',
  location: 'Bengaluru, India',
  email: 'Jayaprakash.r024@gmail.com',
  phone: '+91 7904192073',
  linkedinUrl: 'https://www.linkedin.com/in/jayaprakash-r-218968310/',
  githubUrl: 'https://github.com/19jayaprakash',
  portfolioUrl: '',
  twitterUrl: '',
  instagramUrl: '',
  summary:
    'Software engineer with 1+ years of experience building responsive, scalable and user-friendly web applications using HTML5, CSS3, JavaScript, Angular and Next.js. Experienced in developing mobile-first interfaces, optimizing website performance, implementing modern UI animations using GSAP and Framer Motion, and maintaining existing web applications. Strong understanding of responsive design, reusable components and modern frontend development practices.',
  resumeUrl: '/assets/aistudio/Jayaprakash_R_89a5017a.pdf',
  heroImageUrl: HERO_WORKSPACE_IMAGE,
  bioImageUrl: HERO_WORKSPACE_IMAGE,
  heroFirstWord: 'JAYAPRAKASH',
  heroSecondWord: 'ENGINEER',
  heroTagline: '',
  heroDesc: '',
  statementText: '',
  manifestoText: '',
  footerCtaTitle: '',
  footerRemoteLabel: '',
  stackMarquee: [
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
  ],
  availability: 'Open to Full-Stack & Frontend Engineering Roles',
  skillsFrontend: [
    'React.js',
    'Next.js',
    'Angular',
    'TypeScript',
    'JavaScript',
    'HTML5',
    'CSS3',
  ],
  skillsTools: [
    'Tailwind CSS',
    'Material-UI',
    'Framer Motion',
    'GSAP',
    'GitHub',
    'Postman',
    'Vercel',
    'Netlify',
  ],
  skillsDesign: ['Figma'],
  languages: [
    'English — Professional Working Proficiency',
    'Tamil — Native',
    'German — A2 (Elementary)',
  ],
  educationDegree: 'B.Tech – Information Technology',
  educationInstitution: 'Dr. N.G.P. Institute of Technology',
  educationPeriod: '2020 – 2024',
  educationCgpa: '7.78',
  isPublic: true,
};

const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'e-learning-platform',
    title: 'E-Learning Platform',
    subtitle: 'Full Stack Course Delivery & Video Streaming Architecture',
    summary:
      'Built a scalable full-stack learning platform supporting structured course modules, adaptive video streaming, and real-time learner progress tracking with secure API integration.',
    highlights: [
      'Built scalable platform with course modules, video streaming, and progress tracking',
      'Implemented lazy loading improving application load performance by ~40%',
      'Integrated secure APIs and persistent course tracking workflows',
    ],
    techStack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Node.js'],
    category: 'Full Stack',
    impactMetric: '~40% Faster Performance',
    imageUrl: '/src/assets/images/project_elearning_platform_1797603928363.jpg',
    liveUrl: '',
    repoUrl: 'https://github.com/19jayaprakash',
    featured: true,
    published: true,
    sortOrder: 1,
  },
  {
    id: 'ai-marketing-agent',
    title: 'AI Marketing Agent',
    subtitle: 'Automated Lead Generation & Campaign Workflow Console',
    summary:
      'Engineered an automation-driven marketing assistant and real-time monitoring dashboard that streamlines lead capture, campaign sequencing, and outreach operations.',
    highlights: [
      'Automated lead generation and multi-step campaign workflows',
      'Built responsive real-time dashboard UI for live campaign visibility',
      'Reduced manual operational effort across marketing pipelines by ~60%',
    ],
    techStack: ['React.js', 'REST APIs', 'TypeScript', 'Tailwind CSS'],
    category: 'AI & Automation',
    impactMetric: '~60% Effort Reduced',
    imageUrl: '/src/assets/images/project_ai_marketing_1797603927507.jpg',
    liveUrl: '',
    repoUrl: 'https://github.com/19jayaprakash',
    featured: true,
    published: true,
    sortOrder: 2,
  },
  {
    id: 'travel-tour-booking-platform',
    title: 'Travel & Tour Booking Platform',
    subtitle: 'Full Stack Destination Explorer & Holiday Reservation System',
    summary:
      'Developed a responsive travel agency web application enabling travelers to browse curated tour plans, inspect destination itineraries, and submit booking requests smoothly across devices.',
    highlights: [
      'Developed responsive travel agency website for exploring and booking travel packages and holiday experiences',
      'Implemented package listings, destination details, booking requests, and intuitive navigation',
      'Backed by RESTful Node.js APIs and MongoDB document persistence',
    ],
    techStack: ['Next.js', 'Tailwind CSS', 'Node.js', 'REST APIs', 'MongoDB'],
    category: 'Full Stack',
    impactMetric: 'End-to-End Booking Flow',
    imageUrl: '/src/assets/images/project_travel_booking_1797603926619.jpg',
    liveUrl: '',
    repoUrl: 'https://github.com/19jayaprakash',
    featured: true,
    published: true,
    sortOrder: 3,
  },
];

const DEFAULT_EXPERIENCES: ExperienceItem[] = [
  {
    id: 'global-knowledge-technologies',
    role: 'Software Engineer',
    company: 'Global Knowledge Technologies',
    location: 'Bengaluru',
    period: 'Sep 2024 – Nov 2025',
    summary:
      'Full-stack web application engineering across frontend architecture, RESTful API design, database modeling, and UI performance optimization.',
    highlights: [
      'Developed full stack applications using PHP, Node.js, React.js, and Next.js',
      'Designed and integrated RESTful APIs and managed data using MySQL and MongoDB',
      'Built scalable, responsive user interfaces with TypeScript, HTML, CSS, and modern UI frameworks',
      'Collaborated in agile teams, participated in code reviews, and improved application performance reviews',
    ],
    techStack: ['Next.js', 'React.js', 'TypeScript', 'Node.js', 'PHP', 'MySQL', 'MongoDB'],
    published: true,
    sortOrder: 1,
  },
];

const DEFAULT_BLOG_POSTS: BlogPostItem[] = [
  {
    id: 'optimizing-elearning-lazy-loading',
    title: 'Cutting Bundle & Render Overhead by 40% in Full-Stack E-Learning Apps',
    slug: 'cutting-bundle-overhead-elearning-apps',
    excerpt:
      'Practical lessons from splitting video players, deferring off-screen course modules, and tuning React hydration paths in Next.js.',
    category: 'Performance',
    readTime: '6 min read',
    coverImage: '/src/assets/images/blog_architecture_cover_1797603929664.jpg',
    tags: ['Next.js', 'Performance', 'TypeScript'],
    published: true,
    publishedDate: 'Nov 2025',
    content: `## Why Course Dashboards Get Heavy Fast

Media-rich learning platforms naturally accumulate weight: video player SDKs, interactive quizzes, progress charts, and nested syllabus trees all compete for the initial JavaScript budget. When everything loads eagerly on route entry, Time to Interactive suffers immediately on mid-tier mobile devices.

## Splitting Heavy Interactive Boundaries

During the architecture of the E-Learning Platform, profiling revealed that the adaptive video player and progress analytics accounted for over half of the client bundle. By isolating those boundaries behind dynamic imports and intersection-triggered hydration, the initial shell rendered the course overview nearly 40% faster.

### Three High-Leverage Patterns

- Defer non-critical route modals, transcript drawers, and rich media players until user intent or viewport intersection.
- Co-locate lightweight skeleton geometry that mirrors final layout proportions to eliminate cumulative layout shift.
- Cache static module metadata aggressively while keeping progress checkpoints lightweight and idempotent.

## Measuring Real User Impact

Performance work only matters when validated on throttled networks. Pairing route-level code splitting with lean REST API payloads kept navigation fluid even when switching rapidly between lessons.`,
  },
  {
    id: 'choreographing-motion-framer-gsap',
    title: 'Choreographing Production UI Motion with Framer Motion and GSAP',
    slug: 'choreographing-ui-motion-framer-gsap',
    excerpt:
      'How to combine GSAP timeline precision with Framer Motion layout transitions without sacrificing 60fps compositor performance.',
    category: 'Frontend',
    readTime: '5 min read',
    coverImage: '/src/assets/images/hero_engineer_workspace_1797603925628.jpg',
    tags: ['Framer Motion', 'GSAP', 'UI Engineering'],
    published: true,
    publishedDate: 'Oct 2025',
    content: `## Choosing the Right Tool for Each Motion Layer

Both GSAP and Framer Motion shine in different parts of a modern web interface. GSAP excels at deterministic timeline orchestration—sequenced hero entrances, continuous marquee ribbons, and scroll-scrubbed progress indicators. Framer Motion shines inside React's component lifecycle—shared layout underlines, modal entrances, and AnimatePresence route transitions.

## Keeping Animations Strictly Compositor-Bound

Smooth interfaces avoid animating layout properties such as width, height, top, or margin during interactions. Restricting animations to GPU-composited transform and opacity properties keeps frame times consistently under 16ms across desktop and mobile browsers.

### Guardrails for Accessible Motion

- Always honor prefers-reduced-motion so users sensitive to parallax or kinetic reveals receive crisp, instant state changes.
- Keep micro-interactions such as tab switches and hover elevation under 200ms using crisp deceleration curves.
- Ensure primary navigation and reading content are immediately interactive without waiting on decorative entrance delays.`,
  },
  {
    id: 'predictable-rest-apis-mysql-mongodb',
    title: 'Designing Predictable REST APIs Across Node.js, MySQL, and MongoDB',
    slug: 'predictable-rest-apis-nodejs-mysql-mongodb',
    excerpt:
      'Lessons from production full-stack delivery: strict input contracts, clean error envelopes, and picking relational vs document schemas.',
    category: 'Architecture',
    readTime: '7 min read',
    coverImage: '/src/assets/images/project_ai_marketing_1797603927507.jpg',
    tags: ['Node.js', 'REST APIs', 'MongoDB', 'MySQL'],
    published: true,
    publishedDate: 'Sep 2025',
    content: `## Matching Storage Models to Access Patterns

Working across both MySQL and MongoDB in production highlights how strongly data access shapes API ergonomics. Structured relational workflows—user enrollments, billing ledgers, and permissions—benefit from strict relational integrity. Rapidly evolving catalog documents such as travel itineraries and multi-step tour packages map cleanly to document collections.

## Consistent Request Validation at the Boundary

Every endpoint benefits from explicit payload validation before touching a database driver. Checking string lengths, sanitizing identifiers, and returning structured HTTP status codes makes frontend state management predictable and eliminates silent partial failures.

### Practical API Checklist

- Standardize response shapes across success and validation failures so frontend hooks handle errors uniformly.
- Index query sort and filter fields early to avoid collection scans as records grow.
- Keep sensitive credentials and third-party notification keys strictly inside server environment variables.`,
  },
];

class HttpApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getStorageMode(): StorageMode {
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

async function verifyAdminAuthHeader(req: IncomingMessage): Promise<{ uid: string; email: string }> {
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
    throw new HttpApiError(403, 'Only the verified portfolio owner account can modify CMS data.');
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

function sanitizeDocId(input: unknown): string {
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
    portfolioUrl: validateSafeUrl(raw.portfolioUrl ?? '', FIELD_LIMITS.PROFILE_URL, 'Portfolio URL'),
    twitterUrl: validateSafeUrl(raw.twitterUrl ?? '', FIELD_LIMITS.PROFILE_URL, 'X / Twitter URL'),
    instagramUrl: validateSafeUrl(raw.instagramUrl ?? '', FIELD_LIMITS.PROFILE_URL, 'Instagram URL'),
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
    skillsFrontend: clampStringArray(raw.skillsFrontend ?? (strict ? [] : DEFAULT_PROFILE.skillsFrontend), 20),
    skillsTools: clampStringArray(raw.skillsTools ?? (strict ? [] : DEFAULT_PROFILE.skillsTools), 20),
    skillsDesign: clampStringArray(raw.skillsDesign ?? (strict ? [] : DEFAULT_PROFILE.skillsDesign), 10),
    languages: clampStringArray(raw.languages ?? (strict ? [] : DEFAULT_PROFILE.languages), 10),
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
    educationCgpa: clampString(raw.educationCgpa ?? (strict ? '' : DEFAULT_PROFILE.educationCgpa), 30),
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
      throw new HttpApiError(400, 'All education fields (degree, institution, period, CGPA) are required.');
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
      throw new HttpApiError(400, 'Article slug may only contain lowercase letters, numbers, and hyphens.');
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
    coverImage: validateSafeUrl(raw.coverImage ?? '', FIELD_LIMITS.PROJECT_IMAGE, 'Article cover image URL'),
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

async function readBlobState(): Promise<CmsState> {
  const listed = await listBlobs({ prefix: BLOB_STATE_PATH, limit: 5 });
  const target = listed.blobs.find((b) => b.pathname === BLOB_STATE_PATH);
  if (!target) {
    return createDefaultCmsState(false);
  }
  const fetchUrl = `${target.url}${target.url.includes('?') ? '&' : '?'}t=${Date.now()}`;
  const res = await fetch(fetchUrl, { cache: 'no-store' });
  if (!res.ok) {
    if (res.status === 404) return createDefaultCmsState(false);
    throw new HttpApiError(502, `Failed to read Vercel Blob CMS state (HTTP ${res.status}).`);
  }
  const parsed = (await res.json()) as Partial<CmsState>;
  return {
    initialized: parsed.initialized !== false,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    profile: parsed.profile
      ? normalizeProfile(parsed.profile as unknown as Record<string, unknown>, false)
      : { ...DEFAULT_PROFILE },
    projects: Array.isArray(parsed.projects)
      ? parsed.projects.map((p) => normalizeProject(p as unknown as Record<string, unknown>, false))
      : DEFAULT_PROJECTS.map((p) => ({ ...p })),
    experiences: Array.isArray(parsed.experiences)
      ? parsed.experiences.map((e) => normalizeExperience(e as unknown as Record<string, unknown>, false))
      : DEFAULT_EXPERIENCES.map((e) => ({ ...e })),
    posts: Array.isArray(parsed.posts)
      ? parsed.posts.map((p) => normalizeBlogPost(p as unknown as Record<string, unknown>, false))
      : DEFAULT_BLOG_POSTS.map((p) => ({ ...p })),
  };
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
      ? parsed.experiences.map((e) => normalizeExperience(e as unknown as Record<string, unknown>, false))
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

async function getPortfolioSnapshot(includeDrafts: boolean) {
  const storageMode = getStorageMode();
  let state: CmsState;

  if (storageMode === 'mongodb') {
    state = await readMongoState();
  } else if (storageMode === 'vercel-blob') {
    state = await readBlobState();
  } else {
    state = readLocalDbFile();
  }

  return {
    storageMode,
    hasCloudData: state.initialized,
    profile: state.profile,
    projects: [...state.projects]
      .filter((p) => includeDrafts || p.published)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    experiences: [...state.experiences]
      .filter((e) => includeDrafts || e.published)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    posts: [...state.posts].filter((p) => includeDrafts || p.published),
  };
}

async function seedPortfolioDefaults(uid: string) {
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

async function saveProfileData(raw: unknown, uid: string) {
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

async function saveProjectItem(raw: unknown, uid: string) {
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
      idx >= 0 ? state.projects.map((p, i) => (i === idx ? project : p)) : [...state.projects, project];
    await writeBlobState({ ...state, initialized: true, projects: nextProjects });
    return { id: project.id, storageMode };
  }

  const localState = readLocalDbFile();
  const idx = localState.projects.findIndex((p) => p.id === project.id);
  const nextProjects =
    idx >= 0 ? localState.projects.map((p, i) => (i === idx ? project : p)) : [...localState.projects, project];
  writeLocalDbFile({ ...localState, initialized: true, updatedAt: now, projects: nextProjects });
  return { id: project.id, storageMode };
}

async function deleteProjectItem(rawId: unknown, uid: string) {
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

async function saveExperienceItem(raw: unknown, uid: string) {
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
      idx >= 0 ? state.experiences.map((e, i) => (i === idx ? exp : e)) : [...state.experiences, exp];
    await writeBlobState({ ...state, initialized: true, experiences: nextExps });
    return { id: exp.id, storageMode };
  }

  const localState = readLocalDbFile();
  const idx = localState.experiences.findIndex((e) => e.id === exp.id);
  const nextExps =
    idx >= 0 ? localState.experiences.map((e, i) => (i === idx ? exp : e)) : [...localState.experiences, exp];
  writeLocalDbFile({ ...localState, initialized: true, updatedAt: now, experiences: nextExps });
  return { id: exp.id, storageMode };
}

async function deleteExperienceItem(rawId: unknown, uid: string) {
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

async function saveBlogPostItem(raw: unknown, uid: string) {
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

async function deleteBlogPostItem(rawId: unknown, uid: string) {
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

async function listContactInquiries(): Promise<{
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

async function updateContactInquiry(rawId: unknown, rawStatus: unknown, emailNotified: unknown) {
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
      .updateOne({ _id: id }, { $set: { status, emailNotified: Boolean(emailNotified) } });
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

async function deleteContactInquiry(rawId: unknown) {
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

function parseJsonBody(raw: unknown): Record<string, unknown> {
  let body = raw;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      throw new HttpApiError(400, 'Invalid JSON payload.');
    }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpApiError(400, 'Request body must be a JSON object.');
  }
  return body as Record<string, unknown>;
}

export async function handlePortfolioRequest(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  const url = new URL(req.url || '/', 'http://localhost');
  const method = (req.method || 'GET').toUpperCase();

  try {
    if (method === 'GET') {
      const resource = url.searchParams.get('resource') || 'snapshot';

      if (resource === 'messages') {
        await verifyAdminAuthHeader(req);
        const result = await listContactInquiries();
        res.status(200).json({ ok: true, ...result });
        return;
      }

      const includeDrafts = url.searchParams.get('includeDrafts') === '1';
      if (includeDrafts) {
        await verifyAdminAuthHeader(req);
      }

      const snapshot = await getPortfolioSnapshot(includeDrafts);
      res.status(200).json({ ok: true, ...snapshot });
      return;
    }

    if (method === 'POST') {
      const admin = await verifyAdminAuthHeader(req);
      const body = parseJsonBody(req.body);
      const action = typeof body.action === 'string' ? body.action : '';

      switch (action) {
        case 'seed': {
          const result = await seedPortfolioDefaults(admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'saveProfile': {
          const result = await saveProfileData(body.profile, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'saveProject': {
          const result = await saveProjectItem(body.project, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'saveExperience': {
          const result = await saveExperienceItem(body.experience, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'saveBlogPost': {
          const result = await saveBlogPostItem(body.post, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'updateMessageStatus': {
          const result = await updateContactInquiry(body.id, body.status, body.emailNotified);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        default:
          throw new HttpApiError(400, `Unsupported action "${action}".`);
      }
    }

    if (method === 'PATCH') {
      await verifyAdminAuthHeader(req);
      const body = parseJsonBody(req.body);
      const result = await updateContactInquiry(body.id, body.status, body.emailNotified);
      res.status(200).json({ ok: true, ...result });
      return;
    }

    if (method === 'DELETE') {
      const admin = await verifyAdminAuthHeader(req);
      const resource = url.searchParams.get('resource') || '';
      const id = url.searchParams.get('id') || '';

      if (!resource || !id) {
        throw new HttpApiError(400, 'Both "resource" and "id" query parameters are required.');
      }

      switch (resource) {
        case 'project': {
          const result = await deleteProjectItem(id, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'experience': {
          const result = await deleteExperienceItem(id, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'post': {
          const result = await deleteBlogPostItem(id, admin.uid);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        case 'message': {
          const result = await deleteContactInquiry(id);
          res.status(200).json({ ok: true, ...result });
          return;
        }
        default:
          throw new HttpApiError(400, `Unsupported delete resource "${resource}".`);
      }
    }

    res.status(405).json({ ok: false, error: 'Method not allowed.' });
  } catch (err) {
    const status = err instanceof HttpApiError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Database request failed.';
    if (status >= 500) {
      console.error('Portfolio API error:', err);
    }
    res.status(status).json({ ok: false, error: message });
  }
}

export default handlePortfolioRequest;
