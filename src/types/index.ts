export interface BuyLink {
  retailer: string;
  url: string;
  isPrimary?: boolean;
}

export interface PraiseQuote {
  quote: string;
  source: string;
}

export interface PublisherInfo {
  name: string;
  parentCompany?: string;
  url?: string;
  imprint?: string;
  isbn13?: string;
  publicationCity?: string;
}

export interface ReaderReview {
  id: string;
  bookId: string;
  bookTitle: string;
  authorName: string;
  rating: number;
  reviewTitle?: string;
  content: string;
  date: string;
  verifiedReader?: boolean;
}

export interface Book {
  id: string;
  categoryId: string;
  title: string;
  series?: string;
  genre: string;
  coverImage: string;
  tagline: string;
  synopsis: string[];
  releaseDate: string;
  format: 'novel' | 'novella' | 'audio';
  contentWarnings?: string[];
  praise?: PraiseQuote[];
  buyLinks: BuyLink[];
  publisherInfo?: PublisherInfo;
  isbn?: string;
  customRating?: number;
  customReviewCount?: number;
  excerpt?: {
    title: string;
    content: string;
  };
}

export interface Category {
  id: string;
  name: string;
  type: 'novel' | 'novella' | 'other';
  description?: string;
}

export interface FastFact {
  id: string;
  label: string;
  value: string;
}

export interface EducationEntry {
  id: string;
  degree: string;
  field?: string;
  institution: string;
  location?: string;
  year?: string;
  url?: string;
}

export interface ParentInfo {
  fatherName?: string;
  motherName?: string;
  familyLocation?: string;
  familyNote?: string;
}

export interface AuthorityLink {
  id: string;
  label: string;
  url: string;
}

export interface KnowledgeFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface AuthorProfile {
  name: string;
  subtitle: string;
  brushColor: string;
  accentColor: string;
  photoUrl: string;
  photoCaption?: string;
  shortBio: string;
  bioParagraphs: string[];
  fastFacts?: FastFact[];
  education?: EducationEntry[];
  parents?: ParentInfo;
  birthPlace?: string;
  nationality?: string;
  languages?: string;
  awards?: string;
  knownForTopics?: string;
  publishersNote?: string;
  knowledgeFaqs?: KnowledgeFaqItem[];
  authorityLinks?: AuthorityLink[];
  representation?: {
    agentName: string;
    agency: string;
    agencyUrl: string;
    filmAgent?: string;
    filmAgency?: string;
  };
  socials: {
    instagram?: string;
    tiktok?: string;
    goodreads?: string;
    facebook?: string;
    linkedin?: string;
    imdb?: string;
    spotify?: string;
  };
  newsletterHeading: string;
  newsletterSubtext: string;
  themePreset?: 'editorial' | 'contemporary' | 'parchment';
}

export interface BlogComment {
  id: string;
  author: string;
  date: string;
  content: string;
}

export interface BlogBacklink {
  id?: string;
  label: string;
  url: string;
  kind?: 'retailer' | 'authority' | 'internal' | 'publisher';
}

export interface BlogPost {
  id: string;
  slug?: string;
  title: string;
  category: string;
  date: string;
  authorByline: string;
  readTime: string;
  excerpt: string;
  content: string[];
  coverImage?: string;
  comments: BlogComment[];
  relatedBookIds?: string[];
  backlinks?: BlogBacklink[];
}

export interface BonusExtra {
  id: string;
  title: string;
  category: 'Bonus Chapter' | 'Deleted Scene' | 'Playlist' | 'Book Club';
  description: string;
  readTime?: string;
  content: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: 'books' | 'biography' | 'publishing' | 'reading-order';
}

export interface HeroStat {
  id: string;
  value: string;
  label: string;
}

export type PageId =
  | 'home'
  | 'books'
  | 'about'
  | 'blogs'
  | 'campaigns'
  | 'activities'
  | 'gallery'
  | 'principles'
  | 'testimonials'
  | 'extras'
  | 'contact'
  | 'privacy'
  | 'terms';

export interface HeroConfig {
  kicker: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaPage: PageId;
  secondaryCtaLabel: string;
  secondaryCtaPage: PageId;
  heroImage: string;
  heroImageCaption?: string;
  heroImageFileName?: string;
  stats: HeroStat[];
}

export interface CampaignItem {
  id: string;
  title: string;
  category: string;
  year: string;
  status: 'Active' | 'Ongoing' | 'Completed';
  summary: string;
  description: string;
  imageUrl: string;
  impactStat?: string;
  linkUrl?: string;
  linkLabel?: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  category: string;
  date: string;
  location: string;
  description: string;
  imageUrl: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  date: string;
  caption: string;
  imageUrl: string;
  imageFileName?: string;
}

export interface PrincipleItem {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface InspirationItem {
  id: string;
  name: string;
  role: string;
  summary: string;
  imageUrl?: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  authorName: string;
  role: string;
  organization: string;
  rating: number;
}

export interface ContactSettings {
  email: string;
  publicityName: string;
  publicityEmail: string;
  officeHours: string;
  location: string;
  clubNote: string;
  publisherNote: string;
  principlesIntro: string;
  copyrightText: string;
  termsText: string;
  privacyText: string;
}

export interface SiteData {
  author: AuthorProfile;
  hero: HeroConfig;
  categories: Category[];
  books: Book[];
  blogPosts: BlogPost[];
  extras: BonusExtra[];
  reviews: ReaderReview[];
  faqs: FAQItem[];
  campaigns: CampaignItem[];
  activities: ActivityItem[];
  gallery: GalleryItem[];
  principles: PrincipleItem[];
  inspirations: InspirationItem[];
  testimonials: TestimonialItem[];
  contactSettings: ContactSettings;
  pageCopy?: Record<string, string>;
  updatedAt?: number;
}
