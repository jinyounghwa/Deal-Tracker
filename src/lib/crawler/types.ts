export interface RawDeal {
  source: string;
  title: string;
  imageUrl?: string;
  discountRate?: number;
  finalPrice: number;
  targetUrl: string;
  expiresAt: Date;
}

export interface Crawler {
  name: string;
  crawl(): Promise<RawDeal[]>;
}
