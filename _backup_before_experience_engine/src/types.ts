export type OccasionSlug =
  | 'birthday'
  | 'valentine'
  | 'marriage-anniversary'
  | 'love-anniversary'
  | 'proposal'
  | 'special-occasion';

export interface PolaroidPhoto {
  id: string;
  url: string;
  caption: string;
  date?: string;
  location?: string;
  noteOnBack?: string;
}

export interface LoveReason {
  id: string;
  title: string;
  message: string;
  icon?: string;
}

export interface LoveCoupon {
  id: string;
  title: string;
  description: string;
  icon: string;
  redeemed: boolean;
  redeemedDate?: string;
  code: string;
}

export type ThemeType =
  | 'rose'
  | 'couple-love'
  | 'celestial-stardust'
  | 'surprise'
  | 'midnight'
  | 'sensual-passion'
  | 'sunset'
  | 'crimson'
  | 'emerald'
  | 'sakura'
  | 'lavender'
  | 'candyland'
  | 'vintage'
  | 'peach';

export interface MediaLibraryItem {
  id: string;
  name: string;
  type: 'audio' | 'video' | 'image';
  mimeType?: string;
  url: string;
  size?: number;
  uploadedAt: string;
}

export interface SurpriseConfig {
  // Occasion Engine Metadata
  occasionCategory?: OccasionSlug;
  occasionTitle?: string;
  occasionBadge?: string;
  occasionHeadlinePrefix?: string;
  occasionSubheadline?: string;
  occasionButtonLabel?: string;
  occasionCeremonyTitle?: string;
  occasionCeremonySubtitle?: string;
  occasionBannerText?: string;
  occasionVoucherLabel?: string;
  occasionVowLabel?: string;
  occasionFooterQuote?: string;
  showCakeSection?: boolean;

  siteLockEnabled?: boolean;
  siteLockPassword?: string;
  recipientName: string;
  recipientNickname: string;
  senderName: string;
  birthdayDate: string; // YYYY-MM-DD (Occasion date)
  relationshipStartDate?: string; // YYYY-MM-DD
  customizationPassword?: string;
  theme: ThemeType;
  viewMode?: 'storybook' | 'scroll';
  loveLetterTitle: string;
  loveLetterBody: string;
  secretWishPrompt: string;
  finaleMessageTitle: string;
  finaleMessageBody: string;
  finalePromise: string;
  polaroids: PolaroidPhoto[];
  reasons: LoveReason[];
  coupons: LoveCoupon[];

  // Background Music Configuration (Main Website)
  bgMusicEnabled: boolean;
  bgMusicAutoPlay?: boolean;
  musicType?: 'synth' | 'youtube' | 'upload' | 'url' | 'none';
  musicYoutubeUrl?: string;
  musicAudioUrl?: string;
  musicAudioName?: string;
  bgMusicStartTime?: number;
  bgMusicEndTime?: number;
  bgMusicDuration?: number;
  bgMusicLoop?: boolean;

  // Intro Music Configuration (Envelope Opening)
  introMusicEnabled?: boolean;
  introMusicType?: 'happy_birthday_chime' | 'upload' | 'youtube' | 'url' | 'none';
  introMusicStartTime?: number;
  introMusicEndTime?: number;
  introMusicDuration?: number;
  introMusicAutoPlayDelay?: number;
  introMusicAutoMute?: boolean;
  introMusicAudioUrl?: string;
  introMusicAudioName?: string;
  introMusicYoutubeUrl?: string;

  // Celebration Video
  celebrationVideoType?: 'default' | 'upload' | 'youtube' | 'drive' | 'url';
  celebrationVideoUrl?: string;
  celebrationVideoName?: string;
  celebrationVideoAutoplay?: boolean;
  celebrationVideoDuration?: number;

  // Surprise Gift Box Media (Photo or Video on Opening Gift Box)
  surpriseBoxMediaType?: 'none' | 'image' | 'video' | 'youtube' | 'drive';
  surpriseBoxMediaUrl?: string;
  surpriseBoxMediaName?: string;
  surpriseBoxMediaCaption?: string;
  surpriseBoxYoutubeUrl?: string;
  surpriseBoxAutoplayVideo?: boolean;

  // Media Library / Vault
  mediaLibrary?: MediaLibraryItem[];

  // User Sealed Wish & Activity Tracking
  sealedWish?: string;
  sealedWishDate?: string;
  sealedWishesHistory?: Array<{ id: string; wish: string; date: string }>;
  savedWishesHistory?: Array<{ id: string; wish: string; date: string }>;
}

// Backwards-compatible alias for all preserved components
export type BirthdayConfig = SurpriseConfig;

// ============================================================
// SAAS PLATFORM DOMAIN ENTITIES
// ============================================================

export type UserRole = 'customer' | 'super_admin';
export type AccountStatus = 'pending' | 'active' | 'suspended' | 'deactivated';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  mobile?: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryItem {
  id: string;
  slug: OccasionSlug;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  basePrice: number;
  defaultTheme: ThemeType;
  isActive: boolean;
  sortOrder: number;
  features: string[];
  updatedAt: string;
}

export interface PackagePlan {
  id: string;
  categoryId?: string; // Optional scope; empty/null means available across categories
  name: string;
  description: string;
  price: number;
  maxPhotos: number;
  maxVideos: number;
  customAudio: boolean;
  validityDays: number;
  isActive: boolean;
  isPopular: boolean;
  features: string[];
  updatedAt: string;
}

export type OrderStatus =
  | 'pending_payment'
  | 'payment_submitted'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export type PaymentStatus =
  | 'pending'
  | 'submitted'
  | 'verified'
  | 'rejected'
  | 'refunded';

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerUid: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string;
  partnerName: string;
  categoryId: string;
  categorySlug: OccasionSlug;
  categoryName: string;
  packageId: string;
  packageName: string;
  occasionDate?: string;
  relationshipNote?: string;
  amount: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  projectId?: string;
  orderAccessToken?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderCode: string;
  customerUid: string;
  customerName?: string;
  customerMobile?: string;
  amount: number;
  method: 'upi';
  upiId?: string;
  utrNumber?: string;
  screenshotUrl?: string;
  status: PaymentStatus;
  adminNote?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  setupToken?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SurpriseProject {
  id: string;
  shareId: string;
  ownerUid: string;
  orderId: string;
  categoryId: string;
  categorySlug: OccasionSlug;
  title: string;
  isPublic: boolean;
  isActive: boolean;
  config: SurpriseConfig;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettings {
  brandName: string;
  tagline: string;
  upiId: string;
  upiQrUrl?: string;
  upiMerchantName?: string;
  paymentInstructions?: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  heroBannerTitle: string;
  heroBannerSubtitle: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: string;
  createdAt: string;
}

export interface AuthSessionUser {
  uid: string;
  email: string;
  fullName: string;
  mobile?: string;
  role: UserRole;
  status: AccountStatus;
}
