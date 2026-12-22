import assert from 'node:assert/strict';

interface AuthContext {
  uid: string;
  email: string;
  email_verified: boolean;
  isAdminDoc?: boolean;
}

const OWNER_EMAIL = 'jayaprakash.r024@gmail.com';
const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_SLUG_RE = /^[a-z0-9-]+$/;

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length > 0 && id.length <= 128 && VALID_ID_RE.test(id);
}

function isAdmin(auth: AuthContext | null): boolean {
  return Boolean(
    auth &&
      auth.email_verified === true &&
      (auth.email === OWNER_EMAIL || auth.isAdminDoc === true)
  );
}

function validateProjectCreate(
  auth: AuthContext | null,
  docId: string,
  data: Record<string, unknown>,
  serverTime: number
): boolean {
  if (!isAdmin(auth) || !isValidId(docId)) return false;
  const allowed = [
    'title',
    'subtitle',
    'summary',
    'highlights',
    'techStack',
    'category',
    'impactMetric',
    'imageUrl',
    'liveUrl',
    'repoUrl',
    'featured',
    'published',
    'sortOrder',
    'authorId',
    'createdAt',
    'updatedAt',
  ];
  const required = [
    'title',
    'subtitle',
    'summary',
    'highlights',
    'techStack',
    'category',
    'featured',
    'published',
    'sortOrder',
    'authorId',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => allowed.includes(k))) return false;
  if (data.authorId !== auth?.uid) return false;
  if (data.createdAt !== serverTime || data.updatedAt !== serverTime) return false;
  if (!Array.isArray(data.techStack) || data.techStack.length < 1 || data.techStack.length > 15) return false;
  if (typeof data.techStack[0] !== 'string') return false;
  return true;
}

function validateContactCreate(
  docId: string,
  data: Record<string, unknown>,
  serverTime: number
): boolean {
  if (!isValidId(docId)) return false;
  const required = ['senderName', 'senderEmail', 'subject', 'message', 'status', 'emailNotified', 'createdAt'];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k)) || keys.length !== required.length) return false;
  if (typeof data.senderName !== 'string' || data.senderName.length < 2 || data.senderName.length > 100) return false;
  if (typeof data.senderEmail !== 'string' || !VALID_EMAIL_RE.test(data.senderEmail)) return false;
  if (typeof data.subject !== 'string' || data.subject.length < 2 || data.subject.length > 160) return false;
  if (typeof data.message !== 'string' || data.message.length < 10 || data.message.length > 3000) return false;
  if (data.status !== 'unread') return false;
  if (data.emailNotified !== false) return false;
  if (data.createdAt !== serverTime) return false;
  return true;
}

function validateBlogPostCreate(
  auth: AuthContext | null,
  docId: string,
  data: Record<string, unknown>,
  serverTime: number
): boolean {
  if (!isAdmin(auth) || !isValidId(docId)) return false;
  if (typeof data.slug !== 'string' || !VALID_SLUG_RE.test(data.slug)) return false;
  if (data.authorId !== auth?.uid) return false;
  if (data.createdAt !== serverTime || data.updatedAt !== serverTime) return false;
  return true;
}

// Run Dirty Dozen verification assertions
export function runSecurityRuleInvariants(): void {
  const now = 1797600000000;
  const realAdmin: AuthContext = { uid: 'admin-1', email: OWNER_EMAIL, email_verified: true };
  const unverifiedSpoof: AuthContext = { uid: 'spoof-1', email: OWNER_EMAIL, email_verified: false };

  // 1. Unverified email spoof rejected
  assert.equal(
    validateProjectCreate(unverifiedSpoof, 'proj-1', {
      title: 'Test',
      subtitle: 'Sub',
      summary: 'A valid summary string here.',
      highlights: ['Fast'],
      techStack: ['React'],
      category: 'Full Stack',
      featured: true,
      published: true,
      sortOrder: 1,
      authorId: 'spoof-1',
      createdAt: now,
      updatedAt: now,
    }, now),
    false
  );

  // 2. Shadow field injection rejected
  assert.equal(
    validateProjectCreate(realAdmin, 'proj-1', {
      title: 'Test',
      subtitle: 'Sub',
      summary: 'A valid summary string here.',
      highlights: ['Fast'],
      techStack: ['React'],
      category: 'Full Stack',
      featured: true,
      published: true,
      sortOrder: 1,
      authorId: 'admin-1',
      createdAt: now,
      updatedAt: now,
      isVerified: true,
    }, now),
    false
  );

  // 3. Contact message status spoofing rejected
  assert.equal(
    validateContactCreate('msg-1', {
      senderName: 'Visitor',
      senderEmail: 'visitor@example.com',
      subject: 'Hello',
      message: 'This is a sufficiently long test inquiry.',
      status: 'replied',
      emailNotified: false,
      createdAt: now,
    }, now),
    false
  );

  // 4. Oversized ID poisoning rejected
  assert.equal(isValidId('a'.repeat(300)), false);

  // 5. Author spoofing on blog post rejected
  assert.equal(
    validateBlogPostCreate(realAdmin, 'post-1', {
      slug: 'clean-architecture',
      authorId: 'different-user',
      createdAt: now,
      updatedAt: now,
    }, now),
    false
  );

  // 6. Client-forged timestamp rejected
  assert.equal(
    validateContactCreate('msg-2', {
      senderName: 'Visitor',
      senderEmail: 'visitor@example.com',
      subject: 'Hello',
      message: 'This is a sufficiently long test inquiry.',
      status: 'unread',
      emailNotified: false,
      createdAt: now - 50000,
    }, now),
    false
  );

  // 7. Unbounded techStack rejected
  assert.equal(
    validateProjectCreate(realAdmin, 'proj-2', {
      title: 'Test',
      subtitle: 'Sub',
      summary: 'A valid summary string here.',
      highlights: ['Fast'],
      techStack: new Array(20).fill('React'),
      category: 'Full Stack',
      featured: true,
      published: true,
      sortOrder: 1,
      authorId: 'admin-1',
      createdAt: now,
      updatedAt: now,
    }, now),
    false
  );
}
