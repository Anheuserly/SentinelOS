# SentinelOS

SentinelOS is an AI-powered aerial surveillance and swarm intelligence platform for detecting, tracking, classifying, and analyzing drones from live video feeds.

## Architecture

- `frontend`: React + TypeScript tactical dashboard.
- `backend`: Go API gateway, WebSocket server, authentication, and event processing.
- `ai-engine`: Python inference pipeline for drone detection, tracking, and intelligence modules.
- `infrastructure`: Docker and deployment configuration.
- `docs`: System design, module documentation, and operating notes.
- `scripts`: Developer automation.
- `datasets`: Local-only data staging for training and evaluation assets.

## Phase 1 Status

This repository is initialized with a production-oriented monorepo structure, Docker Compose services, environment examples, linting hooks, and module documentation. The current services are intentionally lightweight skeletons that establish stable contracts for later AI and dashboard work.

## Requirements

- Docker Desktop
- Node.js 20+
- Go 1.22+
- Python 3.11+

## Quick Start

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
cp ai-engine/.env.example ai-engine/.env
docker-compose up --build
```

Services:

- Frontend: http://localhost:5173
- Backend API: http://localhost:8080
- AI Engine API: http://localhost:8000
- PostgreSQL: localhost:5432
- Redis: localhost:6379

## Local Development

```bash
npm install --prefix frontend
npm run dev --prefix frontend

go run ./cmd/server

python -m venv ai-engine/.venv
source ai-engine/.venv/bin/activate
pip install -r ai-engine/requirements.txt
uvicorn app.main:app --app-dir ai-engine --reload
```

## Validation

```bash
npm run lint --prefix frontend
go test ./...
python -m compileall ai-engine
docker-compose config
```

