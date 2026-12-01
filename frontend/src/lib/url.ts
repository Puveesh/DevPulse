const EXPLICIT_HTTP_PROTOCOL_REGEX = /^https?:\/\//i;
const ANY_PROTOCOL_PREFIX_REGEX = /^([a-zA-Z][a-zA-Z\d+\-.]*):(.*)$/;
const PORT_SUFFIX_REGEX = /^\d{1,5}(?:[/?#]|$)/;

export interface ParsedUrlResult {
  isValid: boolean;
  normalizedUrl: string;
}

export interface UrlValidationOptions {
  required?: boolean;
}

/**
 * Validates that a parsed URL hostname is a valid domain name (with TLD) or IPv4 address.
 * Rejects bare single-label words (e.g. "not-a-valid-url"), empty labels, and invalid characters.
 */
function isValidHostname(hostname: string): boolean {
  if (!hostname || hostname.length > 253 || /\s/.test(hostname)) {
    return false;
  }

  // IPv4 address check
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)) {
    return hostname.split('.').every((octet) => {
      const value = Number(octet);
      return Number.isInteger(value) && value >= 0 && value <= 255;
    });
  }

  // Domain name must contain at least one dot (e.g., github.com, portfolio.dev)
  if (!hostname.includes('.')) {
    return false;
  }

  const labels = hostname.split('.');
  const labelPattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  if (labels.some((label) => !labelPattern.test(label))) {
    return false;
  }

  const tld = labels[labels.length - 1];
  return /^[a-z]{2,}$/i.test(tld) || /^xn--[a-z0-9]+$/i.test(tld);
}

/**
 * Parses, normalizes, and validates a user-entered URL.
 * - Trims whitespace.
 * - Preserves existing http:// or https:// protocols.
 * - Automatically prepends https:// when no protocol is provided.
 * - Rejects unsupported or dangerous protocols (e.g. javascript:, ftp:, file:, data:).
 * - Validates structure and hostname via the standard JavaScript URL API.
 */
export function parseAndNormalizeUrl(rawUrl: string | null | undefined): ParsedUrlResult {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) {
    return { isValid: false, normalizedUrl: '' };
  }

  // Reject protocol-relative URLs (e.g. //example.com)
  if (trimmed.startsWith('//')) {
    return { isValid: false, normalizedUrl: trimmed };
  }

  let candidate: string;
  if (EXPLICIT_HTTP_PROTOCOL_REGEX.test(trimmed)) {
    candidate = trimmed;
  } else {
    const schemeMatch = trimmed.match(ANY_PROTOCOL_PREFIX_REGEX);
    if (schemeMatch) {
      const [, prefix, remainder] = schemeMatch;
      const isHostWithPort =
        prefix.includes('.') && PORT_SUFFIX_REGEX.test(remainder);

      if (!isHostWithPort) {
        // Explicit non-HTTP(S) protocol or malformed scheme (e.g., javascript:, ftp:, file:, https:foo)
        return { isValid: false, normalizedUrl: trimmed };
      }
      candidate = `https://${trimmed}`;
    } else {
      candidate = `https://${trimmed}`;
    }
  }

  try {
    const parsed = new URL(candidate);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { isValid: false, normalizedUrl: trimmed };
    }

    // Reject embedded credentials in authority (e.g. https://user:pass@example.com)
    if (parsed.username || parsed.password) {
      return { isValid: false, normalizedUrl: trimmed };
    }

    if (!isValidHostname(parsed.hostname)) {
      return { isValid: false, normalizedUrl: trimmed };
    }

    if (parsed.port) {
      const portNum = Number(parsed.port);
      if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
        return { isValid: false, normalizedUrl: trimmed };
      }
    }

    // Preserve absence of trailing slash when the original input had no explicit path slash
    const afterScheme = candidate.replace(EXPLICIT_HTTP_PROTOCOL_REGEX, '');
    const authorityEndIndex = afterScheme.search(/[/?#]/);
    const rest = authorityEndIndex === -1 ? '' : afterScheme.slice(authorityEndIndex);

    const normalizedUrl =
      parsed.pathname === '/' && !rest.startsWith('/')
        ? `${parsed.protocol}//${parsed.host}${parsed.search}${parsed.hash}`
        : parsed.toString();

    return { isValid: true, normalizedUrl };
  } catch {
    return { isValid: false, normalizedUrl: trimmed };
  }
}

/**
 * Validates whether a URL input is acceptable.
 * Empty/whitespace-only inputs are valid unless `options.required` is true.
 */
export function isValidUrl(
  rawUrl: string | null | undefined,
  options: UrlValidationOptions = {}
): boolean {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) {
    return !options.required;
  }
  return parseAndNormalizeUrl(trimmed).isValid;
}

/**
 * Normalizes a URL string by trimming whitespace and prepending https:// if needed.
 * Returns empty string for empty inputs, the normalized URL if valid, or the trimmed input if invalid.
 */
export function normalizeUrl(rawUrl: string | null | undefined): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) {
    return '';
  }
  const { isValid, normalizedUrl } = parseAndNormalizeUrl(trimmed);
  return isValid ? normalizedUrl : trimmed;
}

/**
 * Normalizes an optional URL field for API payloads.
 * Returns null for empty inputs, or the normalized URL (or trimmed value if unnormalized).
 */
export function normalizeOptionalUrl(rawUrl: string | null | undefined): string | null {
  const normalized = normalizeUrl(rawUrl);
  return normalized || null;
}

/**
 * Returns a safe, normalized http(s) href for clickable external links, or null if invalid/unsafe.
 */
export function toSafeExternalHref(rawUrl: string | null | undefined): string | null {
  const { isValid, normalizedUrl } = parseAndNormalizeUrl(rawUrl);
  return isValid ? normalizedUrl : null;
}
