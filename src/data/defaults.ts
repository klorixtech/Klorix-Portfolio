import {
  PortfolioData,
  PortfolioType,
  SiteSettings,
  TemplateId,
} from '../types/portfolio';

export const ADMIN_EMAILS = ['klorixtech@gmail.com'];

export const ASSET_IMAGES = {
  heroStudio: '/src/assets/images/hero_portfolio_studio_1797403422044.jpg',
  avatarMale: '/src/assets/images/avatar_creative_director_1797403419529.jpg',
  avatarFemale: '/src/assets/images/avatar_business_founder_1797403421626.jpg',
  projectArch: '/src/assets/images/project_architecture_brand_1797403420783.jpg',
  projectFintech: '/src/assets/images/project_fintech_product_1797403420565.jpg',
  projectEditorial: '/src/assets/images/project_editorial_campaign_1797403421656.jpg',
};

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  type: PortfolioType;
  tagline: string;
  description: string;
  surfaceLabel: string;
  previewImage: string;
  demoUsername: string;
}

export const PORTFOLIO_TEMPLATES: TemplateMeta[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Director',
    type: 'personal',
    tagline: 'Product Designers, Engineers & Film Directors',
    description:
      'High-contrast dark canvas with split-screen portrait hero, metrics strip, and interactive work lightbox.',
    surfaceLabel: 'Dark Canvas',
    previewImage: ASSET_IMAGES.projectFintech,
    demoUsername: 'rafiq',
  },
  {
    id: 'editorial',
    name: 'Editorial Monograph',
    type: 'personal',
    tagline: 'Creative Directors, Writers & Architects',
    description:
      'Warm paper monograph aesthetic with serif typography, numbered project index, and structured CV timeline.',
    surfaceLabel: 'Warm Paper',
    previewImage: ASSET_IMAGES.projectEditorial,
    demoUsername: 'sadia',
  },
  {
    id: 'atelier',
    name: 'Atelier Studio',
    type: 'business',
    tagline: 'Design Agencies, Studios & Consultancies',
    description:
      'Architectural stone canvas highlighting firm capabilities, quantified client case studies, and direct project briefs.',
    surfaceLabel: 'Stone Neutral',
    previewImage: ASSET_IMAGES.projectArch,
    demoUsername: 'atelier-dhaka',
  },
  {
    id: 'bento',
    name: 'Bento Minimal',
    type: 'personal',
    tagline: 'Full-Stack Developers & Solo Founders',
    description:
      'Crisp modular bento layout balancing concise bio, availability, selected shipments, and direct contact.',
    surfaceLabel: 'Pure White',
    previewImage: ASSET_IMAGES.heroStudio,
    demoUsername: 'tanvir',
  },
  {
    id: 'commerce',
    name: 'Commerce & Brand',
    type: 'business',
    tagline: 'Boutique Firms, Service Brands & Agencies',
    description:
      'Conversion-oriented business portfolio featuring transparent service packages, client proof, and lead capture.',
    surfaceLabel: 'Slate & Ivory',
    previewImage: ASSET_IMAGES.heroStudio,
    demoUsername: 'nova-commerce',
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'Portfolio',
  domain: 'portfolio.site.bd',
  tagline: 'Your personal or business portfolio at portfolio.site.bd/yourname',
  logoUrl: '',
  darkLogoUrl: '',
  heroImageUrl: ASSET_IMAGES.heroStudio,
  supportEmail: 'klorixtech@gmail.com',
  supportWhatsapp: '+880 1700-000000',
  footerText: 'Portfolio · Hosted on portfolio.site.bd',
  requireSubscriptionToPublish: true,
  plans: [
    {
      id: 'starter-monthly',
      name: 'Starter Personal',
      audience: 'For freelancers, students & solo creators',
      priceBdt: 299,
      priceUsd: 3,
      billingCycle: 'monthly',
      durationDays: 30,
      features: [
        'Custom URL at portfolio.site.bd/username',
        'Access to all Personal & Business templates',
        'Up to 12 portfolio projects & lightbox gallery',
        'Custom logo, portrait & accent color controls',
        'Direct visitor inquiry inbox',
      ],
      isActive: true,
      isRecommended: false,
    },
    {
      id: 'pro-yearly',
      name: 'Pro Annual',
      audience: 'For established professionals & consultants',
      priceBdt: 2499,
      priceUsd: 22,
      billingCycle: 'yearly',
      durationDays: 365,
      features: [
        '12 months active hosting at portfolio.site.bd/username',
        'Unlimited projects, services, timeline & testimonials',
        'Priority template updates & custom brand logo',
        'Full lead capture form with instant inbox alerts',
        'Save 30% compared to monthly billing',
      ],
      isActive: true,
      isRecommended: true,
    },
    {
      id: 'business-lifetime',
      name: 'Studio Business',
      audience: 'For agencies, companies & growing brands',
      priceBdt: 4999,
      priceUsd: 45,
      billingCycle: 'yearly',
      durationDays: 365,
      features: [
        'Dedicated Business & Agency templates (Atelier & Commerce)',
        'Service pricing packages & quantified case studies',
        'Priority manual setup support from our team',
        'Unlimited media uploads & client testimonials',
        'Full analytics & custom brand identity controls',
      ],
      isActive: true,
      isRecommended: false,
    },
  ],
  paymentMethods: [
    {
      id: 'bkash',
      label: 'bKash (Personal / Send Money)',
      accountNumber: '01700-000000',
      accountType: 'Send Money',
      instructions:
        'Open bKash app, select Send Money to the number above, enter your plan amount, and submit the 10-character TrxID below.',
    },
    {
      id: 'nagad',
      label: 'Nagad (Personal)',
      accountNumber: '01700-000000',
      accountType: 'Send Money',
      instructions:
        'Send the exact plan amount via Nagad Send Money and paste your Transaction ID for fast Admin approval.',
    },
    {
      id: 'bank',
      label: 'Bank / Citytouch / Card Transfer',
      accountNumber: 'A/C: 1501-2048-9001 (Dhaka)',
      accountType: 'Bank Transfer',
      instructions:
        'Transfer the plan fee and include your username in the reference note, then enter the reference ID below.',
    },
  ],
  updatedAt: new Date().toISOString(),
};

export const DEMO_PORTFOLIOS: Record<string, PortfolioData> = {
  rafiq: {
    ownerUid: 'demo-rafiq',
    ownerEmail: 'rafiq@portfolio.site.bd',
    username: 'rafiq',
    portfolioType: 'personal',
    templateId: 'obsidian',
    accentColor: '#F2B705',
    isPublished: true,
    brandName: 'Rafiqul Islam',
    roleOrCategory: 'Principal Product Designer',
    headline: 'Designing financial systems people trust with their everyday work.',
    subheadline:
      'Eight years crafting high-density fintech interfaces, design systems, and mobile banking flows across Dhaka and Singapore.',
    bio: 'I partner with product founders and engineering leaders to turn complex financial workflows into calm, resilient digital products. Previously Lead Designer at Pathao Pay and Senior UX Architect at FinEdge Labs.',
    location: 'Dhaka, Bangladesh',
    email: 'hello@rafiq.design',
    phone: '+880 1711-234567',
    whatsapp: '+880 1711-234567',
    availabilityText: 'Available for Q1 product advisory & design sprints',
    ctaLabel: 'Book a Consultation',
    ctaUrl: '#contact',
    logoUrl: '',
    avatarUrl: ASSET_IMAGES.avatarMale,
    coverImageUrl: ASSET_IMAGES.projectFintech,
    metrics: [
      { id: 'm1', label: 'Active Monthly Users Reached', value: '4.2M+' },
      { id: 'm2', label: 'Design Systems Shipped', value: '14' },
      { id: 'm3', label: 'Years Product Experience', value: '8 yrs' },
      { id: 'm4', label: 'Client Retention Rate', value: '94%' },
    ],
    projects: [
      {
        id: 'p1',
        title: 'Kinetix Treasury Mobile & Hardware',
        category: 'Fintech Product',
        year: '2026',
        client: 'Kinetix Financial',
        description:
          'Redesigned multi-currency treasury approvals and hardware signing flows, cutting onboarding drop-off by 38% across 60,000 business accounts.',
        imageUrl: ASSET_IMAGES.projectFintech,
        liveUrl: 'https://portfolio.site.bd/rafiq',
        featured: true,
      },
      {
        id: 'p2',
        title: 'Arkitektura Monograph System',
        category: 'Design System & Web',
        year: '2025',
        client: 'Arkitektura Press',
        description:
          'Created an editorial digital archive and print-matched grid specification for an architectural monograph publisher.',
        imageUrl: ASSET_IMAGES.projectArch,
        liveUrl: 'https://portfolio.site.bd/rafiq',
        featured: false,
      },
      {
        id: 'p3',
        title: 'Solstice Commerce Platform',
        category: 'Mobile UX',
        year: '2025',
        client: 'Solstice Retail',
        description:
          'End-to-end checkout and merchant inventory cockpit built for high-volume retail teams in South Asia.',
        imageUrl: ASSET_IMAGES.heroStudio,
        liveUrl: 'https://portfolio.site.bd/rafiq',
        featured: false,
      },
    ],
    services: [
      {
        id: 's1',
        title: '01. Product Design & Zero-to-One MVP',
        description:
          'Complete UX architecture, interactive Figma prototypes, and developer-ready specs for new digital ventures.',
        price: '৳85,000 / sprint',
        deliverables: ['User Journey Mapping', 'Interactive Prototype', 'Dev Handoff Specs'],
      },
      {
        id: 's2',
        title: '02. Multi-Platform Design System',
        description:
          'Tokenized component library in Figma & React ensuring accessible, consistent interfaces across web and mobile.',
        price: '৳1,40,000 / project',
        deliverables: ['Token Architecture', '40+ Core Components', 'WCAG AA Audit'],
      },
    ],
    experience: [
      {
        id: 'e1',
        role: 'Principal Product Designer',
        organization: 'FinEdge Labs, Singapore',
        period: '2023 — Present',
        summary: 'Leading a team of 6 designers across commercial banking and treasury tools.',
      },
      {
        id: 'e2',
        role: 'Senior UI/UX Architect',
        organization: 'PayWave Bangladesh',
        period: '2020 — 2023',
        summary: 'Shipped merchant settlement portal processing 120k daily transactions.',
      },
    ],
    skills: [
      'Product Strategy',
      'Design Systems',
      'Figma Variables',
      'Fintech UX',
      'React & Tailwind',
      'User Research',
      'Prototyping',
      'Accessibility',
    ],
    testimonials: [
      {
        id: 't1',
        quote:
          'Rafiq rebuilt our entire merchant onboarding flow in four weeks. Activation jumped from 51% to 83% in the first month after launch.',
        author: 'Nabil Chowdhury',
        role: 'VP of Product',
        company: 'PayWave Bangladesh',
      },
    ],
    socials: {
      linkedin: 'https://linkedin.com',
      dribbble: 'https://dribbble.com',
      github: 'https://github.com',
      website: 'https://portfolio.site.bd/rafiq',
    },
    sections: {
      showMetrics: true,
      showProjects: true,
      showServices: true,
      showExperience: true,
      showSkills: true,
      showTestimonials: true,
      showContactForm: true,
    },
    views: 1284,
    createdAt: '2026-01-10T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
  },

  sadia: {
    ownerUid: 'demo-sadia',
    ownerEmail: 'sadia@portfolio.site.bd',
    username: 'sadia',
    portfolioType: 'personal',
    templateId: 'editorial',
    accentColor: '#991B1B',
    isPublished: true,
    brandName: 'Sadia Rahman',
    roleOrCategory: 'Creative Director & Visual Essayist',
    headline: 'Art direction shaped by quiet architecture, print craft, and light.',
    subheadline:
      'Independent creative director collaborating with fashion houses, cultural institutions, and publishers.',
    bio: 'Over the past seven years, my studio practice has bridged editorial photography, book design, and calm digital flagships. Every commission begins with tactile material research before a single pixel is placed.',
    location: 'Banani, Dhaka',
    email: 'studio@sadiarahman.com',
    phone: '+880 1812-345678',
    whatsapp: '+880 1812-345678',
    availabilityText: 'Booking Autumn / Winter 2026 commissions',
    ctaLabel: 'Commission a Project',
    ctaUrl: '#contact',
    logoUrl: '',
    avatarUrl: ASSET_IMAGES.avatarFemale,
    coverImageUrl: ASSET_IMAGES.projectEditorial,
    metrics: [
      { id: 'm1', label: 'Editorial Campaigns', value: '36' },
      { id: 'm2', label: 'Print Monographs', value: '9' },
      { id: 'm3', label: 'Exhibitions Curated', value: '12' },
    ],
    projects: [
      {
        id: 'p1',
        title: 'Monolith Linen Campaign',
        category: 'Editorial Direction',
        year: '2026',
        client: 'Aarong Earth / Studio',
        description:
          'Shot on medium-format film across brutalist concrete courtyards in Dhaka, highlighting natural handloom textures.',
        imageUrl: ASSET_IMAGES.projectEditorial,
        liveUrl: 'https://portfolio.site.bd/sadia',
        featured: true,
      },
      {
        id: 'p2',
        title: 'The Form of Silence Monograph',
        category: 'Book & Identity Design',
        year: '2025',
        client: 'Bengal Architectural Trust',
        description:
          '240-page Swiss-bound architectural monograph and matching exhibition stationery system.',
        imageUrl: ASSET_IMAGES.projectArch,
        liveUrl: 'https://portfolio.site.bd/sadia',
      },
    ],
    services: [
      {
        id: 's1',
        title: '01. Campaign Art Direction',
        description: 'Concept deck, casting, location scouting, and on-set creative direction.',
        price: '৳1,20,000',
        deliverables: ['Lookbook Concept', 'Set Direction', 'Color Grading Guide'],
      },
      {
        id: 's2',
        title: '02. Editorial Identity & Print',
        description: 'Bespoke typography systems, monographs, packaging, and digital lookbooks.',
        price: '৳95,000',
        deliverables: ['Visual Identity', 'Typography Grid', 'Print Production Specs'],
      },
    ],
    experience: [
      {
        id: 'e1',
        role: 'Independent Creative Director',
        organization: 'Sadia Rahman Practice',
        period: '2022 — Present',
        summary: 'Directing campaigns and identity systems for South Asian lifestyle brands.',
      },
    ],
    skills: [
      'Art Direction',
      'Editorial Typography',
      'Campaign Styling',
      'Print Monographs',
      'Brand Storytelling',
    ],
    testimonials: [
      {
        id: 't1',
        quote:
          'Sadia gave our seasonal collection a timeless visual voice that doubled international press inquiries.',
        author: 'Farhana Karim',
        role: 'Creative Head',
        company: 'Dhaka Loom Collective',
      },
    ],
    socials: {
      instagram: 'https://instagram.com',
      behance: 'https://behance.net',
      website: 'https://portfolio.site.bd/sadia',
    },
    sections: {
      showMetrics: true,
      showProjects: true,
      showServices: true,
      showExperience: true,
      showSkills: true,
      showTestimonials: true,
      showContactForm: true,
    },
    views: 942,
    createdAt: '2026-01-14T10:00:00Z',
    updatedAt: '2026-03-02T10:00:00Z',
  },

  'atelier-dhaka': {
    ownerUid: 'demo-atelier',
    ownerEmail: 'hello@atelierdhaka.com',
    username: 'atelier-dhaka',
    portfolioType: 'business',
    templateId: 'atelier',
    accentColor: '#1E40AF',
    isPublished: true,
    brandName: 'Atelier Dhaka',
    roleOrCategory: 'Architecture & Brand Consultancy',
    headline: 'Spatial identity, brand systems, and digital flagships for enduring businesses.',
    subheadline:
      'A multidisciplinary studio of 14 architects, brand strategists, and full-stack engineers based in Gulshan.',
    bio: 'Atelier Dhaka partners with hospitality groups, real estate developers, and technology companies to unify physical space and digital presence under one coherent design standard.',
    location: 'Gulshan 2, Dhaka',
    email: 'commissions@atelierdhaka.com',
    phone: '+880 2-9881234',
    whatsapp: '+880 1711-900112',
    availabilityText: 'Accepting Q2 2026 Studio Retainers',
    ctaLabel: 'Request Studio Proposal',
    ctaUrl: '#contact',
    logoUrl: '',
    avatarUrl: ASSET_IMAGES.avatarFemale,
    coverImageUrl: ASSET_IMAGES.heroStudio,
    metrics: [
      { id: 'm1', label: 'Client Valuation Impact', value: '$18M+' },
      { id: 'm2', label: 'Completed Commissions', value: '64' },
      { id: 'm3', label: 'Studio Specialists', value: '14' },
      { id: 'm4', label: 'Design Awards', value: '11' },
    ],
    projects: [
      {
        id: 'p1',
        title: 'Travertine Flagship Workspace',
        category: 'Spatial & Interior',
        year: '2026',
        client: 'Verve Ventures',
        description:
          'Complete architectural fit-out, custom oak furniture, and acoustic studio planning for a 6,500 sq ft venture office.',
        imageUrl: ASSET_IMAGES.heroStudio,
        liveUrl: 'https://portfolio.site.bd/atelier-dhaka',
        featured: true,
      },
      {
        id: 'p2',
        title: 'Arkitektura Identity & Print',
        category: 'Brand Architecture',
        year: '2025',
        client: 'Arkitektura Group',
        description:
          'Unified corporate identity, embossed stationery, and digital portal for an engineering firm.',
        imageUrl: ASSET_IMAGES.projectArch,
        liveUrl: 'https://portfolio.site.bd/atelier-dhaka',
      },
      {
        id: 'p3',
        title: 'Kinetix Executive Portal',
        category: 'Digital Flagship',
        year: '2025',
        client: 'Kinetix Financial',
        description:
          'Investor-grade web platform and mobile product design delivering +140% qualified enterprise leads in 6 months.',
        imageUrl: ASSET_IMAGES.projectFintech,
        liveUrl: 'https://portfolio.site.bd/atelier-dhaka',
      },
    ],
    services: [
      {
        id: 's1',
        title: '01. Brand Identity & Guidelines',
        description:
          'Logo architecture, typographic systems, print collateral, and comprehensive digital brand books.',
        price: '৳1,80,000',
        deliverables: ['Brand Strategy', 'Logo & Grid System', '60-page Brand Manual'],
      },
      {
        id: 's2',
        title: '02. Custom Web & Product Flagship',
        description:
          'High-speed React/TypeScript web platforms engineered for conversion and effortless content control.',
        price: '৳2,50,000',
        deliverables: ['UI/UX Architecture', 'Production Frontend', 'CMS & Analytics'],
      },
      {
        id: 's3',
        title: '03. Commercial Spatial Design',
        description:
          'Architectural concept, 3D visualization, material specification, and turnkey site supervision.',
        price: 'Custom Quote',
        deliverables: ['Space Planning', 'Material Board', 'Construction Drawings'],
      },
    ],
    experience: [
      {
        id: 'e1',
        role: 'Founded Atelier Dhaka',
        organization: 'Gulshan Studio',
        period: '2019 — Present',
        summary: 'Expanded from boutique architecture practice to integrated brand and digital studio.',
      },
    ],
    skills: [
      'Brand Architecture',
      'Commercial Interiors',
      'Digital Flagships',
      'Packaging Systems',
      'Design Engineering',
    ],
    testimonials: [
      {
        id: 't1',
        quote:
          'Atelier Dhaka aligned our physical flagship and web presence seamlessly. Our enterprise inbound inquiries rose 140% within two quarters.',
        author: 'Tariq Mahmood',
        role: 'Managing Director',
        company: 'Verve Ventures',
      },
    ],
    socials: {
      website: 'https://portfolio.site.bd/atelier-dhaka',
      linkedin: 'https://linkedin.com',
      facebook: 'https://facebook.com',
      instagram: 'https://instagram.com',
    },
    sections: {
      showMetrics: true,
      showProjects: true,
      showServices: true,
      showExperience: false,
      showSkills: true,
      showTestimonials: true,
      showContactForm: true,
    },
    views: 2150,
    createdAt: '2026-01-05T10:00:00Z',
    updatedAt: '2026-03-04T10:00:00Z',
  },

  'nova-commerce': {
    ownerUid: 'demo-nova',
    ownerEmail: 'team@novacommerce.bd',
    username: 'nova-commerce',
    portfolioType: 'business',
    templateId: 'commerce',
    accentColor: '#0F766E',
    isPublished: true,
    brandName: 'Nova Growth Studio',
    roleOrCategory: 'Performance & E-Commerce Agency',
    headline: 'We build high-converting digital storefronts and automated growth engines.',
    subheadline:
      'Helping D2C brands and B2B companies scale predictable revenue with custom web engineering and conversion design.',
    bio: 'Nova Growth Studio combines sharp commercial design with measurable analytics. Every package has clear deliverables, fixed timelines, and transparent pricing.',
    location: 'Dhanmondi, Dhaka',
    email: 'growth@novacommerce.bd',
    phone: '+880 1911-554433',
    whatsapp: '+880 1911-554433',
    availabilityText: '2 client slots open this month',
    ctaLabel: 'Start Your Project',
    ctaUrl: '#contact',
    logoUrl: '',
    avatarUrl: ASSET_IMAGES.avatarMale,
    coverImageUrl: ASSET_IMAGES.projectFintech,
    metrics: [
      { id: 'm1', label: 'Client Revenue Generated', value: '৳42Cr+' },
      { id: 'm2', label: 'Average Checkout Lift', value: '+34%' },
      { id: 'm3', label: 'Storefronts Launched', value: '88' },
    ],
    projects: [
      {
        id: 'p1',
        title: 'Kinetix Direct-to-Consumer App',
        category: 'E-Commerce Engineering',
        year: '2026',
        client: 'Kinetix Gear',
        description:
          'Headless storefront with sub-second page transitions and local bKash/SSLCommerz checkout optimization.',
        imageUrl: ASSET_IMAGES.projectFintech,
        liveUrl: 'https://portfolio.site.bd/nova-commerce',
      },
      {
        id: 'p2',
        title: 'Loom & Clay Brand Store',
        category: 'Retail Identity & Web',
        year: '2025',
        client: 'Loom & Clay',
        description:
          'Editorial lookbook storefront increasing average order value by 29% across mobile shoppers.',
        imageUrl: ASSET_IMAGES.projectEditorial,
        liveUrl: 'https://portfolio.site.bd/nova-commerce',
      },
    ],
    services: [
      {
        id: 's1',
        title: 'Launch Storefront Package',
        description: 'Complete custom online storefront with payment gateway integration and mobile checkout.',
        price: '৳65,000',
        deliverables: ['Custom Store Design', 'bKash & Card Checkout', 'Speed Optimization'],
      },
      {
        id: 's2',
        title: 'Growth Retainer',
        description: 'Monthly CRO experiments, landing page sprints, and analytics reporting.',
        price: '৳45,000 / mo',
        deliverables: ['4 Landing Pages/mo', 'A/B Conversion Tests', 'Weekly KPI Review'],
      },
    ],
    experience: [],
    skills: ['Shopify & Custom React', 'Conversion Design', 'Analytics', 'Payment Integration'],
    testimonials: [
      {
        id: 't1',
        quote:
          'Our mobile checkout conversion climbed 34% in six weeks after Nova rebuilt our product pages.',
        author: 'Imran Hasan',
        role: 'Founder',
        company: 'Loom & Clay',
      },
    ],
    socials: {
      website: 'https://portfolio.site.bd/nova-commerce',
      facebook: 'https://facebook.com',
      linkedin: 'https://linkedin.com',
    },
    sections: {
      showMetrics: true,
      showProjects: true,
      showServices: true,
      showExperience: false,
      showSkills: true,
      showTestimonials: true,
      showContactForm: true,
    },
    views: 780,
    createdAt: '2026-01-20T10:00:00Z',
    updatedAt: '2026-03-05T10:00:00Z',
  },

  tanvir: {
    ownerUid: 'demo-tanvir',
    ownerEmail: 'tanvir@portfolio.site.bd',
    username: 'tanvir',
    portfolioType: 'personal',
    templateId: 'bento',
    accentColor: '#2563EB',
    isPublished: true,
    brandName: 'Tanvir Ahmed',
    roleOrCategory: 'Full-Stack Software Engineer',
    headline: 'Building resilient cloud systems and clean web interfaces.',
    subheadline:
      'TypeScript, React, Firebase, and distributed APIs engineered for speed and clarity.',
    bio: 'Software engineer focused on developer tooling, SaaS infrastructure, and calm minimal user interfaces.',
    location: 'Uttara, Dhaka',
    email: 'tanvir@dev.bd',
    phone: '+880 1611-778899',
    whatsapp: '+880 1611-778899',
    availabilityText: 'Open to Senior Full-Stack roles & freelance builds',
    ctaLabel: 'Send a Message',
    ctaUrl: '#contact',
    logoUrl: '',
    avatarUrl: ASSET_IMAGES.avatarMale,
    coverImageUrl: ASSET_IMAGES.heroStudio,
    metrics: [
      { id: 'm1', label: 'Production Apps', value: '22' },
      { id: 'm2', label: 'Open Source Stars', value: '1.8k' },
      { id: 'm3', label: 'Uptime Record', value: '99.98%' },
    ],
    projects: [
      {
        id: 'p1',
        title: 'PulseLedger Cloud API',
        category: 'Backend & Dashboard',
        year: '2026',
        client: 'Internal SaaS',
        description: 'Multi-tenant billing and webhook dispatcher serving 1.2M daily API events.',
        imageUrl: ASSET_IMAGES.projectFintech,
        liveUrl: 'https://portfolio.site.bd/tanvir',
      },
      {
        id: 'p2',
        title: 'Studio Workspace Suite',
        category: 'Web Application',
        year: '2025',
        client: 'Verve Labs',
        description: 'Real-time collaborative project planner built on React and Firestore.',
        imageUrl: ASSET_IMAGES.heroStudio,
        liveUrl: 'https://portfolio.site.bd/tanvir',
      },
    ],
    services: [
      {
        id: 's1',
        title: 'Full-Stack MVP Build',
        description: 'Production web app with authentication, database, and responsive UI.',
        price: '৳75,000',
        deliverables: ['React + TypeScript', 'Firebase / Cloud Backend', 'Deployment Setup'],
      },
    ],
    experience: [
      {
        id: 'e1',
        role: 'Senior Software Engineer',
        organization: 'CloudBridge Systems',
        period: '2022 — Present',
        summary: 'Architecting TypeScript microservices and customer analytics dashboards.',
      },
    ],
    skills: ['TypeScript', 'React', 'Node.js', 'Firebase', 'PostgreSQL', 'Tailwind CSS'],
    testimonials: [],
    socials: {
      github: 'https://github.com',
      linkedin: 'https://linkedin.com',
      website: 'https://portfolio.site.bd/tanvir',
    },
    sections: {
      showMetrics: true,
      showProjects: true,
      showServices: true,
      showExperience: true,
      showSkills: true,
      showTestimonials: false,
      showContactForm: true,
    },
    views: 640,
    createdAt: '2026-01-25T10:00:00Z',
    updatedAt: '2026-03-05T10:00:00Z',
  },
};

export function sanitizeUsername(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

export function createStarterPortfolio(params: {
  ownerUid: string;
  ownerEmail: string;
  username: string;
  brandName: string;
  portfolioType?: PortfolioType;
  templateId?: TemplateId;
}): PortfolioData {
  const cleanUsername = sanitizeUsername(params.username) || 'user-' + params.ownerUid.slice(0, 6);
  const type = params.portfolioType ?? 'personal';
  const template = params.templateId ?? (type === 'business' ? 'atelier' : 'editorial');
  const now = new Date().toISOString();

  return {
    ownerUid: params.ownerUid,
    ownerEmail: params.ownerEmail,
    username: cleanUsername,
    portfolioType: type,
    templateId: template,
    accentColor: '#1E40AF',
    isPublished: false,
    brandName: params.brandName || cleanUsername,
    roleOrCategory: type === 'business' ? 'Creative & Digital Studio' : 'Designer & Developer',
    headline:
      type === 'business'
        ? 'Crafting clear digital products and brand systems for modern teams.'
        : 'Designing thoughtful work built on clarity, craft, and purpose.',
    subheadline:
      'Replace this introduction with your signature value proposition, focus area, and client impact.',
    bio: 'Share your background, key milestones, and the type of projects or clients you partner with.',
    location: 'Dhaka, Bangladesh',
    email: params.ownerEmail,
    phone: '',
    whatsapp: '',
    availabilityText: 'Open for new projects',
    ctaLabel: 'Get in Touch',
    ctaUrl: '#contact',
    logoUrl: '',
    avatarUrl: type === 'business' ? ASSET_IMAGES.avatarFemale : ASSET_IMAGES.avatarMale,
    coverImageUrl: ASSET_IMAGES.heroStudio,
    metrics: [
      { id: 'm1', label: 'Projects Completed', value: '18+' },
      { id: 'm2', label: 'Years Active', value: '4 yrs' },
      { id: 'm3', label: 'Client Satisfaction', value: '98%' },
    ],
    projects: [
      {
        id: 'p1',
        title: 'Featured Case Study',
        category: type === 'business' ? 'Brand & Web' : 'Product Design',
        year: '2026',
        client: 'Client Name',
        description:
          'Describe the problem you solved, your creative or technical approach, and the measurable outcome.',
        imageUrl: ASSET_IMAGES.projectArch,
        liveUrl: '',
        featured: true,
      },
    ],
    services: [
      {
        id: 's1',
        title: '01. Core Offering',
        description: 'Outline your primary service or consulting package and who it is designed for.',
        price: '৳25,000',
        deliverables: ['Discovery & Strategy', 'Custom Design', 'Final Delivery'],
      },
    ],
    experience: [
      {
        id: 'e1',
        role: type === 'business' ? 'Studio Founded' : 'Lead Specialist',
        organization: params.brandName || 'Independent Practice',
        period: '2023 — Present',
        summary: 'Delivering tailored solutions for ambitious clients.',
      },
    ],
    skills: ['Strategy', 'Visual Design', 'Web Development', 'Brand Systems'],
    testimonials: [],
    socials: {
      website: `https://portfolio.site.bd/${cleanUsername}`,
    },
    sections: {
      showMetrics: true,
      showProjects: true,
      showServices: true,
      showExperience: true,
      showSkills: true,
      showTestimonials: false,
      showContactForm: true,
    },
    views: 0,
    createdAt: now,
    updatedAt: now,
  };
}
