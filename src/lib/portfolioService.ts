import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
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
  ProjectCategory,
  ProjectItem,
  VALID_EMAIL_REGEX,
  VALID_SLUG_REGEX,
} from '../types/portfolio';
import { uploadPresigned as uploadToVercelBlob } from '@vercel/blob/client';
import {
  auth,
  db,
  FirestoreTokenDiagnostics,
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

export interface PortfolioSnapshot {
  profile: ProfileData;
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  posts: BlogPostItem[];
  hasCloudData: boolean;
}

export async function fetchPortfolioSnapshot(includeDrafts: boolean): Promise<PortfolioSnapshot> {
  let profile = DEFAULT_PROFILE;
  let projects: ProjectItem[] = [];
  let experiences: ExperienceItem[] = [];
  let posts: BlogPostItem[] = [];
  let cloudDocsFound = 0;

  try {
    const profileSnap = await getDoc(doc(db, 'profile', 'main'));
    if (profileSnap.exists()) {
      const d = profileSnap.data();
      profile = {
        name: String(d.name ?? DEFAULT_PROFILE.name),
        role: String(d.role ?? DEFAULT_PROFILE.role),
        location: String(d.location ?? DEFAULT_PROFILE.location),
        email: String(d.email ?? DEFAULT_PROFILE.email),
        phone: String(d.phone ?? DEFAULT_PROFILE.phone),
        linkedinUrl: String(d.linkedinUrl ?? DEFAULT_PROFILE.linkedinUrl),
        githubUrl: String(d.githubUrl ?? DEFAULT_PROFILE.githubUrl),
        portfolioUrl: String(d.portfolioUrl ?? DEFAULT_PROFILE.portfolioUrl),
        twitterUrl: String(d.twitterUrl ?? DEFAULT_PROFILE.twitterUrl),
        instagramUrl: String(d.instagramUrl ?? DEFAULT_PROFILE.instagramUrl),
        summary: String(d.summary ?? DEFAULT_PROFILE.summary),
        resumeUrl: String(d.resumeUrl ?? DEFAULT_PROFILE.resumeUrl),
        heroImageUrl: String(d.heroImageUrl ?? DEFAULT_PROFILE.heroImageUrl),
        bioImageUrl: String(d.bioImageUrl ?? DEFAULT_PROFILE.bioImageUrl),
        heroFirstWord: String(d.heroFirstWord ?? DEFAULT_PROFILE.heroFirstWord),
        heroSecondWord: String(d.heroSecondWord ?? DEFAULT_PROFILE.heroSecondWord),
        heroTagline: String(d.heroTagline ?? DEFAULT_PROFILE.heroTagline),
        heroDesc: String(d.heroDesc ?? DEFAULT_PROFILE.heroDesc),
        statementText: String(d.statementText ?? DEFAULT_PROFILE.statementText),
        manifestoText: String(d.manifestoText ?? DEFAULT_PROFILE.manifestoText),
        footerCtaTitle: String(d.footerCtaTitle ?? DEFAULT_PROFILE.footerCtaTitle),
        footerRemoteLabel: String(d.footerRemoteLabel ?? DEFAULT_PROFILE.footerRemoteLabel),
        stackMarquee: Array.isArray(d.stackMarquee) ? d.stackMarquee.map(String) : DEFAULT_PROFILE.stackMarquee,
        availability: String(d.availability ?? DEFAULT_PROFILE.availability),
        skillsFrontend: Array.isArray(d.skillsFrontend) ? d.skillsFrontend.map(String) : DEFAULT_PROFILE.skillsFrontend,
        skillsTools: Array.isArray(d.skillsTools) ? d.skillsTools.map(String) : DEFAULT_PROFILE.skillsTools,
        skillsDesign: Array.isArray(d.skillsDesign) ? d.skillsDesign.map(String) : DEFAULT_PROFILE.skillsDesign,
        languages: Array.isArray(d.languages) ? d.languages.map(String) : DEFAULT_PROFILE.languages,
        educationDegree: String(d.educationDegree ?? DEFAULT_PROFILE.educationDegree),
        educationInstitution: String(d.educationInstitution ?? DEFAULT_PROFILE.educationInstitution),
        educationPeriod: String(d.educationPeriod ?? DEFAULT_PROFILE.educationPeriod),
        educationCgpa: String(d.educationCgpa ?? DEFAULT_PROFILE.educationCgpa),
        isPublic: Boolean(d.isPublic ?? true),
      };
      cloudDocsFound += 1;
    }
  } catch (err) {
    // Only surface real permission errors when explicitly unexpected
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.GET, 'profile/main');
    }
  }

  try {
    const projectsQ = includeDrafts
      ? query(collection(db, 'projects'), limit(50))
      : query(collection(db, 'projects'), where('published', '==', true), limit(50));
    const projSnap = await getDocs(projectsQ);
    if (!projSnap.empty) {
      cloudDocsFound += projSnap.size;
      projects = projSnap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title ?? ''),
            subtitle: String(d.subtitle ?? ''),
            summary: String(d.summary ?? ''),
            highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
            techStack: Array.isArray(d.techStack) ? d.techStack.map(String) : [],
            category: (d.category as ProjectCategory) || 'Full Stack',
            impactMetric: String(d.impactMetric ?? ''),
            imageUrl: String(d.imageUrl ?? ''),
            liveUrl: String(d.liveUrl ?? ''),
            repoUrl: String(d.repoUrl ?? ''),
            featured: Boolean(d.featured),
            published: Boolean(d.published),
            sortOrder: Number(d.sortOrder ?? 99),
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'projects');
  }

  try {
    const expQ = includeDrafts
      ? query(collection(db, 'experiences'), limit(30))
      : query(collection(db, 'experiences'), where('published', '==', true), limit(30));
    const expSnap = await getDocs(expQ);
    if (!expSnap.empty) {
      cloudDocsFound += expSnap.size;
      experiences = expSnap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            role: String(d.role ?? ''),
            company: String(d.company ?? ''),
            location: String(d.location ?? ''),
            period: String(d.period ?? ''),
            summary: String(d.summary ?? ''),
            highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
            techStack: Array.isArray(d.techStack) ? d.techStack.map(String) : [],
            published: Boolean(d.published),
            sortOrder: Number(d.sortOrder ?? 99),
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'experiences');
  }

  try {
    const postsQ = includeDrafts
      ? query(collection(db, 'posts'), limit(40))
      : query(collection(db, 'posts'), where('published', '==', true), limit(40));
    const postsSnap = await getDocs(postsQ);
    if (!postsSnap.empty) {
      cloudDocsFound += postsSnap.size;
      posts = postsSnap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          slug: String(d.slug ?? docSnap.id),
          excerpt: String(d.excerpt ?? ''),
          content: String(d.content ?? ''),
          category: String(d.category ?? 'Engineering'),
          readTime: String(d.readTime ?? '5 min read'),
          coverImage: String(d.coverImage ?? ''),
          tags: Array.isArray(d.tags) ? d.tags.map(String) : [],
          published: Boolean(d.published),
          publishedDate: String(d.publishedDate ?? ''),
        };
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'posts');
  }

  const hasCloudData = cloudDocsFound > 0;

  return {
    profile,
    projects: projects.length > 0 ? projects : DEFAULT_PROJECTS,
    experiences: experiences.length > 0 ? experiences : DEFAULT_EXPERIENCES,
    posts: posts.length > 0 ? posts : DEFAULT_BLOG_POSTS,
    hasCloudData,
  };
}

function isPermissionDeniedError(err: unknown): boolean {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    code === 'permission-denied' ||
    msg.includes('permission-denied') ||
    msg.includes('Missing or insufficient permissions')
  );
}

async function inspectAndRefreshAdminToken(
  forceRefresh: boolean
): Promise<FirestoreTokenDiagnostics | undefined> {
  const currentUser = auth.currentUser;
  if (!currentUser) return undefined;
  try {
    const result = await currentUser.getIdTokenResult(forceRefresh);
    if (forceRefresh) {
      // Allow Firestore's async auth token listener to pick up the refreshed JWT
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    const claims = result.claims;
    return {
      tokenEmail: typeof claims.email === 'string' ? claims.email : null,
      tokenEmailVerified:
        typeof claims.email_verified === 'boolean' ? claims.email_verified : null,
      signInProvider: result.signInProvider ?? null,
      authTime: result.authTime ?? null,
      issuedAtTime: result.issuedAtTime ?? null,
    };
  } catch {
    return undefined;
  }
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

async function runAdminWriteWithRetry<T>(
  path: string,
  operationType: OperationType,
  writeWithServerTime: () => Promise<T>,
  writeWithClientTime: () => Promise<T>
): Promise<T> {
  try {
    return await writeWithServerTime();
  } catch (err) {
    if (!isPermissionDeniedError(err)) {
      handleFirestoreError(err, operationType, path);
    }

    const tokenDiagnostics = await inspectAndRefreshAdminToken(true);
    if (tokenDiagnostics && tokenDiagnostics.tokenEmailVerified !== true) {
      throw new Error(
        'Your auth token does not yet carry email_verified: true. Sign out, sign back in, and try again.'
      );
    }

    try {
      return await writeWithServerTime();
    } catch (retryErr) {
      if (!isPermissionDeniedError(retryErr)) {
        handleFirestoreError(retryErr, operationType, path, { tokenDiagnostics });
      }
      try {
        return await writeWithClientTime();
      } catch (tsErr) {
        handleFirestoreError(tsErr, operationType, path, { tokenDiagnostics });
      }
    }
  }
}

export async function seedDefaultPortfolioToCloud(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const commitSeed = async (tsValue: () => ReturnType<typeof serverTimestamp> | Timestamp) => {
    const batch = writeBatch(db);

    batch.set(doc(db, 'profile', 'main'), {
      name: clampString(DEFAULT_PROFILE.name, FIELD_LIMITS.PROFILE_NAME),
      role: clampString(DEFAULT_PROFILE.role, FIELD_LIMITS.PROFILE_ROLE),
      location: clampString(DEFAULT_PROFILE.location, FIELD_LIMITS.PROFILE_LOCATION),
      email: clampString(DEFAULT_PROFILE.email, FIELD_LIMITS.PROFILE_EMAIL),
      phone: clampString(DEFAULT_PROFILE.phone, FIELD_LIMITS.PROFILE_PHONE),
      linkedinUrl: clampString(DEFAULT_PROFILE.linkedinUrl, FIELD_LIMITS.PROFILE_URL),
      githubUrl: clampString(DEFAULT_PROFILE.githubUrl, FIELD_LIMITS.PROFILE_URL),
      portfolioUrl: clampString(DEFAULT_PROFILE.portfolioUrl, FIELD_LIMITS.PROFILE_URL),
      twitterUrl: clampString(DEFAULT_PROFILE.twitterUrl, FIELD_LIMITS.PROFILE_URL),
      instagramUrl: clampString(DEFAULT_PROFILE.instagramUrl, FIELD_LIMITS.PROFILE_URL),
      summary: clampString(DEFAULT_PROFILE.summary, FIELD_LIMITS.PROFILE_SUMMARY),
      resumeUrl: clampString(DEFAULT_PROFILE.resumeUrl, FIELD_LIMITS.PROFILE_RESUME_URL),
      heroImageUrl: clampString(DEFAULT_PROFILE.heroImageUrl, FIELD_LIMITS.PROFILE_IMAGE_URL),
      bioImageUrl: clampString(DEFAULT_PROFILE.bioImageUrl, FIELD_LIMITS.PROFILE_IMAGE_URL),
      heroFirstWord: clampString(DEFAULT_PROFILE.heroFirstWord, FIELD_LIMITS.PROFILE_HERO_WORD),
      heroSecondWord: clampString(DEFAULT_PROFILE.heroSecondWord, FIELD_LIMITS.PROFILE_HERO_WORD),
      heroTagline: clampString(DEFAULT_PROFILE.heroTagline, FIELD_LIMITS.PROFILE_HERO_TAGLINE),
      heroDesc: clampString(DEFAULT_PROFILE.heroDesc, FIELD_LIMITS.PROFILE_HERO_DESC),
      statementText: clampString(DEFAULT_PROFILE.statementText, FIELD_LIMITS.PROFILE_STATEMENT),
      manifestoText: clampString(DEFAULT_PROFILE.manifestoText, FIELD_LIMITS.PROFILE_MANIFESTO),
      footerCtaTitle: clampString(DEFAULT_PROFILE.footerCtaTitle, FIELD_LIMITS.PROFILE_FOOTER_TEXT),
      footerRemoteLabel: clampString(DEFAULT_PROFILE.footerRemoteLabel, FIELD_LIMITS.PROFILE_FOOTER_TEXT),
      stackMarquee: clampList(DEFAULT_PROFILE.stackMarquee, 25),
      availability: clampString(DEFAULT_PROFILE.availability, FIELD_LIMITS.PROFILE_AVAILABILITY),
      skillsFrontend: clampList(DEFAULT_PROFILE.skillsFrontend, 20),
      skillsTools: clampList(DEFAULT_PROFILE.skillsTools, 20),
      skillsDesign: clampList(DEFAULT_PROFILE.skillsDesign, 10),
      languages: clampList(DEFAULT_PROFILE.languages, 10),
      educationDegree: clampString(DEFAULT_PROFILE.educationDegree, 120),
      educationInstitution: clampString(DEFAULT_PROFILE.educationInstitution, 150),
      educationPeriod: clampString(DEFAULT_PROFILE.educationPeriod, 60),
      educationCgpa: clampString(DEFAULT_PROFILE.educationCgpa, 30),
      isPublic: true,
      updatedAt: tsValue(),
      updatedBy: uid,
    });

    for (const project of DEFAULT_PROJECTS) {
      batch.set(doc(db, 'projects', sanitizeDocId(project.id)), {
        title: clampString(project.title, FIELD_LIMITS.PROJECT_TITLE),
        subtitle: clampString(project.subtitle, FIELD_LIMITS.PROJECT_SUBTITLE),
        summary: clampString(project.summary, FIELD_LIMITS.PROJECT_SUMMARY),
        highlights: clampList(project.highlights, 10),
        techStack: clampList(project.techStack, 15),
        category: project.category,
        impactMetric: clampString(project.impactMetric, FIELD_LIMITS.PROJECT_IMPACT),
        imageUrl: clampString(project.imageUrl, FIELD_LIMITS.PROJECT_IMAGE),
        liveUrl: clampString(project.liveUrl, FIELD_LIMITS.PROJECT_URL),
        repoUrl: clampString(project.repoUrl, FIELD_LIMITS.PROJECT_URL),
        featured: project.featured,
        published: project.published,
        sortOrder: project.sortOrder,
        authorId: uid,
        createdAt: tsValue(),
        updatedAt: tsValue(),
      });
    }

    for (const exp of DEFAULT_EXPERIENCES) {
      batch.set(doc(db, 'experiences', sanitizeDocId(exp.id)), {
        role: clampString(exp.role, FIELD_LIMITS.EXPERIENCE_ROLE),
        company: clampString(exp.company, FIELD_LIMITS.EXPERIENCE_COMPANY),
        location: clampString(exp.location, 80),
        period: clampString(exp.period, FIELD_LIMITS.EXPERIENCE_PERIOD),
        summary: clampString(exp.summary, FIELD_LIMITS.EXPERIENCE_SUMMARY),
        highlights: clampList(exp.highlights, 12, 120),
        techStack: clampList(exp.techStack, 15),
        published: exp.published,
        sortOrder: exp.sortOrder,
        authorId: uid,
        createdAt: tsValue(),
        updatedAt: tsValue(),
      });
    }

    for (const post of DEFAULT_BLOG_POSTS) {
      batch.set(doc(db, 'posts', sanitizeDocId(post.id)), {
        title: clampString(post.title, FIELD_LIMITS.BLOG_TITLE),
        slug: VALID_SLUG_REGEX.test(post.slug) ? post.slug : slugify(post.title),
        excerpt: clampString(post.excerpt, FIELD_LIMITS.BLOG_EXCERPT),
        content: clampString(post.content, FIELD_LIMITS.BLOG_CONTENT),
        category: clampString(post.category, FIELD_LIMITS.BLOG_CATEGORY),
        readTime: clampString(post.readTime, FIELD_LIMITS.BLOG_READ_TIME),
        coverImage: clampString(post.coverImage, FIELD_LIMITS.PROJECT_IMAGE),
        tags: clampList(post.tags, 8),
        published: post.published,
        publishedDate: clampString(post.publishedDate, FIELD_LIMITS.BLOG_DATE),
        authorId: uid,
        createdAt: tsValue(),
        updatedAt: tsValue(),
      });
    }

    await batch.commit();
  };

  await runAdminWriteWithRetry(
    'batch-seed',
    OperationType.WRITE,
    () => commitSeed(() => serverTimestamp()),
    () => commitSeed(() => Timestamp.now())
  );
}

export async function saveProfile(data: ProfileData): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Authentication required');
  const uid = currentUser.uid;

  const payload = {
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
    updatedBy: uid,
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

  const ref = doc(db, 'profile', 'main');
  await runAdminWriteWithRetry(
    'profile/main',
    OperationType.WRITE,
    () => setDoc(ref, { ...payload, updatedAt: serverTimestamp() }),
    () => setDoc(ref, { ...payload, updatedAt: Timestamp.now() })
  );
}

export async function saveProject(project: ProjectItem, isNew: boolean): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const docId = sanitizeDocId(project.id || project.title);
  const path = `projects/${docId}`;
  const ref = doc(db, 'projects', docId);

  const payloadBase = {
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

  if (payloadBase.title.length < 1 || payloadBase.subtitle.length < 1) {
    throw new Error('Project title and subtitle are required.');
  }
  if (payloadBase.summary.length < 10) {
    throw new Error('Project summary must be at least 10 characters.');
  }
  if (!VALID_PROJECT_CATEGORIES.has(payloadBase.category)) {
    throw new Error('Please choose a valid project category.');
  }
  if (payloadBase.techStack.length < 1) {
    throw new Error('Include at least one technology in the tech stack.');
  }

  const writeDoc = async (tsValue: () => ReturnType<typeof serverTimestamp> | Timestamp) => {
    const existing = !isNew ? await getDoc(ref) : null;
    if (!existing || !existing.exists()) {
      await setDoc(ref, {
        ...payloadBase,
        authorId: uid,
        createdAt: tsValue(),
        updatedAt: tsValue(),
      });
    } else {
      await updateDoc(ref, {
        ...payloadBase,
        updatedAt: tsValue(),
      });
    }
    return docId;
  };

  return runAdminWriteWithRetry(
    path,
    isNew ? OperationType.CREATE : OperationType.UPDATE,
    () => writeDoc(() => serverTimestamp()),
    () => writeDoc(() => Timestamp.now())
  );
}

export async function deleteProject(id: string): Promise<void> {
  const docId = sanitizeDocId(id);
  try {
    await deleteDoc(doc(db, 'projects', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `projects/${docId}`);
  }
}

export async function saveExperience(exp: ExperienceItem, isNew: boolean): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const docId = sanitizeDocId(exp.id || `${exp.company}-${exp.role}`);
  const path = `experiences/${docId}`;
  const ref = doc(db, 'experiences', docId);

  const payloadBase = {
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

  if (payloadBase.role.length < 1 || payloadBase.company.length < 1 || payloadBase.period.length < 1) {
    throw new Error('Role, company, and period are required.');
  }
  if (payloadBase.highlights.length < 1) {
    throw new Error('Include at least one experience highlight.');
  }

  const writeDoc = async (tsValue: () => ReturnType<typeof serverTimestamp> | Timestamp) => {
    const existing = !isNew ? await getDoc(ref) : null;
    if (!existing || !existing.exists()) {
      await setDoc(ref, {
        ...payloadBase,
        authorId: uid,
        createdAt: tsValue(),
        updatedAt: tsValue(),
      });
    } else {
      await updateDoc(ref, {
        ...payloadBase,
        updatedAt: tsValue(),
      });
    }
    return docId;
  };

  return runAdminWriteWithRetry(
    path,
    isNew ? OperationType.CREATE : OperationType.UPDATE,
    () => writeDoc(() => serverTimestamp()),
    () => writeDoc(() => Timestamp.now())
  );
}

export async function deleteExperience(id: string): Promise<void> {
  const docId = sanitizeDocId(id);
  try {
    await deleteDoc(doc(db, 'experiences', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `experiences/${docId}`);
  }
}

export async function saveBlogPost(post: BlogPostItem, isNew: boolean): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');

  const validSlug = VALID_SLUG_REGEX.test(post.slug) ? post.slug : slugify(post.slug || post.title);
  const docId = sanitizeDocId(post.id || validSlug);
  const path = `posts/${docId}`;
  const ref = doc(db, 'posts', docId);

  const payloadBase = {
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

  if (payloadBase.title.length < 1 || payloadBase.slug.length < 1) {
    throw new Error('Article title and slug are required.');
  }
  if (!VALID_SLUG_REGEX.test(payloadBase.slug)) {
    throw new Error('Article slug may only contain lowercase letters, numbers, and hyphens.');
  }
  if (payloadBase.excerpt.length < 10) {
    throw new Error('Article excerpt must be at least 10 characters.');
  }
  if (payloadBase.content.length < 20) {
    throw new Error('Article content must be at least 20 characters.');
  }

  const writeDoc = async (tsValue: () => ReturnType<typeof serverTimestamp> | Timestamp) => {
    const existing = !isNew ? await getDoc(ref) : null;
    if (!existing || !existing.exists()) {
      await setDoc(ref, {
        ...payloadBase,
        authorId: uid,
        createdAt: tsValue(),
        updatedAt: tsValue(),
      });
    } else {
      await updateDoc(ref, {
        ...payloadBase,
        updatedAt: tsValue(),
      });
    }
    return docId;
  };

  return runAdminWriteWithRetry(
    path,
    isNew ? OperationType.CREATE : OperationType.UPDATE,
    () => writeDoc(() => serverTimestamp()),
    () => writeDoc(() => Timestamp.now())
  );
}

export async function deleteBlogPost(id: string): Promise<void> {
  const docId = sanitizeDocId(id);
  try {
    await deleteDoc(doc(db, 'posts', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `posts/${docId}`);
  }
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
  try {
    await updateDoc(doc(db, 'contactMessages', docId), { status, emailNotified });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${docId}`);
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  const docId = sanitizeDocId(id);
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

  // 1. Primary: Vercel Blob OIDC presigned upload (zero static secrets, Free Hobby Plan)
  try {
    const blob = await attemptBlobUpload(idToken);
    return { url: blob.url, fileName: storedName };
  } catch (err) {
    blobErrorMessage = err instanceof Error ? err.message : null;
  }

  // @vercel/blob/client throws a generic error on non-2xx responses; check the exact status/body.
  let statusCheck = await requestPresignStatus(pathname, idToken);

  // If the token expired, force-refresh once and retry Vercel Blob upload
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

  // 2. Fallback: Express local disk upload ONLY when the local dev server explicitly signals 501 fallback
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
