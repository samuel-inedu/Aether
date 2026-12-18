# ADR-0016: Chat adapter uses the OpenAI-compatible interface; hosted backends off

- Status: Proposed — pending founder approval
- Date: 2026-12-18
- Owner: Team B
- Source: handover v1.1 §20 item 16

## Context

Local runtimes (llama.cpp server, Ollama, vLLM) expose an OpenAI-compatible HTTP API, so one adapter can target any of them.

## Decision

The chat adapter speaks the OpenAI-compatible chat-completions interface to a **local** endpoint configured by URL. Hosted backends stay disabled in the MVP; enabling one requires founder approval and a new ADR (§14.7). Not implemented in M0 (the M0 path uses no chat model).

## Consequences

+ Swap runtimes without code changes.
− The interface lowest common denominator limits some features (e.g. grammar-constrained decoding varies by runtime).
