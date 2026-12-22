import {
  BlogPostItem,
  ExperienceItem,
  ProfileData,
  ProjectCategory,
  ProjectItem,
} from '../types/portfolio';

export type Language = 'en' | 'de';

export interface SiteTranslations {
  common: {
    all: string;
    english: string;
    german: string;
    languageLabel: string;
    switchToLight: string;
    switchToDark: string;
    openMenu: string;
    closeMenu: string;
    copy: string;
    copied: string;
    published: string;
    draft: string;
    featured: string;
    cancel: string;
    edit: string;
    delete: string;
    save: string;
  };
  nav: {
    overview: string;
    work: string;
    experience: string;
    thoughts: string;
    contact: string;
  };
  home: {
    heroSublabel: string;
    heroTagline: string;
    heroDesc: string;
    resumePdf: string;
    scrollBioAria: string;
    statementText: string;
    bioPart1: string;
    bioHighlight1: string;
    bioPart2: string;
    bioHighlight2: string;
    bioPart3: string;
    bioHighlight3: string;
    fullExperienceBtn: string;
    featuredProjectEyebrow: string;
    viewLabel: string;
    projectLabel: string;
    manifestoText: string;
    selectedProjectsEyebrow: string;
    viewProject: string;
    viewAllWork: string;
    expertiseEyebrow: string;
    expertiseTracks: {
      index: string;
      title: string;
      description: string;
      items: string[];
    }[];
    metricsEyebrow: string;
    metric1Label: string;
    metric1Items: string[];
    metric2Label: string;
    metric2Items: string[];
    metric3Label: string;
    metric3Items: string[];
    thoughtsEyebrow: string;
    allThoughts: string;
    expCardBody: string;
    eduCardBody: string;
    cgpaLabel: string;
  };
  work: {
    eyebrow: string;
    title: string;
    description: string;
    grid: string;
    index: string;
    emptyState: string;
    searchPlaceholder: string;
    searchAria: string;
    showingPrefix: string;
    showingOf: string;
    projectsLabel: string;
    perPageLabel: string;
    allItems: string;
    previousPage: string;
    nextPage: string;
    pageLabel: string;
    clearFilters: string;
    totalProjectsLabel: string;
    categoriesLabel: string;
    featuredLabel: string;
    colNo: string;
    colProject: string;
    colCategory: string;
    colStack: string;
    colOutcome: string;
    inspect: string;
    caseStudy: string;
  };
  project: {
    backToWork: string;
    caseStudyLabel: string;
    liveDemo: string;
    sourceCode: string;
    discipline: string;
    measuredOutcome: string;
    productionDelivered: string;
    primaryStack: string;
    section01: string;
    section02: string;
    section03: string;
    ctaEyebrow: string;
    ctaTitle: string;
    ctaButton: string;
    nextCaseStudy: string;
    previousPrefix: string;
    viewProject: string;
  };
  experience: {
    eyebrow: string;
    title: string;
    viewPdf: string;
    downloadResume: string;
    statExperienceLabel: string;
    statExperienceValue: string;
    statRolesLabel: string;
    statStackLabel: string;
    statLanguagesLabel: string;
    sectionTimeline: string;
    timelineHeading: string;
    sectionCapabilities: string;
    capabilitiesHeading: string;
    skillsFrontend: string;
    skillsTools: string;
    skillsDesign: string;
    sectionAcademic: string;
    educationHeading: string;
    cgpaLabel: string;
    languagesHeading: string;
    sectionDelivery: string;
    deliveryHeading: string;
    deliveryPillars: {
      index: string;
      title: string;
      description: string;
    }[];
    keyResponsibilities: string;
    coreStack: string;
  };
  blog: {
    eyebrow: string;
    title: string;
    description: string;
    searchPlaceholder: string;
    searchAria: string;
    emptyState: string;
    read: string;
    featuredArticle: string;
    totalArticlesLabel: string;
    showingPrefix: string;
    showingOf: string;
    articlesLabel: string;
    previousPage: string;
    nextPage: string;
    clearFilters: string;
    backToArticles: string;
    closeAria: string;
    topicsLabel: string;
  };
  contact: {
    eyebrow: string;
    title: string;
    description: string;
    availabilityLabel: string;
    localTimeLabel: string;
    responseLabel: string;
    responseValue: string;
    directTitle: string;
    directSubtitle: string;
    emailLabel: string;
    phoneLabel: string;
    locationLabel: string;
    socialLabel: string;
    resumeLink: string;
    topicsLabel: string;
    topics: string[];
    formEyebrow: string;
    formTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    emailInputLabel: string;
    emailPlaceholder: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    charactersLabel: string;
    sendBtn: string;
    sendingBtn: string;
    receivedTitle: string;
    sendAnother: string;
    validationName: string;
    validationEmail: string;
    validationSubject: string;
    validationMessage: string;
    savedOnlyDetail: string;
    emailedDetail: string;
    fallbackDetail: string;
    submitError: string;
  };
  footer: {
    haveProject: string;
    sendMessage: string;
    remoteLabel: string;
    currentTime: string;
    resumePdf: string;
    work: string;
    thoughts: string;
    countryIndia: string;
  };
  admin: {
    checkingAuth: string;
    eyebrow: string;
    studioTitle: string;
    studioSubtitle: string;
    studioSideTitle: string;
    studioSideDesc: string;
    studioProtectedLabel: string;
    studioSessionLabel: string;
    studioLocalTimeLabel: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    signInBtn: string;
    signingInBtn: string;
    forgotPassword: string;
    resetSentPrefix: string;
    enterEmailForReset: string;
    validationEmail: string;
    validationPassword: string;
    errInvalidCredentials: string;
    errEmailDisabled: string;
    errTooManyRequests: string;
    verifyTitle: string;
    verifyDescPrefix: string;
    verifyDescSuffix: string;
    resendVerification: string;
    refreshStatus: string;
    verificationSent: string;
    accessRestricted: string;
    signedInAs: string;
    ownerOnlyPrefix: string;
    ownerOnlySuffix: string;
    signOutSwitch: string;
    cmsEyebrow: string;
    panelTitle: string;
    initCloud: string;
    signOut: string;
    backToSite: string;
    tabs: {
      projects: string;
      experience: string;
      blog: string;
      site: string;
      profile: string;
      inbox: string;
    };
    manageProjects: string;
    newProject: string;
    saveProject: string;
    manageExperience: string;
    addRole: string;
    saveExperience: string;
    blogStudio: string;
    newArticle: string;
    saveArticle: string;
    profileTitle: string;
    saveProfile: string;
    inboxTitle: string;
    inboxEmpty: string;
    replyEmail: string;
    markReplied: string;
    archive: string;
    languagesLabel: string;
  };
  categories: Record<'All' | ProjectCategory, string>;
}

export const TRANSLATIONS: Record<Language, SiteTranslations> = {
  en: {
    common: {
      all: 'All',
      english: 'EN',
      german: 'DE',
      languageLabel: 'Select language',
      switchToLight: 'Switch to light theme',
      switchToDark: 'Switch to dark theme',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
      copy: 'Copy',
      copied: 'Copied',
      published: 'Published',
      draft: 'Draft',
      featured: 'Featured',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      save: 'Save',
    },
    nav: {
      overview: 'Overview',
      work: 'Work',
      experience: 'Experience',
      thoughts: 'Thoughts',
      contact: 'Contact',
    },
    home: {
      heroSublabel: 'PORTFOLIO',
      heroTagline: 'SOFTWARE ENGINEER CRAFTING SCALABLE WEB EXPERIENCES',
      heroDesc:
        'Full-stack & frontend interfaces built with React, Next.js, TypeScript, GSAP, and Node.js.',
      resumePdf: 'Resume PDF',
      scrollBioAria: 'Scroll to biography',
      statementText:
        'Software engineer with 1+ years of experience building responsive, scalable web applications using React.js, Next.js, Angular, and TypeScript—pairing mobile-first architecture with GSAP and Framer Motion.',
      bioPart1: 'Experienced in developing ',
      bioHighlight1: 'mobile-first interfaces',
      bioPart2: ', optimizing website performance with ',
      bioHighlight2: 'lazy loading (~40% faster)',
      bioPart3: ', and maintaining full-stack products across ',
      bioHighlight3: 'React.js, Next.js, Node.js, PHP, MySQL, and MongoDB',
      fullExperienceBtn: 'Full Experience',
      featuredProjectEyebrow: 'Featured Project',
      viewLabel: 'View',
      projectLabel: 'Project',
      manifestoText:
        "I've built full-stack web applications, workflow automations, and expressive interfaces engineered for clarity and speed.",
      selectedProjectsEyebrow: 'Selected Projects',
      viewProject: 'View project',
      viewAllWork: 'View all work',
      expertiseEyebrow: 'Engineering Expertise',
      expertiseTracks: [
        {
          index: '01',
          title: 'Frontend & UI Architecture',
          description:
            'Architecting mobile-first, accessible interfaces and reusable component systems engineered for maintainability and speed.',
          items: [
            'REACT.JS & NEXT.JS',
            'TYPESCRIPT & JAVASCRIPT',
            'ANGULAR ENTERPRISE SPAS',
            'HTML5 · CSS3 · TAILWIND CSS',
          ],
        },
        {
          index: '02',
          title: 'Motion & Interaction Design',
          description:
            'Crafting fluid, 60fps scroll choreography and tactile micro-interactions strictly using GPU-composited transforms.',
          items: [
            'GSAP & SCROLLTRIGGER',
            'FRAMER MOTION SPRINGS',
            'MATERIAL-UI & FIGMA',
            'THREE.JS 3D SCENES',
          ],
        },
        {
          index: '03',
          title: 'Full-Stack & Databases',
          description:
            'Designing secure RESTful APIs and structured data models across relational SQL tables and document databases.',
          items: [
            'NODE.JS & PHP BACKENDS',
            'RESTFUL API INTEGRATION',
            'MYSQL & MONGODB DATABASES',
            'LAZY LOADING (~40% FASTER)',
          ],
        },
        {
          index: '04',
          title: 'Delivery & Collaboration',
          description:
            'Shipping reliable web applications through agile code reviews, endpoint testing, and continuous cloud deployments.',
          items: [
            'AGILE CODE REVIEWS',
            'GITHUB & POSTMAN QA',
            'VERCEL & NETLIFY DEPLOY',
            'PERFORMANCE OPTIMIZATION',
          ],
        },
      ],
      metricsEyebrow: 'Metric Highlights',
      metric1Label: 'Performance Gain',
      metric1Items: [
        'Lazy Loading Optimization',
        'E-Learning Video Streaming',
        'Course Progress Tracking',
      ],
      metric2Label: 'Manual Effort Reduced',
      metric2Items: [
        'AI Marketing Agent Workflows',
        'Automated Lead Generation',
        'Real-Time Campaign Dashboard',
      ],
      metric3Label: 'B.Tech IT · 2020 – 2024',
      metric3Items: [
        'Year Production Experience',
        'Full-Stack Case Studies',
        'English, Tamil & German (A2)',
      ],
      thoughtsEyebrow: 'Thoughts & Highlights',
      allThoughts: 'All Thoughts',
      expCardBody:
        'Developed full-stack applications using PHP, Node.js, React.js, and Next.js while designing RESTful APIs and optimizing performance in agile engineering teams.',
      eduCardBody:
        'Completed B.Tech in Information Technology with a 7.78 CGPA—building strong engineering fundamentals in responsive web systems, algorithms, and software design.',
      cgpaLabel: 'CGPA',
    },
    work: {
      eyebrow: 'Selected Works',
      title: 'Case Studies & Engineering Work',
      description:
        'Full-stack platforms, workflow automation dashboards, and responsive consumer interfaces built with measurable outcomes.',
      grid: 'Grid',
      index: 'Index',
      emptyState: 'No published projects matched your current search or filter.',
      searchPlaceholder: 'Search projects or tech stack...',
      searchAria: 'Search projects',
      showingPrefix: 'Showing',
      showingOf: 'of',
      projectsLabel: 'projects',
      perPageLabel: 'Per page',
      allItems: 'All',
      previousPage: 'Previous',
      nextPage: 'Next',
      pageLabel: 'Page',
      clearFilters: 'Clear filters',
      totalProjectsLabel: 'Published Work',
      categoriesLabel: 'Disciplines',
      featuredLabel: 'Featured',
      colNo: 'No.',
      colProject: 'Project',
      colCategory: 'Category',
      colStack: 'Core Stack',
      colOutcome: 'Outcome',
      inspect: 'Inspect',
      caseStudy: 'Case study',
    },
    project: {
      backToWork: 'Back to Work',
      caseStudyLabel: 'Case Study',
      liveDemo: 'Live Demo',
      sourceCode: 'Source Code',
      discipline: 'Discipline',
      measuredOutcome: 'Measured Outcome',
      productionDelivered: 'Production Delivered',
      primaryStack: 'Primary Stack',
      section01: '01 / Architecture & Scope',
      section02: '02 / Execution & Impact',
      section03: '03 / Technology Stack',
      ctaEyebrow: 'Interested in similar work?',
      ctaTitle: "Let's build your next web product.",
      ctaButton: 'Start a conversation',
      nextCaseStudy: 'Next Case Study',
      previousPrefix: 'Previous',
      viewProject: 'View Project',
    },
    experience: {
      eyebrow: 'Curriculum Vitae',
      title: 'Experience & Capabilities',
      viewPdf: 'View PDF',
      downloadResume: 'Download Resume',
      statExperienceLabel: 'Production Tenure',
      statExperienceValue: '1+ Year',
      statRolesLabel: 'Shipped Roles',
      statStackLabel: 'Core Technologies',
      statLanguagesLabel: 'Spoken Languages',
      sectionTimeline: '01 / Career Timeline',
      timelineHeading: 'Professional Experience',
      sectionCapabilities: '02 / Technical Matrix',
      capabilitiesHeading: 'Engineering Stack',
      skillsFrontend: 'Frontend Engineering',
      skillsTools: 'Tools, Motion & Cloud',
      skillsDesign: 'Design Systems',
      sectionAcademic: '03 / Academic & Languages',
      educationHeading: 'Education',
      cgpaLabel: 'CGPA',
      languagesHeading: 'Languages',
      sectionDelivery: '04 / How I Build',
      deliveryHeading: 'Engineering Approach',
      deliveryPillars: [
        {
          index: '01',
          title: 'Scalable UI Systems',
          description:
            'Reusable TypeScript components with strict layout discipline, accessible markup, and mobile-first responsiveness.',
        },
        {
          index: '02',
          title: 'Performance-First Delivery',
          description:
            'Bundle splitting, lazy hydration, and lean REST API integration proven to reduce load overhead by up to ~40%.',
        },
        {
          index: '03',
          title: 'Fluid Motion Craft',
          description:
            'Compositor-safe GSAP and Framer Motion transitions built strictly for 60fps interaction clarity and polish.',
        },
      ],
      keyResponsibilities: 'Key Responsibilities & Impact',
      coreStack: 'Core Technologies',
    },
    blog: {
      eyebrow: 'Thoughts',
      title: 'Thoughts on Frontend, Motion & Full-Stack Systems',
      description:
        'Deep dives from production work across React, Next.js performance tuning, GSAP/Framer Motion choreography, and RESTful API architecture.',
      searchPlaceholder: 'Search articles or tags...',
      searchAria: 'Search blog articles',
      emptyState: 'No published articles matched your search.',
      read: 'Read article',
      featuredArticle: 'Featured Essay',
      totalArticlesLabel: 'Published Essays',
      showingPrefix: 'Showing',
      showingOf: 'of',
      articlesLabel: 'articles',
      previousPage: 'Previous',
      nextPage: 'Next',
      clearFilters: 'Reset search',
      backToArticles: 'Back to articles',
      closeAria: 'Close article reader',
      topicsLabel: 'Topics',
    },
    contact: {
      eyebrow: 'Get in Touch',
      title: 'Let’s Build Something Lasting.',
      description:
        'Open to full-time software engineering roles, full-stack product builds, and technical collaborations across Bengaluru and remote teams.',
      availabilityLabel: 'Availability',
      localTimeLabel: 'Local Time (IST)',
      responseLabel: 'Typical Reply',
      responseValue: 'Within 24 hrs',
      directTitle: 'Direct Channels',
      directSubtitle: 'Reach out directly via email, phone, or social links.',
      emailLabel: 'Email',
      phoneLabel: 'Phone',
      locationLabel: 'Location',
      socialLabel: 'Profiles',
      resumeLink: 'Resume PDF',
      topicsLabel: 'Quick Topic',
      topics: [
        'Full-Stack Role',
        'Frontend Engineering',
        'Freelance Project',
        'Collaboration',
      ],
      formEyebrow: '01 / Inquiry Brief',
      formTitle: 'Send a Direct Message',
      nameLabel: 'Your Name',
      namePlaceholder: 'Alex Rivera',
      emailInputLabel: 'Email Address',
      emailPlaceholder: 'alex@company.com',
      subjectLabel: 'Subject',
      subjectPlaceholder: 'Full-Stack Software Engineer Opportunity',
      messageLabel: 'Message',
      messagePlaceholder: 'Tell me about the team, project scope, timeline, or role...',
      charactersLabel: 'chars',
      sendBtn: 'Send Message',
      sendingBtn: 'Sending...',
      receivedTitle: 'Message received',
      sendAnother: 'Send another message',
      validationName: 'Please enter your name (at least 2 characters).',
      validationEmail: 'Please enter a valid email address.',
      validationSubject: 'Please enter a subject.',
      validationMessage: 'Please share a message of at least 10 characters.',
      savedOnlyDetail: 'Your message was saved to the Admin Inbox.',
      emailedDetail:
        'Your message was sent via email notification and logged in the Admin Inbox.',
      fallbackDetail:
        'Your message was saved in the Admin Inbox. Configure SMTP or Resend environment keys to activate instant outbound email.',
      submitError: 'Unable to submit message right now.',
    },
    footer: {
      haveProject: 'Have a project?',
      sendMessage: 'Send a message',
      remoteLabel: 'Bengaluru & Remote',
      currentTime: 'My current time',
      resumePdf: 'Resume PDF',
      work: 'Work',
      thoughts: 'Thoughts',
      countryIndia: 'India',
    },
    admin: {
      checkingAuth: 'Checking authentication...',
      eyebrow: 'Private Workspace',
      studioTitle: 'Admin Sign In',
      studioSubtitle:
        'Enter your authorized email and password to manage projects, work experience, articles, profile details, and contact inquiries.',
      studioSideTitle: 'Portfolio Content Studio',
      studioSideDesc:
        'Protected management console for case studies, career timeline, thoughts archive, languages, and incoming inquiries.',
      studioProtectedLabel: 'Auth Method',
      studioSessionLabel: 'Email & Password',
      studioLocalTimeLabel: 'Local Time (IST)',
      emailLabel: 'Email Address',
      emailPlaceholder: 'jayaprakash.r024@gmail.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      signInBtn: 'Sign In',
      signingInBtn: 'Signing in...',
      forgotPassword: 'Forgot password?',
      resetSentPrefix: 'Password reset link sent to',
      enterEmailForReset: 'Enter your email address first to receive a password reset link.',
      validationEmail: 'Please enter a valid email address.',
      validationPassword: 'Please enter your password.',
      errInvalidCredentials: 'Invalid email or password. Please check your credentials and try again.',
      errEmailDisabled:
        'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.',
      errTooManyRequests: 'Too many failed attempts. Please wait a moment and try again.',
      verifyTitle: 'Verify Your Email',
      verifyDescPrefix: 'You are signed in as',
      verifyDescSuffix:
        'Please verify your email address once before accessing Firestore editing controls.',
      resendVerification: 'Send Verification Email',
      refreshStatus: 'I’ve Verified — Refresh',
      verificationSent: 'Verification email sent. Check your inbox, then click Refresh.',
      accessRestricted: 'Access Restricted',
      signedInAs: 'Signed in as',
      ownerOnlyPrefix: 'Only verified owner account',
      ownerOnlySuffix: 'can modify portfolio content.',
      signOutSwitch: 'Sign out & switch account',
      cmsEyebrow: 'Portfolio CMS',
      panelTitle: 'Admin Edit Panel',
      initCloud: 'Initialize Cloud CMS',
      signOut: 'Sign out',
      backToSite: 'Back to Portfolio',
      tabs: {
        projects: 'Projects',
        experience: 'Experience',
        blog: 'Thoughts',
        site: 'Site & Media',
        profile: 'Profile & Links',
        inbox: 'Inbox',
      },
      manageProjects: 'Manage Projects',
      newProject: 'New Project',
      saveProject: 'Save Project',
      manageExperience: 'Manage Experience',
      addRole: 'Add Role',
      saveExperience: 'Save Experience',
      blogStudio: 'Thoughts Studio',
      newArticle: 'New Article',
      saveArticle: 'Save Article',
      profileTitle: 'Profile & Resume Details',
      saveProfile: 'Save Profile',
      inboxTitle: 'Contact Inquiries',
      inboxEmpty:
        'No inquiries received yet. Messages submitted via the Contact form appear here.',
      replyEmail: 'Reply via Email',
      markReplied: 'Mark Replied',
      archive: 'Archive',
      languagesLabel: 'Languages (one per line)',
    },
    categories: {
      All: 'All',
      'Full Stack': 'Full Stack',
      'AI & Automation': 'AI & Automation',
      Frontend: 'Frontend',
      Architecture: 'Architecture',
    },
  },
  de: {
    common: {
      all: 'Alle',
      english: 'EN',
      german: 'DE',
      languageLabel: 'Sprache auswählen',
      switchToLight: 'Zum hellen Design wechseln',
      switchToDark: 'Zum dunklen Design wechseln',
      openMenu: 'Navigationsmenü öffnen',
      closeMenu: 'Navigationsmenü schließen',
      copy: 'Kopieren',
      copied: 'Kopiert',
      published: 'Veröffentlicht',
      draft: 'Entwurf',
      featured: 'Hervorgehoben',
      cancel: 'Abbrechen',
      edit: 'Bearbeiten',
      delete: 'Löschen',
      save: 'Speichern',
    },
    nav: {
      overview: 'Übersicht',
      work: 'Projekte',
      experience: 'Erfahrung',
      thoughts: 'Beiträge',
      contact: 'Kontakt',
    },
    home: {
      heroSublabel: 'PORTFOLIO',
      heroTagline: 'SOFTWAREENTWICKLER FÜR SKALIERBARE WEBANWENDUNGEN',
      heroDesc:
        'Full-Stack- und Frontend-Oberflächen mit React, Next.js, TypeScript, GSAP und Node.js.',
      resumePdf: 'Lebenslauf PDF',
      scrollBioAria: 'Zur Biografie scrollen',
      statementText:
        'Softwareentwickler mit über 1 Jahr Erfahrung im Aufbau responsiver, skalierbarer Webanwendungen mit React.js, Next.js, Angular und TypeScript – Mobile-First-Architektur kombiniert mit GSAP und Framer Motion.',
      bioPart1: 'Erfahren in der Entwicklung von ',
      bioHighlight1: 'Mobile-First-Oberflächen',
      bioPart2: ', Performance-Optimierung mittels ',
      bioHighlight2: 'Lazy Loading (~40 % schneller)',
      bioPart3: ' sowie der Wartung von Full-Stack-Produkten mit ',
      bioHighlight3: 'React.js, Next.js, Node.js, PHP, MySQL und MongoDB',
      fullExperienceBtn: 'Gesamte Erfahrung',
      featuredProjectEyebrow: 'Ausgewähltes Projekt',
      viewLabel: 'Projekt',
      projectLabel: 'ansehen',
      manifestoText:
        'Ich entwickle Full-Stack-Webanwendungen, Workflow-Automatisierungen und ausdrucksstarke Benutzeroberflächen mit Fokus auf Klarheit und Geschwindigkeit.',
      selectedProjectsEyebrow: 'Ausgewählte Projekte',
      viewProject: 'Projekt ansehen',
      viewAllWork: 'Alle Projekte ansehen',
      expertiseEyebrow: 'Technische Expertise',
      expertiseTracks: [
        {
          index: '01',
          title: 'Frontend- & UI-Architektur',
          description:
            'Entwicklung barrierefreier Mobile-First-Oberflächen und wiederverwendbarer Komponentensysteme für langfristige Wartbarkeit und Geschwindigkeit.',
          items: [
            'REACT.JS & NEXT.JS',
            'TYPESCRIPT & JAVASCRIPT',
            'ANGULAR ENTERPRISE SPAS',
            'HTML5 · CSS3 · TAILWIND CSS',
          ],
        },
        {
          index: '02',
          title: 'Motion- & Interaktionsdesign',
          description:
            'Flüssige 60fps-Scroll-Choreografien und präzise Mikro-Interaktionen ausschließlich über GPU-beschleunigte Transformationen.',
          items: [
            'GSAP & SCROLLTRIGGER',
            'FRAMER MOTION SPRINGS',
            'MATERIAL-UI & FIGMA',
            'THREE.JS 3D-SZENEN',
          ],
        },
        {
          index: '03',
          title: 'Full-Stack & Datenbanken',
          description:
            'Design sicherer REST-APIs und strukturierter Datenmodelle in relationalen SQL-Tabellen und Dokumentdatenbanken.',
          items: [
            'NODE.JS & PHP BACKENDS',
            'RESTFUL API-INTEGRATION',
            'MYSQL & MONGODB DATENBANKEN',
            'LAZY LOADING (~40 % SCHNELLER)',
          ],
        },
        {
          index: '04',
          title: 'Delivery & Zusammenarbeit',
          description:
            'Zuverlässige Auslieferung von Webanwendungen durch agile Code-Reviews, API-Tests und kontinuierliche Cloud-Deployments.',
          items: [
            'AGILE CODE-REVIEWS',
            'GITHUB & POSTMAN QA',
            'VERCEL & NETLIFY DEPLOY',
            'PERFORMANCE-OPTIMIERUNG',
          ],
        },
      ],
      metricsEyebrow: 'Kennzahlen & Highlights',
      metric1Label: 'Performance-Steigerung',
      metric1Items: [
        'Lazy-Loading-Optimierung',
        'E-Learning-Video-Streaming',
        'Kursfortschrittsverfolgung',
      ],
      metric2Label: 'Weniger manueller Aufwand',
      metric2Items: [
        'KI-Marketing-Agent-Workflows',
        'Automatisierte Lead-Generierung',
        'Echtzeit-Kampagnen-Dashboard',
      ],
      metric3Label: 'B.Tech IT · 2020 – 2024',
      metric3Items: [
        'Jahr Praxiserfahrung',
        'Full-Stack-Fallstudien',
        'Englisch, Tamil & Deutsch (A2)',
      ],
      thoughtsEyebrow: 'Beiträge & Highlights',
      allThoughts: 'Alle Beiträge',
      expCardBody:
        'Entwicklung von Full-Stack-Anwendungen mit PHP, Node.js, React.js und Next.js sowie Design von REST-APIs und Performance-Optimierung in agilen Teams.',
      eduCardBody:
        'Abschluss B.Tech in Informationstechnologie mit 7,78 CGPA – fundierte Grundlagen in responsiven Websystemen, Algorithmen und Softwaredesign.',
      cgpaLabel: 'CGPA',
    },
    work: {
      eyebrow: 'Ausgewählte Arbeiten',
      title: 'Fallstudien & Engineering-Projekte',
      description:
        'Full-Stack-Plattformen, Automatisierungs-Dashboards und responsive Benutzeroberflächen mit messbaren Ergebnissen.',
      grid: 'Raster',
      index: 'Liste',
      emptyState: 'Keine veröffentlichten Projekte entsprechen Ihrer Suche oder Auswahl.',
      searchPlaceholder: 'Projekte oder Stack suchen...',
      searchAria: 'Projekte durchsuchen',
      showingPrefix: 'Zeige',
      showingOf: 'von',
      projectsLabel: 'Projekten',
      perPageLabel: 'Pro Seite',
      allItems: 'Alle',
      previousPage: 'Zurück',
      nextPage: 'Weiter',
      pageLabel: 'Seite',
      clearFilters: 'Filter zurücksetzen',
      totalProjectsLabel: 'Veröffentlichte Projekte',
      categoriesLabel: 'Disziplinen',
      featuredLabel: 'Hervorgehoben',
      colNo: 'Nr.',
      colProject: 'Projekt',
      colCategory: 'Kategorie',
      colStack: 'Technologie-Stack',
      colOutcome: 'Ergebnis',
      inspect: 'Ansehen',
      caseStudy: 'Fallstudie',
    },
    project: {
      backToWork: 'Zurück zu den Projekten',
      caseStudyLabel: 'Fallstudie',
      liveDemo: 'Live-Demo',
      sourceCode: 'Quellcode',
      discipline: 'Disziplin',
      measuredOutcome: 'Messbares Ergebnis',
      productionDelivered: 'Produktiv ausgeliefert',
      primaryStack: 'Haupt-Stack',
      section01: '01 / Architektur & Umfang',
      section02: '02 / Umsetzung & Wirkung',
      section03: '03 / Technologie-Stack',
      ctaEyebrow: 'Interesse an ähnlicher Arbeit?',
      ctaTitle: 'Lassen Sie uns Ihr nächstes Webprodukt bauen.',
      ctaButton: 'Gespräch starten',
      nextCaseStudy: 'Nächste Fallstudie',
      previousPrefix: 'Vorheriges',
      viewProject: 'Projekt ansehen',
    },
    experience: {
      eyebrow: 'Lebenslauf',
      title: 'Erfahrung & Kompetenzen',
      viewPdf: 'PDF ansehen',
      downloadResume: 'Lebenslauf herunterladen',
      statExperienceLabel: 'Praxiserfahrung',
      statExperienceValue: '1+ Jahr',
      statRolesLabel: 'Berufliche Rollen',
      statStackLabel: 'Kerntechnologien',
      statLanguagesLabel: 'Sprachen',
      sectionTimeline: '01 / Beruflicher Werdegang',
      timelineHeading: 'Berufserfahrung',
      sectionCapabilities: '02 / Technische Matrix',
      capabilitiesHeading: 'Engineering-Stack',
      skillsFrontend: 'Frontend-Entwicklung',
      skillsTools: 'Tools, Motion & Cloud',
      skillsDesign: 'Design-Systeme',
      sectionAcademic: '03 / Ausbildung & Sprachen',
      educationHeading: 'Ausbildung',
      cgpaLabel: 'CGPA',
      languagesHeading: 'Sprachen',
      sectionDelivery: '04 / Arbeitsweise',
      deliveryHeading: 'Engineering-Ansatz',
      deliveryPillars: [
        {
          index: '01',
          title: 'Skalierbare UI-Systeme',
          description:
            'Wiederverwendbare TypeScript-Komponenten mit klarer Layout-Struktur, Barrierefreiheit und Mobile-First-Design.',
        },
        {
          index: '02',
          title: 'Performance-orientiert',
          description:
            'Bundle-Splitting, Lazy Hydration und schlanke REST-APIs, die Ladezeiten nachweislich um bis zu ~40 % reduzieren.',
        },
        {
          index: '03',
          title: 'Präzise Motion-Qualität',
          description:
            'GPU-beschleunigte GSAP- und Framer-Motion-Übergänge für flüssige 60fps-Interaktionen und klare Benutzerführung.',
        },
      ],
      keyResponsibilities: 'Hauptaufgaben & Ergebnisse',
      coreStack: 'Eingesetzte Technologien',
    },
    blog: {
      eyebrow: 'Beiträge',
      title: 'Einblicke zu Frontend, Motion & Full-Stack-Systemen',
      description:
        'Praxisberichte aus der Entwicklung mit React, Next.js Performance-Optimierung, GSAP/Framer Motion und RESTful API-Architektur.',
      searchPlaceholder: 'Beiträge oder Tags suchen...',
      searchAria: 'Blogbeiträge durchsuchen',
      emptyState: 'Keine veröffentlichten Beiträge entsprechen Ihrer Suche.',
      read: 'Beitrag lesen',
      featuredArticle: 'Ausgewählter Beitrag',
      totalArticlesLabel: 'Veröffentlichte Beiträge',
      showingPrefix: 'Zeige',
      showingOf: 'von',
      articlesLabel: 'Beiträgen',
      previousPage: 'Zurück',
      nextPage: 'Weiter',
      clearFilters: 'Suche zurücksetzen',
      backToArticles: 'Zurück zu den Beiträgen',
      closeAria: 'Artikelansicht schließen',
      topicsLabel: 'Themen',
    },
    contact: {
      eyebrow: 'Kontakt aufnehmen',
      title: 'Lassen Sie uns etwas Bleibendes bauen.',
      description:
        'Offen für Festanstellungen als Softwareentwickler, Full-Stack-Webprodukte und technische Zusammenarbeit in Bengaluru sowie remote.',
      availabilityLabel: 'Verfügbarkeit',
      localTimeLabel: 'Ortszeit (IST)',
      responseLabel: 'Übliche Antwort',
      responseValue: 'Innerhalb 24 Std.',
      directTitle: 'Direktkanäle',
      directSubtitle: 'Direkt erreichbar per E-Mail, Telefon oder Profil-Links.',
      emailLabel: 'E-Mail',
      phoneLabel: 'Telefon',
      locationLabel: 'Standort',
      socialLabel: 'Profile',
      resumeLink: 'Lebenslauf PDF',
      topicsLabel: 'Schnellthema',
      topics: [
        'Full-Stack-Position',
        'Frontend-Entwicklung',
        'Freelance-Projekt',
        'Zusammenarbeit',
      ],
      formEyebrow: '01 / Anfrage',
      formTitle: 'Direkte Nachricht senden',
      nameLabel: 'Ihr Name',
      namePlaceholder: 'Max Mustermann',
      emailInputLabel: 'E-Mail-Adresse',
      emailPlaceholder: 'max@unternehmen.de',
      subjectLabel: 'Betreff',
      subjectPlaceholder: 'Anfrage zu Full-Stack-Softwareentwicklung',
      messageLabel: 'Nachricht',
      messagePlaceholder: 'Erzählen Sie kurz vom Team, Projektumfang, Zeitplan oder der Position...',
      charactersLabel: 'Zeichen',
      sendBtn: 'Nachricht senden',
      sendingBtn: 'Wird gesendet...',
      receivedTitle: 'Nachricht erhalten',
      sendAnother: 'Weitere Nachricht senden',
      validationName: 'Bitte geben Sie Ihren Namen ein (mindestens 2 Zeichen).',
      validationEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
      validationSubject: 'Bitte geben Sie einen Betreff ein.',
      validationMessage: 'Bitte schreiben Sie eine Nachricht mit mindestens 10 Zeichen.',
      savedOnlyDetail: 'Ihre Nachricht wurde im Admin-Posteingang gespeichert.',
      emailedDetail:
        'Ihre Nachricht wurde per E-Mail-Benachrichtigung gesendet und im Admin-Posteingang protokolliert.',
      fallbackDetail:
        'Ihre Nachricht wurde im Admin-Posteingang gespeichert. Konfigurieren Sie SMTP- oder Resend-Schlüssel für sofortigen E-Mail-Versand.',
      submitError: 'Nachricht konnte derzeit nicht gesendet werden.',
    },
    footer: {
      haveProject: 'Ein Projekt geplant?',
      sendMessage: 'Nachricht senden',
      remoteLabel: 'Bengaluru & Remote',
      currentTime: 'Meine aktuelle Ortszeit',
      resumePdf: 'Lebenslauf PDF',
      work: 'Projekte',
      thoughts: 'Beiträge',
      countryIndia: 'Indien',
    },
    admin: {
      checkingAuth: 'Authentifizierung wird geprüft...',
      eyebrow: 'Geschützter Bereich',
      studioTitle: 'Admin-Anmeldung',
      studioSubtitle:
        'Melden Sie sich mit Ihrer autorisierten E-Mail-Adresse und Ihrem Passwort an, um Projekte, Erfahrung, Beiträge, Profil und Anfragen zu verwalten.',
      studioSideTitle: 'Portfolio Content Studio',
      studioSideDesc:
        'Geschützte Verwaltungsoberfläche für Fallstudien, Werdegang, Beiträge, Sprachen und eingehende Kontaktanfragen.',
      studioProtectedLabel: 'Anmeldeart',
      studioSessionLabel: 'E-Mail & Passwort',
      studioLocalTimeLabel: 'Ortszeit (IST)',
      emailLabel: 'E-Mail-Adresse',
      emailPlaceholder: 'jayaprakash.r024@gmail.com',
      passwordLabel: 'Passwort',
      passwordPlaceholder: 'Passwort eingeben',
      showPassword: 'Passwort anzeigen',
      hidePassword: 'Passwort verbergen',
      signInBtn: 'Anmelden',
      signingInBtn: 'Anmeldung läuft...',
      forgotPassword: 'Passwort vergessen?',
      resetSentPrefix: 'Link zum Zurücksetzen gesendet an',
      enterEmailForReset: 'Bitte geben Sie zuerst Ihre E-Mail-Adresse ein.',
      validationEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
      validationPassword: 'Bitte geben Sie Ihr Passwort ein.',
      errInvalidCredentials: 'Ungültige E-Mail-Adresse oder falsches Passwort.',
      errEmailDisabled:
        'E-Mail/Passwort-Anmeldung ist in der Firebase Console noch nicht aktiviert. Aktivieren Sie sie unter Authentication → Sign-in method.',
      errTooManyRequests: 'Zu viele Fehlversuche. Bitte warten Sie einen Moment.',
      verifyTitle: 'E-Mail bestätigen',
      verifyDescPrefix: 'Sie sind angemeldet als',
      verifyDescSuffix:
        'Bitte bestätigen Sie Ihre E-Mail-Adresse einmalig, um das Portfolio zu bearbeiten.',
      resendVerification: 'Bestätigungs-E-Mail senden',
      refreshStatus: 'Bestätigt — Aktualisieren',
      verificationSent: 'Bestätigungs-E-Mail gesendet. Postfach prüfen und dann aktualisieren.',
      accessRestricted: 'Zugriff eingeschränkt',
      signedInAs: 'Angemeldet als',
      ownerOnlyPrefix: 'Nur das verifizierte Eigentümerkonto',
      ownerOnlySuffix: 'darf Portfolio-Inhalte bearbeiten.',
      signOutSwitch: 'Abmelden & Konto wechseln',
      cmsEyebrow: 'Portfolio-CMS',
      panelTitle: 'Admin-Bearbeitungsbereich',
      initCloud: 'Cloud-CMS initialisieren',
      signOut: 'Abmelden',
      backToSite: 'Zurück zum Portfolio',
      tabs: {
        projects: 'Projekte',
        experience: 'Erfahrung',
        blog: 'Beiträge',
        site: 'Inhalte & Medien',
        profile: 'Profil & Links',
        inbox: 'Posteingang',
      },
      manageProjects: 'Projekte verwalten',
      newProject: 'Neues Projekt',
      saveProject: 'Projekt speichern',
      manageExperience: 'Erfahrung verwalten',
      addRole: 'Position hinzufügen',
      saveExperience: 'Erfahrung speichern',
      blogStudio: 'Beitrags-Studio',
      newArticle: 'Neuer Beitrag',
      saveArticle: 'Beitrag speichern',
      profileTitle: 'Profil & Lebenslaufdaten',
      saveProfile: 'Profil speichern',
      inboxTitle: 'Kontaktanfragen',
      inboxEmpty:
        'Noch keine Anfragen eingegangen. Nachrichten aus dem Kontaktformular erscheinen hier.',
      replyEmail: 'Per E-Mail antworten',
      markReplied: 'Als beantwortet markieren',
      archive: 'Archivieren',
      languagesLabel: 'Sprachen (eine pro Zeile)',
    },
    categories: {
      All: 'Alle',
      'Full Stack': 'Full Stack',
      'AI & Automation': 'KI & Automatisierung',
      Frontend: 'Frontend',
      Architecture: 'Architektur',
    },
  },
};

export const GERMAN_PROFILE_DEFAULTS: Partial<ProfileData> = {
  role: 'Softwareentwickler',
  location: 'Bengaluru, Indien',
  summary:
    'Softwareentwickler mit über 1 Jahr Erfahrung im Aufbau responsiver, skalierbarer und benutzerfreundlicher Webanwendungen mit HTML5, CSS3, JavaScript, Angular und Next.js. Erfahren in Mobile-First-Oberflächen, Performance-Optimierung, modernen UI-Animationen mit GSAP und Framer Motion sowie der Weiterentwicklung bestehender Websysteme.',
  availability: 'Offen für Full-Stack- & Frontend-Positionen',
  educationDegree: 'B.Tech – Informationstechnologie',
};

export const GERMAN_PROJECTS_BY_ID: Record<
  string,
  Partial<Pick<ProjectItem, 'title' | 'subtitle' | 'summary' | 'highlights' | 'impactMetric'>>
> = {
  'e-learning-platform': {
    title: 'E-Learning-Plattform',
    subtitle: 'Full-Stack-Kursplattform & Video-Streaming-Architektur',
    summary:
      'Skalierbare Full-Stack-Lernplattform mit strukturierten Kursmodulen, adaptivem Video-Streaming und Echtzeit-Fortschrittsverfolgung über sichere API-Integration.',
    highlights: [
      'Skalierbare Plattform mit Kursmodulen, Video-Streaming und Fortschrittsverfolgung aufgebaut',
      'Lazy Loading implementiert und Ladeperformance um ~40 % verbessert',
      'Sichere APIs und persistente Kurs-Tracking-Workflows integriert',
    ],
    impactMetric: '~40 % schnellere Performance',
  },
  'ai-marketing-agent': {
    title: 'KI-Marketing-Agent',
    subtitle: 'Automatisierte Lead-Generierung & Kampagnen-Konsole',
    summary:
      'Automatisierungsbasierter Marketing-Assistent mit Echtzeit-Monitoring-Dashboard zur Optimierung von Lead-Erfassung, Kampagnenabläufen und Outreach-Prozessen.',
    highlights: [
      'Lead-Generierung und mehrstufige Kampagnen-Workflows automatisiert',
      'Responsives Echtzeit-Dashboard für volle Kampagnentransparenz erstellt',
      'Manuellen Aufwand in Marketing-Pipelines um ~60 % reduziert',
    ],
    impactMetric: '~60 % weniger Aufwand',
  },
  'travel-tour-booking-platform': {
    title: 'Reise- & Tour-Buchungsplattform',
    subtitle: 'Full-Stack-Reisezielsuche & Urlaubsreservierungssystem',
    summary:
      'Responsive Webanwendung für Reisebüros, mit der Nutzer kuratierte Tourpakete entdecken, Reiseverläufe prüfen und Buchungsanfragen nahtlos über alle Geräte senden können.',
    highlights: [
      'Responsive Reise-Website zum Entdecken und Buchen von Paketen und Urlaubserlebnissen entwickelt',
      'Paketlisten, Zieldetails, Buchungsanfragen und intuitive Navigation umgesetzt',
      'Angebunden an RESTful Node.js-APIs und MongoDB-Datenbankpersistenz',
    ],
    impactMetric: 'End-to-End-Buchungsfluss',
  },
};

export const GERMAN_EXPERIENCES_BY_ID: Record<
  string,
  Partial<Pick<ExperienceItem, 'role' | 'period' | 'summary' | 'highlights'>>
> = {
  'global-knowledge-technologies': {
    role: 'Softwareentwickler',
    period: 'Sep 2024 – Nov 2025',
    summary:
      'Full-Stack-Webentwicklung in den Bereichen Frontend-Architektur, REST-API-Design, Datenbankmodellierung und UI-Performance-Optimierung.',
    highlights: [
      'Full-Stack-Anwendungen mit PHP, Node.js, React.js und Next.js entwickelt',
      'RESTful APIs entworfen, integriert und Daten mit MySQL sowie MongoDB verwaltet',
      'Skalierbare, responsive Benutzeroberflächen mit TypeScript, HTML, CSS und modernen UI-Frameworks gebaut',
      'In agilen Teams zusammengearbeitet, an Code-Reviews teilgenommen und Performance-Bewertungen verbessert',
    ],
  },
};

export const GERMAN_POSTS_BY_ID: Record<
  string,
  Partial<Pick<BlogPostItem, 'title' | 'excerpt' | 'category' | 'readTime' | 'publishedDate' | 'content'>>
> = {
  'optimizing-elearning-lazy-loading': {
    title: 'Bundle- & Render-Overhead in Full-Stack-E-Learning-Apps um 40 % senken',
    excerpt:
      'Praxiserfahrungen beim Aufteilen von Videoplayern, verzögertem Laden von Kursmodulen und der Optimierung von React Hydration in Next.js.',
    category: 'Performance',
    readTime: '6 Min. Lesezeit',
    publishedDate: 'Nov 2025',
    content: `## Warum Kurs-Dashboards schnell schwerfällig werden

Medienreiche Lernplattformen sammeln schnell viel Gewicht an: Videoplayer-SDKs, interaktive Quizze, Fortschrittsdiagramme und verschachtelte Lehrpläne konkurrieren um das initiale JavaScript-Budget. Wird alles sofort beim Routenaufruf geladen, leidet die Time to Interactive auf Mittelklasse-Smartphones sofort.

## Schwere interaktive Bereiche aufteilen

Bei der Architektur der E-Learning-Plattform zeigte das Profiling, dass Videoplayer und Fortschrittsanalyse über die Hälfte des Client-Bundles ausmachten. Durch dynamische Imports und Intersection-gesteuerte Hydration erschien die Kursübersicht nahezu 40 % schneller.

### Drei wirkungsvolle Muster

- Unkritische Modale, Transkript-Drawers und Rich-Media-Player erst bei Nutzerinteraktion oder Sichtbarkeit laden.
- Schlanke Skeleton-Strukturen mit identischen Layout-Proportionen platzieren, um Layout-Shifts zu vermeiden.
- Statische Modul-Metadaten aggressiv cachen und Fortschritts-Checkpoints schlank sowie idempotent halten.

## Echte Nutzerwirkung messen

Performance-Optimierung zählt nur unter realistischen Netzwerkbedingungen. Die Kombination aus Route-Level Code-Splitting und kompakten REST-Payloads hielt den Wechsel zwischen Lektionen durchgängig flüssig.`,
  },
  'choreographing-motion-framer-gsap': {
    title: 'Präzise UI-Motion mit Framer Motion und GSAP choreografieren',
    excerpt:
      'Wie sich GSAP-Timeline-Präzision und Framer-Motion-Layout-Übergänge kombinieren lassen, ohne 60fps-Performance zu opfern.',
    category: 'Frontend',
    readTime: '5 Min. Lesezeit',
    publishedDate: 'Okt 2025',
    content: `## Das richtige Werkzeug für jede Motion-Ebene

GSAP und Framer Motion glänzen an unterschiedlichen Stellen moderner Web-Interfaces. GSAP eignet sich perfekt für deterministische Timelines – gestaffelte Hero-Auftritte, endlose Marquees und Scroll-gebundene Effekte. Framer Motion spielt seine Stärken im React-Lebenszyklus aus: gemeinsame Layout-Unterstreichungen, Modale und AnimatePresence-Seitenübergänge.

## Animationen strikt auf den Compositor beschränken

Flüssige Oberflächen vermeiden das Animieren von Layout-Eigenschaften wie width, height, top oder margin. Beschränkt man sich auf GPU-beschleunigte transform- und opacity-Werte, bleiben Frame-Zeiten auf Desktop und Mobile konstant unter 16ms.

### Leitplanken für barrierefreie Motion

- prefers-reduced-motion stets respektieren, damit empfindliche Nutzer sofortige Zustandswechsel erhalten.
- Mikro-Interaktionen wie Tab-Wechsel und Hover-Anhebungen unter 200ms halten.
- Hauptnavigation und Inhalte sofort interaktiv bereitstellen, ohne auf dekorative Verzögerungen zu warten.`,
  },
  'predictable-rest-apis-mysql-mongodb': {
    title: 'Vorhersehbare REST-APIs mit Node.js, MySQL und MongoDB entwerfen',
    excerpt:
      'Erfahrungen aus dem produktiven Full-Stack-Einsatz: strikte Eingabeverträge, klare Fehlerstrukturen und die Wahl zwischen relationalen und Dokument-Schemas.',
    category: 'Architektur',
    readTime: '7 Min. Lesezeit',
    publishedDate: 'Sep 2025',
    content: `## Speichermodelle an Zugriffsmuster anpassen

Die produktive Arbeit mit MySQL und MongoDB zeigt, wie stark Datenzugriffe das API-Design formen. Strukturierte relationale Abläufe wie Einschreibungen, Abrechnungen und Berechtigungen profitieren von relationaler Integrität. Flexibel wachsende Katalogdaten wie Reiseverläufe passen ideal zu Dokumenten-Collections.

## Einheitliche Validierung an der Schnittstelle

Jeder Endpunkt profitiert von expliziter Payload-Validierung vor jedem Datenbankzugriff. Geprüfte Längen, bereinigte IDs und konsistente HTTP-Statuscodes machen den Frontend-State vorhersehbar.

### Praktische API-Checkliste

- Antwortformate für Erfolg und Validierungsfehler vereinheitlichen.
- Sortier- und Filterfelder frühzeitig indizieren.
- Sensible Zugangsdaten und API-Schlüssel ausschließlich in Server-Umgebungsvariablen halten.`,
  },
};

export function localizeLanguageEntry(entry: string, lang: Language): string {
  if (lang === 'en') return entry;
  const lower = entry.toLowerCase();
  if (lower.includes('english')) return 'Englisch — Verhandlungssicher in Wort & Schrift';
  if (lower.includes('tamil')) return 'Tamil — Muttersprache';
  if (lower.includes('german') || lower.includes('deutsch')) {
    if (lower.includes('a2')) return 'Deutsch — A2 (Grundlagen)';
    return entry.replace(/German/i, 'Deutsch').replace(/Elementary/i, 'Grundlagen');
  }
  return entry;
}

export function ensureGermanA2Language(languages: string[]): string[] {
  const hasGerman = languages.some((l) => /german|deutsch/i.test(l));
  if (hasGerman) return languages;
  return [...languages, 'German — A2 (Elementary)'];
}
