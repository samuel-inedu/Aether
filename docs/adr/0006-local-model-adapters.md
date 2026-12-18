# ADR-0006: Local-only model access through adapters (proposed for M3)

- Status: Proposed · Date: 2026-12-18 · Owner: Agent 3

## Decision (proposed)
Every model capability (text embedding, image embedding, VLM captioning, LLM interview/brief,
image generation) is a Protocol in `aether.models`, with:
1. a **local backend** (PyTorch / Ollama / llama.cpp), selected by config and by `scripts/doctor.py`
   capability tier, and
2. a **deterministic fallback** that is clearly labelled in outputs and never presented as AI output.

Paid inference APIs are not permitted. TensorFlow is not installed. Any model is adopted only after its
licence is recorded in `docs/security/licence-inventory.md` (weights licence checked separately
from code licence). Text in designs is rendered by the composition engine, never by diffusion.

## Open questions
Concrete model choices depend on the target hardware tier. The dev container is tier C (CPU, 16 GB).
