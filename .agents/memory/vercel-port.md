---
name: Vercel-to-Replit port conventions
description: Lessons from porting a Next.js (Vercel) app to a react-vite artifact in this pnpm workspace.
---

# Vercel-to-Replit port conventions

## Key decisions

- **Strip `'use client'`** from all components and hooks — not valid in Vite/React.
- **Tailwind v4 brand colors** go in `@theme inline` block inside `src/index.css` as `--color-brand-*` CSS custom properties (e.g. `--color-brand-red: #E62828`). Do NOT use `tailwind.config.ts` — that's Tailwind v3 style.
- **Custom keyframes** for brand animations also go in `@theme inline` as `--animate-*` plus bare `@keyframes` blocks at file root, NOT inside `@layer base`.
- **`next` package**: copy script may auto-detect and install it; remove immediately with `pnpm --filter @workspace/<slug> remove next`.
- **`postcss.config.mjs`**: skip copying — it conflicts with `@tailwindcss/vite` (Tailwind v4).
- **Public video assets** served correctly at `/video/...` paths when `previewPath` is `/` — no BASE_URL mangling needed.
- **`App.tsx`**: replace the scaffold placeholder with the actual page component directly; no wouter/routing needed for single-page landing apps.

**Why:** Next.js-specific APIs and config formats are incompatible with Vite. Tailwind v4 uses CSS-native `@theme` instead of JS config files.

**How to apply:** Any future Vercel import of a Next.js app into this workspace should follow these same patterns before starting the workflow.
