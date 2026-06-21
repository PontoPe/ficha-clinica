import { FormData, initialFormData } from '../types/form';

// UTF-8-safe base64url (URL-safe, no padding issues)
function encode64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  const binary = Array.from(bytes, b => String.fromCharCode(b)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function decode64(str: string): string {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '=='.slice(0, (4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// Delta-encode: only fields that differ from initialFormData
export function encodeQRData(formData: FormData): string {
  const delta: Partial<Record<keyof FormData, Record<string, unknown>>> = {};

  (Object.keys(formData) as (keyof FormData)[]).forEach(section => {
    const cur  = formData[section]        as unknown as Record<string, unknown>;
    const init = initialFormData[section] as unknown as Record<string, unknown>;
    const diff: Record<string, unknown> = {};
    let hasDiff = false;

    Object.keys(cur).forEach(key => {
      if (JSON.stringify(cur[key]) !== JSON.stringify(init[key])) {
        diff[key] = cur[key];
        hasDiff   = true;
      }
    });
    if (hasDiff) delta[section] = diff;
  });

  return encode64(JSON.stringify(delta));
}

export function decodeQRData(encoded: string): Partial<FormData> | null {
  try {
    return JSON.parse(decode64(encoded)) as Partial<FormData>;
  } catch {
    return null;
  }
}

export function buildQRUrl(formData: FormData): string {
  const encoded = encodeQRData(formData);
  const base = typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : '';
  return `${base}?scan=${encoded}`;
}

// Returns Set<"section.key"> for every field that changed
export function getChangedFields(current: FormData, original: FormData): Set<string> {
  const changed = new Set<string>();
  (Object.keys(current) as (keyof FormData)[]).forEach(section => {
    const cur  = current[section]  as unknown as Record<string, unknown>;
    const orig = original[section] as unknown as Record<string, unknown>;
    Object.keys(cur).forEach(key => {
      if (JSON.stringify(cur[key]) !== JSON.stringify(orig[key])) {
        changed.add(`${section}.${key}`);
      }
    });
  });
  return changed;
}
