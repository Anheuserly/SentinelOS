# Development Guide

## Setup Steps

1. Install Docker Desktop, Node.js, Go, and Python.
2. Copy all `.env.example` files to `.env`.
3. Start infrastructure and services with `docker-compose up --build`.
4. Validate each service before moving to the next phase.

## Standards

- Keep modules small and explicit.
- Prefer environment variables over hardcoded configuration.
- Log service startup, request failures, and background processor errors.
- Treat AI model code as replaceable pipeline stages.
- Keep frontend styling in CSS modules.

## Phase Gates

- Phase 1 is complete when the project structure, Docker Compose stack, documentation, and service skeletons validate.
- Phase 2 starts with Python video ingestion and YOLO-based drone detection.

