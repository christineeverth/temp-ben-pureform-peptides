interface GoogleTagFunction {
  (...args: unknown[]): void;
}

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: GoogleTagFunction;
  }
}

export {};
