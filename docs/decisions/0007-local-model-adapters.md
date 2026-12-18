# ADR-0007: Local model adapter boundary

- Status: Accepted
- Date: 2026-12-18
- Owner: Team B (chat, embedding, OCR), Team C (image)
- Source: handover v1.1 §20 item 7

## Context

Model choices depend on the founder's hardware and will change. Paid inference APIs are not allowed in the MVP.

## Decision

Every model capability is a Protocol in `engines/model_adapters/` (Team B) or `engines/generation/adapters/` (Team C). Each adapter reports name, version, licence and whether it is a fallback. Backends are local (llama.cpp/Ollama-compatible servers, PyTorch). A deterministic fallback is allowed only where labelled as such. Model metadata lives in `models/registry.yaml`; weights never enter Git. No model is adopted before its licence (weights and code separately) is in the licence inventory.

## Consequences

+ Swapping a model is a config change plus an evaluation run.
− As of M0 no model is adopted: the Stage 0 benchmark is blocked (see PROJECT_STATUS).
