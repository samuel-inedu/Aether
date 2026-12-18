# ADR-0006: PyTorch as the primary ML framework; TensorFlow optional

- Status: Accepted
- Date: 2026-12-18
- Owner: Team B
- Source: handover v1.1 §20 item 6

## Context

Most open models we expect to use (CLIP-family, sentence embedders, diffusion) publish PyTorch weights.

## Decision

PyTorch is the default. TensorFlow is not installed unless a later ADR justifies a specific model that needs it. No foundation-model training from scratch.

## Consequences

+ One framework, smaller environment.
− Some TF-only models are out of reach without an ADR.
