interface TikTokPixel {
  track: (event: string, params?: Record<string, unknown>) => void;
  page: () => void;
  identify: (params: Record<string, unknown>) => void;
  load: (pixelId: string, options?: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    ttq: TikTokPixel;
  }
}

export {};
