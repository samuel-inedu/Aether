# ADR-0017: One renderer shared by the editor and export

- Status: Accepted
- Date: 2026-12-18
- Owner: Team C
- Source: handover v1.1 §20 item 17

## Context

The handover requires that the editor and the export render identically. Two renderers (e.g. a canvas library in the browser and a separate server rasteriser) drift, especially in text wrapping.

## Decision

A single TypeScript package, `@aether/design-schema`, owns the document types and a pure `renderSvg(document, tokens, fonts)` function. Line breaking and shrink-to-fit use opentype.js metrics from the **same catalog TTF files** in both places. The browser editor renders that SVG; export runs the same code in a Node CLI (`dist/render.mjs`) and rasterises with resvg (`@resvg/resvg-js`, system fonts disabled). The Python worker calls the CLI. No canvas library is adopted in M0; direct-manipulation editing (M1) will edit the document and re-render through the same function. Parity is enforced by an end-to-end test that compares the editor's SVG rasterised in Chromium with the exported PNG (pixelmatch, < 2% differing pixels, with a negative control).

## Consequences

+ Identical line breaks by construction; one place to fix rendering bugs.
− Rendering features are limited to SVG that resvg supports; Node is required in the worker environment.
