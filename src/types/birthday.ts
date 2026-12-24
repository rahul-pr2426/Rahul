export type MemoryLayout = 'portrait' | 'landscape' | 'square' | 'wide';
export type MemoryCategory = 'Milestones' | 'Cozy Dates' | 'Adventures' | 'Little Moments';
export type PhotoMood = 'warm-cinema' | 'golden-hour' | 'soft-film' | 'natural';

export interface MemoryItem {
  id: string;
  src: string;
  caption: string;
  dateLabel: string;
  category: MemoryCategory;
  layout: MemoryLayout;
  favorite?: boolean;
  width?: number;
  height?: number;
  aspectRatio?: number;
  focusX?: number;
  focusY?: number;
  orientLock?: 'auto' | 'portrait' | 'landscape';
}

export interface StoryChapter {
  id: string;
  chapterNumber: string;
  title: string;
  dateOrMood: string;
  narrative: string;
  quote: string;
  image: string;
}

export interface LoveReason {
  id: string;
  title: string;
  detail: string;
  image?: string;
}

export interface BirthdayConfig {
  herName: string;
  senderName: string;
  memoriesCustomized?: boolean;
  photoMood?: PhotoMood;
  welcome: {
    editionLabel?: string;
    dateLabel?: string;
    eyebrow: string;
    headline: string;
    subheadline: string;
    buttonLabel: string;
    footerNote?: string;
    image?: string;
  };
  header?: {
    brandLabel: string;
    navLabels: {
      overview: string;
      memories: string;
      story: string;
      letter: string;
      notes: string;
      finale: string;
    };
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    cakeWishPrompt: string;
    wishedMessage: string;
    primaryImage?: string;
    secondaryImage?: string;
    filmstripLine1?: string;
    filmstripLine2?: string;
    filmstripAccent?: string;
    filmstripLoveMessage?: string;
  };
  memoriesSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: MemoryItem[];
  };
  storySection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    chapters: StoryChapter[];
  };
  letterSection: {
    eyebrow: string;
    title: string;
    envelopeHint: string;
    greeting: string;
    paragraphs: string[];
    closing: string;
    signature: string;
  };
  reasonsSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    heartPrompt: string;
    reasons: LoveReason[];
    featuredImages?: string[];
  };
  surpriseSection: {
    eyebrow: string;
    teaserTitle: string;
    tapHint: string;
    mainMessage: string;
    closingHeadline: string;
  };
  finaleSection: {
    headline: string;
    subtext: string;
    replayLabel: string;
    image?: string;
  };
  music: {
    trackTitle: string;
    customAudioUrl?: string;
  };
}
