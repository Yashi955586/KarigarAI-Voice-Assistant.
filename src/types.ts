export type VoiceLanguage = "english" | "hindi" | "hinglish";

export type AppView = "landing" | "studio" | "posters" | "voice" | "saved";

export interface ProductFormData {
  productName: string;
  category: string;
  material: string;
  price: string;
  location: string;
  targetAudience: string;
  outputLanguage: VoiceLanguage;
}

export interface ProductImageData {
  dataUrl: string;
  base64: string;
  mimeType: string;
  fileName: string;
}

export interface MarketingKitResult {
  productTitle: string;
  shortDescription: string;
  detailedDescription: string;
  seoTags: string[];
  instagramCaption: string;
  whatsappMessage: string;
  posterHeadline: string;
  posterSubheadline: string;
  pricingAdvice: string;
}

export type PosterTemplateId =
  | "terracotta-heritage"
  | "warm-loom"
  | "festive-bazaar"
  | "modern-studio";

export type PosterAspect = "4:5" | "1:1" | "9:16";

export interface PosterConfig {
  template: PosterTemplateId;
  aspect: PosterAspect;
  headline: string;
  subheadline: string;
  priceText: string;
  originBadge: string;
  artisanName: string;
  contactInfo: string;
}

export interface SavedKitEntry {
  id: string;
  createdAt: string;
  product: ProductFormData;
  imageDataUrl: string;
  kit: MarketingKitResult;
}

export interface TranscriptEntry {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  timestamp: string;
}
