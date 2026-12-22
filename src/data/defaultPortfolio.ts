import { BlogPostItem, ExperienceItem, ProfileData, ProjectItem } from '../types/portfolio';

export const HERO_WORKSPACE_IMAGE = '/src/assets/images/hero_engineer_workspace_1797603925628.jpg';

export const DEFAULT_PROFILE: ProfileData = {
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

export const DEFAULT_PROJECTS: ProjectItem[] = [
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

export const DEFAULT_EXPERIENCES: ExperienceItem[] = [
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

export const DEFAULT_BLOG_POSTS: BlogPostItem[] = [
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
