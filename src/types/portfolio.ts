export type NavSection = 'home' | 'work' | 'project' | 'experience' | 'blog' | 'contact' | 'admin';

export type ProjectCategory = 'Full Stack' | 'AI & Automation' | 'Frontend' | 'Architecture';

export interface ProfileData {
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

export interface ProjectItem {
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

export interface ExperienceItem {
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

export interface BlogPostItem {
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

export type ContactStatus = 'unread' | 'replied' | 'archived';

export interface ContactMessageItem {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: ContactStatus;
  emailNotified: boolean;
  createdAtLabel: string;
}

export const FIELD_LIMITS = {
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
  CONTACT_NAME: 100,
  CONTACT_EMAIL: 150,
  CONTACT_SUBJECT: 160,
  CONTACT_MESSAGE: 3000,
} as const;

export const VALID_SLUG_REGEX = /^[a-z0-9-]+$/;
export const VALID_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
