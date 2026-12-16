export type PortfolioType = 'personal' | 'business';

export type TemplateId =
  | 'signal'
  | 'clean-pro'
  | 'obsidian'
  | 'editorial'
  | 'atelier'
  | 'bento'
  | 'commerce';

export type SubscriptionStatus =
  | 'none'
  | 'pending'
  | 'active'
  | 'expired'
  | 'suspended';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  username: string;
  subscriptionStatus: SubscriptionStatus;
  planId: string;
  planName: string;
  subscriptionStart?: string;
  subscriptionEnd?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioMetric {
  id: string;
  label: string;
  value: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  category: string;
  year: string;
  client: string;
  description: string;
  imageUrl: string;
  liveUrl: string;
  featured?: boolean;
}

export interface PortfolioService {
  id: string;
  title: string;
  description: string;
  price: string;
  deliverables: string[];
}

export interface PortfolioExperience {
  id: string;
  role: string;
  organization: string;
  period: string;
  summary: string;
}

export interface PortfolioSkillItem {
  id: string;
  name: string;
  level: number;
  category?: string;
}

export interface PortfolioCertification {
  id: string;
  title: string;
  issuer: string;
  year: string;
}

export interface PortfolioQuickFact {
  id: string;
  label: string;
  value: string;
}

export interface PortfolioTestimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
}

export interface PortfolioSocials {
  website?: string;
  linkedin?: string;
  github?: string;
  behance?: string;
  dribbble?: string;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  twitter?: string;
  tiktok?: string;
  fiverr?: string;
  upwork?: string;
  pinterest?: string;
}

export interface PortfolioSectionsConfig {
  showMetrics: boolean;
  showProjects: boolean;
  showServices: boolean;
  showExperience: boolean;
  showSkills: boolean;
  showTestimonials: boolean;
  showContactForm: boolean;
  showCertifications?: boolean;
  showPresence?: boolean;
}

export interface PortfolioData {
  ownerUid: string;
  ownerEmail: string;
  username: string;
  customDomain?: string;
  customDomainStatus?: 'none' | 'pending' | 'verified';
  portfolioType: PortfolioType;
  templateId: TemplateId;
  accentColor: string;
  isPublished: boolean;
  brandName: string;
  roleOrCategory: string;
  headline: string;
  subheadline: string;
  bio: string;
  location: string;
  email: string;
  phone: string;
  whatsapp: string;
  availabilityText: string;
  ctaLabel: string;
  ctaUrl: string;
  logoUrl: string;
  avatarUrl: string;
  coverImageUrl: string;
  typedRoles?: string[];
  languages?: string[];
  quickFacts?: PortfolioQuickFact[];
  skillItems?: PortfolioSkillItem[];
  certifications?: PortfolioCertification[];
  metrics: PortfolioMetric[];
  projects: PortfolioProject[];
  services: PortfolioService[];
  experience: PortfolioExperience[];
  skills: string[];
  testimonials: PortfolioTestimonial[];
  socials: PortfolioSocials;
  sections: PortfolioSectionsConfig;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  audience: string;
  priceBdt: number;
  priceUsd: number;
  billingCycle: 'monthly' | 'yearly' | 'lifetime';
  durationDays: number;
  features: string[];
  isActive: boolean;
  isRecommended?: boolean;
}

export interface PaymentMethodConfig {
  id: string;
  label: string;
  accountNumber: string;
  accountType: string;
  instructions: string;
}

export interface SiteSettings {
  siteName: string;
  domain: string;
  tagline: string;
  logoUrl: string;
  darkLogoUrl: string;
  heroImageUrl: string;
  supportEmail: string;
  supportWhatsapp: string;
  footerText: string;
  requireSubscriptionToPublish: boolean;
  plans: SubscriptionPlan[];
  paymentMethods: PaymentMethodConfig[];
  updatedAt: string;
}

export interface PaymentRequest {
  id: string;
  uid: string;
  userEmail: string;
  username: string;
  planId: string;
  planName: string;
  amountBdt: number;
  method: string;
  senderNumber: string;
  transactionId: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface PortfolioInquiry {
  id: string;
  portfolioUsername: string;
  ownerUid: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export type AppLang = 'en' | 'bn';
