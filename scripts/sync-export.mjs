import fs from 'node:fs';
import path from 'node:path';
import { syncBirthdayConfigToPublic } from './syncHelper.mjs';

/**
 * Converts a `birthday-config.json` exported from http://localhost:5173/ (Admin -> Export Config)
 * into clean static files under `public/` so GitHub & Vercel host all photos, song, and edits for everyone.
 *
 * Usage:
 *   node scripts/sync-export.mjs [path/to/birthday-config.json]
 */
const inputArg = process.argv[2] || 'birthday-config.json';
const inputPath = path.resolve(process.cwd(), inputArg);

if (!fs.existsSync(inputPath)) {
  console.error(`File not found: ${inputPath}`);
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const result = syncBirthdayConfigToPublic(config, process.cwd());
console.log(
  `Synced ${result.imageCount} uploaded image(s) (${result.totalGalleryCount} gallery items, removed ${result.cleanedOldFiles} unused old image(s)) into public/.`
);
