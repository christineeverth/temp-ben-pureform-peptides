export function normalizeAustralianPhone(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';

  const compact = trimmed.replace(/[\s().-]/g, '');
  if (compact.startsWith('+')) return compact;
  if (compact.startsWith('0061')) return `+61${compact.slice(4)}`;
  if (compact.startsWith('61')) return `+${compact}`;
  if (compact.startsWith('0')) return `+61${compact.slice(1)}`;

  return compact;
}

export function isSupportedCheckoutPhone(value: string): boolean {
  return normalizeAustralianPhone(value).startsWith('+');
}
