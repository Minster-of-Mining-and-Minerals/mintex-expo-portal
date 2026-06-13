# Server URL Migration Report

**Date:** 2026-06-12  
**Target server IP:** `10.32.141.22`  
**Scope:** Full monorepo (backend, frontend, mobile app, Docker, nginx)

---

## Summary

All public-facing URLs were updated from `localhost` / `127.0.0.1` to `http://10.32.141.22` with the correct ports. PostgreSQL remains on `DB_HOST=localhost` (same server). Backend and Socket.IO bind to `0.0.0.0` for LAN access.

### Access URLs

| Service | URL |
|---------|-----|
| Frontend (Next.js) | http://10.32.141.22:3000 |
| Backend API | http://10.32.141.22:4000 |
| API base (RTK/NextAuth) | http://10.32.141.22:4000/api |
| Socket.IO | http://10.32.141.22:5000 |
| Mobile API | http://10.32.141.22:4000/api/mobile |
| Swagger | http://10.32.141.22:4000/api-docs |

---

## Files Modified

| File | Changes |
|------|---------|
| `land_authorithy_golden_monday_event_management_system/.env` | All public URLs → 10.32.141.22; `HOST=0.0.0.0`; `DB_HOST=localhost` kept |
| `land_authorithy_golden_monday_event_management_system/.env.example` | Template updated to server IP + local dev override comments |
| `land_authorithy_golden_monday_event_management_system/backend/.env` | `BASE_URL`, `FRONTEND_URL`, `HOST`, `SOCKET_HOST`; fixed invalid `.env` syntax |
| `land_authorithy_golden_monday_event_management_system/frontend/.env` | All `NEXT_PUBLIC_*` and `AUTH_URL` → server IP |
| `land_authorithy_golden_monday_event_management_system/frontend/.env.local` | Created — server IP URLs |
| `land_authorithy_golden_monday_event_management_system/frontend/.env.development` | Created — server IP URLs |
| `land_authorithy_golden_monday_event_management_system/frontend/.env.production` | Created — server IP URLs |
| `land_authorithy_golden_monday_event_management_system/frontend/example.env` | Updated defaults + localhost override comments |
| `land_authorithy_golden_monday_event_management_system/backend/app.js` | CORS origins, socket bind `0.0.0.0`, startup log URLs |
| `land_authorithy_golden_monday_event_management_system/backend/swagger.js` | Server URL from `BASE_URL` |
| `land_authorithy_golden_monday_event_management_system/backend/services/broadcastService.js` | Frontend fallback URL |
| `land_authorithy_golden_monday_event_management_system/backend/utils/mobile/mobileSessionImageService.js` | Public file URL fallback |
| `land_authorithy_golden_monday_event_management_system/frontend/src/utils/socketUrl.ts` | Default socket/API URLs |
| `land_authorithy_golden_monday_event_management_system/frontend/src/utils/fileUrl.ts` | Default file base URL |
| `land_authorithy_golden_monday_event_management_system/docker-compose.yml` | `HOST`, `SOCKET_HOST`, `BASE_URL`, `FRONTEND_URL` env for backend |
| `land_authorithy_golden_monday_event_management_system/nginx/conf.d/app.conf` | Direct LAN access documentation comment |
| `Golden-Monday-Mobile-App/.env` | `EXPO_PUBLIC_API_URL` → server IP |
| `Golden-Monday-Mobile-App/.env.example` | Updated with server + local dev notes |
| `Golden-Monday-Mobile-App/app.config.js` | Default API URL fallback |
| `Golden-Monday-Mobile-App/app.json` | `extra.apiUrl` default |
| `Golden-Monday-Mobile-App/src/utils/env.ts` | Default API URL fallback |

---

## Localhost References Found & Replacements

| Location | Original | Replacement / Action |
|----------|----------|----------------------|
| `backend/.env` `FRONTEND_URL` | `http://localhost:3000` | `http://10.32.141.22:3000` |
| `backend/.env` `BASE_URL` | `http://localhost:4000` | `http://10.32.141.22:4000` |
| `frontend/.env` `NEXT_PUBLIC_BASE_URL` | `http://localhost:4000/api` | `http://10.32.141.22:4000/api` |
| `frontend/.env` `NEXT_PUBLIC_FILE_URL` | `http://localhost:4000` | `http://10.32.141.22:4000` |
| `frontend/.env` `NEXT_PUBLIC_FRONTEND_URL` | `http://localhost:3000` | `http://10.32.141.22:3000` |
| Root `.env` all public URLs | `http://localhost` | `http://10.32.141.22:*` |
| `.env.example` | localhost defaults | server IP defaults |
| `frontend/example.env` | localhost socket | server IP |
| `Golden-Monday-Mobile-App/.env` | localhost API | `http://10.32.141.22:4000/api/mobile` |
| `app.json` / `app.config.js` / `env.ts` defaults | localhost | `10.32.141.22` |
| `backend/app.js` CORS | localhost only | server IP + localhost (dev) |
| `backend/app.js` socket listen | implicit localhost | `0.0.0.0` via `SOCKET_HOST` |
| `swagger.js` | `http://localhost:4000` | `process.env.BASE_URL` |
| `broadcastService.js` fallback | localhost:3000 | 10.32.141.22:3000 |
| `mobileSessionImageService.js` fallback | localhost:4000 | BASE_URL / 10.32.141.22:4000 |
| `socketUrl.ts` fallbacks | localhost | 10.32.141.22 |
| `fileUrl.ts` fallback | localhost:4000 | 10.32.141.22:4000 |

### Invalid `.env` syntax fixed (`backend/.env`)

| Before | After |
|--------|-------|
| `ACCESS_TOKEN_EXPIRATION = '15m';` | `ACCESS_TOKEN_EXPIRATION=15m` |
| `REFRESH_TOKEN_EXPIRATION = '7d';` | `REFRESH_TOKEN_EXPIRATION=7d` |
| `REFRESH_TOKEN_BYTES = 64;` | `REFRESH_TOKEN_BYTES=64` |
| Quoted values with semicolons | Standard `KEY=value` format |

---

## Intentionally Kept localhost / 127.0.0.1

| Location | Reason |
|----------|--------|
| `DB_HOST=localhost` | PostgreSQL on same server (per requirement) |
| `backend/app.js` CORS `http://localhost:3000` etc. | Local development access |
| `.env.example` commented localhost overrides | Dev documentation |
| `MOBILE_APP_ORIGINS=...,http://localhost:8081` | Expo Metro local dev |
| `docker-compose.yml` healthchecks `127.0.0.1` | In-container self-check (not public routing) |
| `backend/Dockerfile` / `frontend/Dockerfile` healthchecks | In-container self-check |
| `Golden-Monday-Mobile-App/src/utils/env.ts` localhost detection | Runtime rewrite for Expo Go dev |
| `Golden-Monday-Mobile-App/src/api/images.ts` localhost rewrite | Legacy image URL fix for dev |
| `backend/app.js` cloudflared comment | Dev tunnel documentation |

---

## CORS Configuration

Allowed origins now include:

- `http://10.32.141.22`
- `http://10.32.141.22:3000`
- `http://10.32.141.22:4000`
- `http://10.32.141.22:5000`
- `http://localhost:3000` (development)
- `FRONTEND_URL`, `BASE_URL`, `APP_URL`, `MOBILE_APP_ORIGINS` from environment

---

## Network Binding

| Service | Bind address |
|---------|----------------|
| Express API | `HOST=0.0.0.0` (port 4000) |
| Socket.IO | `SOCKET_HOST=0.0.0.0` (port 5000) |
| Next.js (Docker) | `HOSTNAME=0.0.0.0` (port 3000) |

---

## Post-Deployment Checklist

1. **Restart backend** after `.env` change: `cd backend && npm run dev`
2. **Restart frontend** with network binding:
   ```bash
   cd frontend
   npm run dev -- -H 0.0.0.0
   ```
   Or set `HOSTNAME=0.0.0.0` in production start.
3. **Windows Firewall** — allow inbound TCP **3000**, **4000**, **5000**
4. **Verify from another machine:**
   - http://10.32.141.22:3000
   - http://10.32.141.22:4000
   - http://10.32.141.22:4000/api-docs
5. **Mobile app** — rebuild/restart Expo after `.env` change: `npx expo start -c`
6. **SMS gateway** remains at `10.32.141.16:13013` (separate internal service)

---

## Remaining Manual Actions

- If using **Docker Compose**, rebuild frontend so `NEXT_PUBLIC_*` build args are baked in:
  ```bash
  docker compose build frontend
  docker compose up -d
  ```
- For **production Next.js**, rebuild after env changes (`NEXT_PUBLIC_*` are build-time variables).
- Confirm server NIC IP is actually `10.32.141.22` (`ipconfig` on Windows).
