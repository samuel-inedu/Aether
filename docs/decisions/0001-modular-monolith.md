# ADR-0001: Modular monolith rather than microservices

- Status: Accepted
- Date: 2026-12-18
- Owner: Orchestrator
- Source: handover v1.1 §20 item 1

## Context

A small team (one founder plus four AI teams) must ship an end-to-end loop quickly. Microservices add deployment, networking, versioning and observability costs before there is anything to divide.

## Decision

One FastAPI application (`services/api`) with domain modules under `app/modules/`, engines as plain Python packages under `engines/`, and one background worker process (`workers/`). Modules talk through function calls and shared contracts, never over HTTP. No Kubernetes, no service mesh.

## Consequences

+ One process to run, debug and deploy; transactional writes across modules.
− Module boundaries must be kept by review and import rules, not by the network. A service is split out only with a new ADR that shows a measured need.
