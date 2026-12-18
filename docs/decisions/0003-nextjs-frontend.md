# ADR-0003: Next.js / React / TypeScript frontend

- Status: Accepted
- Date: 2026-12-18
- Owner: Team A (screens), Team C (editor), Team D (tooling)
- Source: handover v1.1 §20 item 3

## Context

The product needs rich client interaction (editor, visual discovery) and a fast path to a polished UI.

## Decision

Next.js (App Router) with React and TypeScript in `apps/web`, Tailwind CSS. The browser calls the API through a same-origin rewrite (`/api/aether/*`), so the HttpOnly session cookie works without CORS. No remote fonts or CDNs: the app runs offline.

## Consequences

+ One language for the editor and the shared renderer.
− Next.js major versions move fast; the repo pins versions, and the bundled docs in `node_modules/next/dist/docs` are the reference.
