import { BirthdayConfig } from '../types/birthday';
import { loadConfigFromStorage } from './storage';

export interface SyncProjectResult {
  ok: boolean;
  imageCount: number;
  totalGalleryCount: number;
  audioSaved: boolean;
  cleanedOldFiles: number;
  error?: string;
}

/**
 * Posts the active localhost IndexedDB customization snapshot directly to Vite's
 * local dev middleware (`/__sync-to-project`) so uploaded photos, music, and text
 * replace the files in `public/` cleanly without manual JSON export/import.
 */
export async function syncLocalhostToProject(fallbackConfig: BirthdayConfig): Promise<SyncProjectResult> {
  const latest = (await loadConfigFromStorage()) || fallbackConfig;
  const payload: BirthdayConfig = {
    ...latest,
    memoriesCustomized: true,
  };

  const res = await fetch('/__sync-to-project', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as SyncProjectResult;
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || `Sync failed (HTTP ${res.status})`);
  }
  return data;
}
