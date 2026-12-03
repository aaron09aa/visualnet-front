import { supabase } from './supabase';
import { attachmentPath } from './attachmentPath';
import { isShowcase } from './showcase';

export const ADMIN_LINK_SECONDS = 300;
export const EMAIL_LINK_SECONDS = 7 * 24 * 60 * 60;
const types: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};

export function quoteExtension(file: File, maxBytes: number): string {
  const extension = types[file.type];
  if (!extension || file.size > maxBytes || file.size === 0) throw new Error('Selecciona un PDF o Excel válido dentro del límite de tamaño.');
  return extension;
}

export async function uploadQuote(path: string, file: File) {
  const { error } = await supabase.storage.from('cotizaciones').upload(path, file, { upsert: false });
  // Retries use the same random request/path. Never overwrite an existing object.
  if (error && !('statusCode' in error && String(error.statusCode) === '409')) throw error;
}

export async function signedQuote(value: string, seconds = ADMIN_LINK_SECONDS): Promise<string> {
  const path = isShowcase ? value : attachmentPath(value, import.meta.env.VITE_SUPABASE_URL);
  const { data, error } = await supabase.storage.from('cotizaciones').createSignedUrl(path, seconds);
  if (error) throw error;
  return data.signedUrl;
}

export async function contactRequest(payload: unknown, file: File | null): Promise<string> {
  const hash = async (value: BufferSource) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', value))).map(b => b.toString(16).padStart(2,'0')).join('');
  const fileHash = file ? await hash(await file.arrayBuffer()) : '';
  const fingerprint = await hash(new TextEncoder().encode(JSON.stringify([payload,file?.name,fileHash])));
  const key = 'visualnet-contact-request';
  let previous: { fingerprint?: string; id?: string } = {};
  try { previous = JSON.parse(sessionStorage.getItem(key) || '{}'); } catch { /* new request */ }
  if (previous.fingerprint === fingerprint && previous.id) return previous.id;
  const id = crypto.randomUUID();
  // Fail before sending if storage is unavailable: otherwise retries could create duplicates.
  sessionStorage.setItem(key, JSON.stringify({ fingerprint, id }));
  return id;
}
