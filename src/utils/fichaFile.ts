import { FormData, initialFormData } from '../types/form';
import { encryptFicha, decryptFicha, isEncryptedPayload } from './fichaCrypto';

// ── Delta: apenas campos que diferem do estado inicial ────────────────────────
// Mantém o arquivo pequeno e legível, guardando só o que o paciente preencheu.
export function buildDelta(formData: FormData): Partial<Record<keyof FormData, Record<string, unknown>>> {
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

  return delta;
}

// ── Download local (Blob) — nenhum dado sai do dispositivo ────────────────────
interface FichaFilePayload {
  _type: 'ficha-clinica';
  _version: 1;
  savedAt: string;
  data: Partial<Record<keyof FormData, Record<string, unknown>>>;
}

function slugify(name: string): string {
  return name.trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')  // remove acentos
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'paciente';
}

function triggerDownload(text: string, filename: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Gera e baixa um arquivo local com os dados da ficha. Sem rede.
 * Com PIN → arquivo criptografado (AES-256-GCM). Sem PIN → JSON legível.
 */
export async function downloadFicha(formData: FormData, pin?: string): Promise<void> {
  const date = new Date().toISOString().slice(0, 10);
  const base = `ficha-${slugify(formData.identification.fullName)}-${date}`;
  const delta = buildDelta(formData);

  if (pin && pin.length > 0) {
    const encrypted = await encryptFicha(delta, pin);
    triggerDownload(JSON.stringify(encrypted, null, 2), `${base}.enc.json`, 'application/json');
    return;
  }

  const payload: FichaFilePayload = {
    _type: 'ficha-clinica',
    _version: 1,
    savedAt: new Date().toISOString(),
    data: delta,
  };
  triggerDownload(JSON.stringify(payload, null, 2), `${base}.json`, 'application/json');
}

export type ReadFichaResult =
  | { ok: true; data: Partial<FormData> }
  | { ok: false; reason: 'invalid' | 'need-pin' | 'bad-pin' };

/**
 * Lê o texto de um arquivo exportado.
 * - Arquivo criptografado sem PIN → { ok:false, reason:'need-pin' }
 * - PIN errado → { ok:false, reason:'bad-pin' }
 */
export async function readFichaText(text: string, pin?: string): Promise<ReadFichaResult> {
  let obj: unknown;
  try { obj = JSON.parse(text); } catch { return { ok: false, reason: 'invalid' }; }

  if (isEncryptedPayload(obj)) {
    if (!pin) return { ok: false, reason: 'need-pin' };
    try {
      const data = await decryptFicha(obj, pin);
      if (!data || typeof data !== 'object') return { ok: false, reason: 'invalid' };
      return { ok: true, data: data as Partial<FormData> };
    } catch {
      return { ok: false, reason: 'bad-pin' }; // AES-GCM falha a autenticação
    }
  }

  // Texto claro: aceita o envelope { data: … } ou um delta cru (retrocompat).
  const data = (obj && typeof obj === 'object' && 'data' in obj)
    ? (obj as FichaFilePayload).data
    : obj;
  if (!data || typeof data !== 'object') return { ok: false, reason: 'invalid' };
  return { ok: true, data: data as Partial<FormData> };
}

/** Lê um File selecionado (com PIN opcional) e resolve com o resultado estruturado. */
export function readFichaFromFile(file: File, pin?: string): Promise<ReadFichaResult> {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload  = () => resolve(readFichaText(String(reader.result ?? ''), pin));
    reader.onerror = () => resolve({ ok: false, reason: 'invalid' });
    reader.readAsText(file);
  });
}

// ── Comparação de campos alterados (para destacar "editado") ──────────────────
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
