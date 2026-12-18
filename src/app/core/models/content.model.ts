export interface InfoSection { heading: string; body?: string[]; list?: string[] }

export interface InfoPageContent {
  eyebrow: string;
  title: string;
  intro: string;
  sections: InfoSection[];
  accordion?: boolean;
  updated?: string;
}

export type InfoPageKey = 'about' | 'delivery-returns' | 'faq' | 'privacy' | 'terms' | 'size-guide';
export type SizeTableKey = 'women' | 'men' | 'denim';

export interface SizeTableContent { key: SizeTableKey; title: string; caption: string; headers: string[]; rows: string[][] }

export interface HomeBanner {
  is_active: boolean;
  collection_id: number | null;
}

export interface ShopContent {
  pages: Partial<Record<InfoPageKey, InfoPageContent>>;
  size_guide: SizeTableContent[];
  home: { hero?: HomeBanner; feature?: HomeBanner };
}

export interface MyReview { id: number; rating: number; title: string; body: string; status: 'pending' | 'approved' | 'hidden'; date: string }
export interface MyReviewState { can_review: boolean; reason: string; review: MyReview | null }
