export interface AusPostTrackingEvent {
  dateTime: string | null;
  description: string;
  location: string;
  milestone: string;
  eventCode: string;
}

export interface AusPostTrackingResult {
  trackingNumber: string;
  consignmentId: string;
  status: string;
  trackStatus: string;
  statusColor: string | null;
  updatedAt: string | null;
  estimatedDeliveryDate: string | null;
  service: string;
  productSubType: string;
  progressPercentage: number | null;
  currentMilestone: string;
  events: AusPostTrackingEvent[];
  externalUrl: string;
}

export class AusPostTrackingError extends Error {
  constructor(message: string, public statusCode = 502) {
    super(message);
    this.name = 'AusPostTrackingError';
  }
}

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function millisToIso(value: unknown): string | null {
  const millis = asNumber(value);
  if (!millis) return null;
  const date = new Date(millis);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function normalizeTrackingNumber(value: string): string {
  return value.trim().replace(/\s+/g, '').toUpperCase();
}

export function sameTrackingNumber(left: string, right: string): boolean {
  return normalizeTrackingNumber(left) === normalizeTrackingNumber(right);
}

export function parseAusPostTracking(raw: unknown, trackingNumber: string): AusPostTrackingResult {
  const root = asRecord(raw);
  const articles = asArray(root.articles as unknown[] | unknown);
  const article = asRecord(articles[0]);
  const status = asRecord(article.status);
  const details = asRecord(asArray(article.details as unknown[] | unknown)[0]);
  const milestones = [
    ...asArray(details.milestones as unknown[] | unknown),
    ...asArray(article.milestones as unknown[] | unknown),
    ...asArray(article.milestone as unknown[] | unknown),
  ];
  const currentMilestone = asRecord(milestones.find((entry) => asRecord(entry).status === 'Current') ?? milestones[0]);
  const events = asArray(details.events as unknown[] | unknown)
    .map((event): AusPostTrackingEvent => {
      const entry = asRecord(event);
      return {
        dateTime: asString(entry.localeDateTime) || millisToIso(entry.dateTime),
        description: asString(entry.description),
        location: asString(entry.location),
        milestone: asString(entry.milestone),
        eventCode: asString(entry.eventCode),
      };
    })
    .filter((event) => event.description);

  const statusValue = asString(status.statusAttributeValue)
    || asString(article.trackStatusOfArticle)
    || asString(currentMilestone.name)
    || 'Tracking received';

  return {
    trackingNumber: normalizeTrackingNumber(trackingNumber),
    consignmentId: asString(root.consignmentId) || asString(article.consignmentId),
    status: statusValue,
    trackStatus: asString(article.trackStatusOfArticle),
    statusColor: asString(article.statusColour) || asString(currentMilestone.colour) || null,
    updatedAt: millisToIso(status.statusModificationDateTime) || asString(currentMilestone.dateTime) || events[0]?.dateTime || null,
    estimatedDeliveryDate: asString(details.deliveredByDateISO) || null,
    service: asString(details.articleType),
    productSubType: asString(details.productSubType),
    progressPercentage: asNumber(currentMilestone.progressPercentage),
    currentMilestone: asString(currentMilestone.name) || asString(article.trackStatusOfArticle),
    events,
    externalUrl: `https://auspost.com.au/mypost/track/#/details/${encodeURIComponent(normalizeTrackingNumber(trackingNumber))}`,
  };
}

function optionalHeader(headers: Record<string, string>, name: string, value: string | undefined) {
  const normalized = value?.trim();
  if (normalized) headers[name] = normalized;
}

function buildAusPostHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'en-AU,en;q=0.9',
    'AP_CHANNEL_NAME': 'WEB_DETAIL',
    Origin: 'https://auspost.com.au',
    Referer: 'https://auspost.com.au/',
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'same-site',
    'User-Agent': process.env.AUSPOST_TRACKING_USER_AGENT?.trim()
      || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'api-key': process.env.AUSPOST_TRACKING_API_KEY?.trim()
      || 'd11f9456-11c3-456d-9f6d-f7449cb9af8e',
  };

  optionalHeader(headers, 'Cookie', process.env.AUSPOST_TRACKING_COOKIE);
  optionalHeader(headers, 'newrelic', process.env.AUSPOST_TRACKING_NEWRELIC);
  optionalHeader(headers, 'traceparent', process.env.AUSPOST_TRACKING_TRACEPARENT);
  optionalHeader(headers, 'tracestate', process.env.AUSPOST_TRACKING_TRACESTATE);

  return headers;
}

export async function fetchAusPostTracking(trackingNumber: string): Promise<AusPostTrackingResult> {
  const normalized = normalizeTrackingNumber(trackingNumber);
  if (!normalized) {
    throw new AusPostTrackingError('Tracking number is required', 400);
  }

  const response = await fetch(
    `https://digitalapi.auspost.com.au/shipments-gateway/v1/watchlist/shipments/${encodeURIComponent(normalized)}`,
    {
      cache: 'no-store',
      headers: buildAusPostHeaders(),
    },
  );

  if (!response.ok) {
    const statusCode = response.status === 404 ? 404 : 502;
    throw new AusPostTrackingError('Australia Post tracking is temporarily unavailable', statusCode);
  }

  const payload = await response.json() as unknown;
  const root = asRecord(payload);
  if (asString(root.status).toLowerCase() !== 'success') {
    throw new AusPostTrackingError('Tracking number was not found', 404);
  }

  return parseAusPostTracking(payload, normalized);
}
