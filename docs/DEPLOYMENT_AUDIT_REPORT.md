# Deployment Configuration Audit Report

**Date:** 2026-06-12  
**Server IP:** `10.32.141.22`  
**Domain:** `goldenmonday.addisland.gov.et`

---

## Architecture Overview

```
                    ┌─────────────────────────────────────────┐
                    │  Nginx (:80 / :443)                     │
                    │  goldenmonday.addisland.gov.et               │
                    │  10.32.141.22                           │
                    └──────────┬──────────────────────────────┘
                               │
         ┌─────────────────────┼─────────────────────┐
         │                     │                     │
         v                     v                     v
   /  (frontend)        /api/* (backend)     /socket.io/ (ws)
         │                     │                     │
         v                     v                     v
   frontend:3000         backend:4000          backend:5000
                               │
                               v
                          db:5432 (PostgreSQL)
```

**Direct port access** (optional, published in docker-compose):

| Port | Service |
|------|---------|
| 3000 | Frontend (Next.js) |
| 4000 | Backend API |
| 5000 | Socket.IO (direct) |
| 80/443 | Nginx (recommended public entry) |

---

## Issues Found & Fixed

| Issue | Fix |
|-------|-----|
| Nginx `server_name _` only — no domain routing | Added `goldenmonday.addisland.gov.et` and `10.32.141.22` |
| Duplicated nginx location blocks | Extracted to `snippets/app-locations.conf` |
| Duplicate upstream defs when enabling SSL | Moved to `conf.d/00-upstreams.conf` |
| HTTPS not configured for domain | Added `app-ssl.conf.example` + `nginx/ssl/README.md` |
| Socket URL pointed to `:5000` in nginx mode | `NEXT_PUBLIC_SOCKET_URL` = domain (proxied `/socket.io/`) |
| File URLs pointed to `:4000` in nginx mode | `NEXT_PUBLIC_FILE_URL` = domain (`/uploads/`) |
| Backend missing `trust proxy` behind nginx | Added `TRUST_PROXY=true` |
| CORS missing domain origins | Added domain + `CORS_ALLOWED_ORIGINS` env |
| Docker services not published for direct IP | Added port mappings 3000/4000/5000 |
| Frontend Docker build missing deployment args | Added `NEXT_PUBLIC_DEPLOYMENT_MODE`, `NEXT_PUBLIC_FRONTEND_URL` |
| Env files used port-based URLs only | Dual mode: `DEPLOYMENT_MODE=nginx` (default) vs `direct` |
| Invalid `.env` syntax in backend | Fixed token expiration vars |

---

## Files Modified

### Nginx
- `nginx/conf.d/00-upstreams.conf` — **new** shared upstreams
- `nginx/conf.d/app.conf` — domain + IP server blocks
- `nginx/conf.d/app-ssl.conf.example` — HTTPS template
- `nginx/snippets/app-locations.conf` — **new** shared routes
- `nginx/ssl/README.md` — **new** certificate instructions

### Docker
- `docker-compose.yml` — port publishing, env defaults, build args, trust proxy
- `backend/Dockerfile` — unchanged (already exposes 4000/5000, entrypoint OK)
- `frontend/Dockerfile` — added build args for deployment mode
- `backend/docker-entrypoint.sh` — unchanged (migrations + seeders + uploads dirs)

### Application
- `backend/app.js` — trust proxy, domain CORS, startup logs
- `backend/swagger.js` — env-driven server URL
- `backend/services/broadcastService.js` — domain fallback links
- `backend/utils/mobile/mobileSessionImageService.js` — public URL from env
- `frontend/src/utils/socketUrl.ts` — nginx vs direct socket resolution
- `frontend/src/utils/fileUrl.ts` — domain-based file URLs
- `frontend/package.json` — `-H 0.0.0.0` (prior change retained)

### Environment
- `.env`, `.env.example` (root)
- `backend/.env`
- `frontend/.env`, `.env.production`, `.env.development`
- `Golden-Monday-Mobile-App/.env`, `.env.example`

---

## Environment Variables (Production)

| Variable | Nginx mode value |
|----------|------------------|
| `DEPLOYMENT_MODE` | `nginx` |
| `APP_DOMAIN` | `goldenmonday.addisland.gov.et` |
| `APP_URL` / `AUTH_URL` / `FRONTEND_URL` | `http://goldenmonday.addisland.gov.et` |
| `BASE_URL` / `API_PUBLIC_URL` | `http://goldenmonday.addisland.gov.et` |
| `NEXT_PUBLIC_BASE_URL` | `http://goldenmonday.addisland.gov.et/api` |
| `NEXT_PUBLIC_FILE_URL` | `http://goldenmonday.addisland.gov.et` |
| `NEXT_PUBLIC_SOCKET_URL` | `http://goldenmonday.addisland.gov.et` |
| `DB_HOST` | `localhost` (bare-metal) / `db` (Docker override) |
| `SMS_BASE_URL` | `http://10.32.141.16:13013/cgi-bin/sendsms` (unchanged) |
| `TRUST_PROXY` | `true` |

---

## Nginx Routing

| Path | Target |
|------|--------|
| `/` | frontend:3000 |
| `/api/*` | backend:4000 |
| `/api/auth/login\|me\|...` | backend:4000 |
| `/api/auth/*` (NextAuth) | frontend:3000 |
| `/socket.io/` | backend:5000 (WebSocket) |
| `/uploads/` | backend:4000 |
| `/api-docs` | backend:4000 |

---

## Component Coverage

| Component | Deployment support |
|-----------|-------------------|
| Frontend (Next.js) | Nginx `/`, direct `:3000`, AUTH_URL env |
| Backend API | Nginx `/api`, direct `:4000` |
| PostgreSQL | Docker `db` service, volume `postgres_data` |
| File uploads | Volumes + `/uploads/` nginx route, 100MB limit |
| Email (SMTP) | Env vars passed via `.env` / `env_file` |
| SMS gateway | `SMS_*` env vars, internal IP 10.32.141.16 |
| Authentication | NextAuth on frontend + backend auth split in nginx |
| WebSocket | Nginx `/socket.io/` proxy + direct `:5000` |
| Cron jobs | Started in `app.js` after DB connect |
| Migrations | `docker-entrypoint.sh` → `RUN_DB_MIGRATIONS` |
| Seeders | `docker-entrypoint.sh` → `RUN_DB_SEEDERS` |
| Mobile APK | `EXPO_PUBLIC_API_URL` → domain `/api/mobile` |

---

## Intentionally Unchanged (Internal)

| Item | Reason |
|------|--------|
| Docker healthchecks `127.0.0.1` | In-container self-check |
| `DB_HOST=localhost` in bare-metal `.env` | PostgreSQL on same server |
| `localhost` CORS entries | Local development |
| SMS gateway IP `10.32.141.16` | Separate internal service |

---

## Deployment Commands

### Docker (recommended)

```bash
cp .env.example .env   # edit secrets
docker compose build
docker compose up -d
```

Rebuild frontend after URL changes:

```bash
docker compose build frontend --no-cache
docker compose up -d
```

### Enable HTTPS

1. Place certs in `nginx/ssl/fullchain.pem` and `privkey.pem`
2. `cp nginx/conf.d/app-ssl.conf.example nginx/conf.d/app-ssl.conf`
3. Update all `http://` URLs in `.env` to `https://`
4. `docker compose restart nginx`

### Bare-metal (direct ports)

Set `DEPLOYMENT_MODE=direct` and port-based URLs in `.env`, then:

```bash
cd backend && npm run dev
cd frontend && npm run dev
```

---

## Validation Checklist

- [ ] http://goldenmonday.addisland.gov.et — frontend loads
- [ ] http://goldenmonday.addisland.gov.et/api — API responds
- [ ] http://10.32.141.22 — nginx routes correctly
- [ ] http://10.32.141.22:3000 — direct frontend (if ports published)
- [ ] http://10.32.141.22:4000 — direct API
- [ ] Login / NextAuth flow works via domain
- [ ] File uploads appear at `/uploads/...`
- [ ] Real-time notifications (socket) connect
- [ ] SMS test from Settings (requires VPN to 10.32.141.16)
- [ ] Email notifications send
- [ ] `docker compose ps` — all services healthy
