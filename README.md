# Happy Birthday, My Love ❤️ — Cinematic 3D Romantic Website

An interactive, movie-like 3D romantic birthday experience built with **React**, **Vite**, **Three.js / React Three Fiber**, **GSAP**, **Framer Motion**, **Tailwind CSS**, and **Lucide Icons**.

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## How to Personalize Without Touching App Logic

1. **In-Browser Customize Studio**: Click **Customize Surprise** in the bottom-left corner once inside the site to change her name, your signature, the love letter, reasons, upload your own photos, or upload a custom MP3 song. Click the eye icon to hide the customize button before sharing with her (double-click the bottom-left corner to restore it).
2. **Central Config File**: Edit [src/config/birthdayConfig.ts](src/config/birthdayConfig.ts) to permanently bake in names, subtitles, story chapters, reasons, and letter paragraphs before deploying.
3. **30+ Photographs**: Replace `memory-01.jpg` through `memory-30.jpg` inside `public/images/memories/` or edit `public/images/memories/manifest.json` to add 30+ or even 50+ memories without modifying React code.
4. **Custom Music**: Place an `.mp3` inside `public/music/our-song.mp3` and set `customAudioUrl: '/music/our-song.mp3'` in `src/config/birthdayConfig.ts`, or use the built-in romantic piano ambient track.
