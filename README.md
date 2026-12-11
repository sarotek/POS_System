# POS System (Docker Compose)

This project runs a FastAPI backend and a React (Vite) frontend via Docker Compose.

## Prerequisites
- Docker Desktop with Docker Compose v2

## Project layout (expected)
- `backend/`: FastAPI app with `Dockerfile`
- `frontend/`: React (Vite) app with `Dockerfile`

Ensure both folders exist and contain the application code and Dockerfiles.

## Run
```bash
# From the repository root
docker compose up --build
```
- Frontend: http://localhost:5173
- Backend (FastAPI): http://localhost:8000
- Backend docs (OpenAPI): http://localhost:8000/docs

## Notes
- The backend stores SQLite at `/data/pos.db` in a named volume `pos_data`.
- Frontend calls backend via the service name `backend` inside Docker (`VITE_API_URL=http://backend:8000`).
- To run detached:
```bash
docker compose up -d --build
```
- To stop and remove containers (data volume is preserved):
```bash
docker compose down
```
