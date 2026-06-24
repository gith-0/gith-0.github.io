# Architectural Portfolio — PRD

## Original Problem Statement
Premium world-class architectural portfolio website with two pages (Home + Project Details) and a CMS where only the admin can edit. Visitors are read-only. Minimalist luxury aesthetic, large typography, smooth animations, fully responsive.

## Architecture
- Backend: FastAPI + MongoDB (Motor async driver), JWT (Bearer + cookie) auth, bcrypt password hashing, local file uploads served from /uploads.
- Frontend: React 19 + react-router 7, Tailwind, framer-motion, lenis smooth scroll, sonner toasts. Off-white + charcoal palette, Playfair Display + Outfit fonts.
- Auth: single admin seeded from env (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Bearer token stored in localStorage (`admin_token`).

## User Personas
- Visitor — anonymous, read-only viewer of projects, contact, and portfolio downloads.
- Admin (the architect) — manages all content via /admin (login, project CRUD, contact edits, portfolio file replacement, media uploads).

## Core Requirements
- Home: hero (image + name + title + intro + CTA), projects grid (asymmetric Tetris), skills, contact.
- Project detail: hero, meta (location/area/year/status), concept, asymmetric image gallery, video, downloads (project PDF + studio portfolio).
- CMS: project CRUD, image/video/PDF uploads, contact + bio + social editor, replaceable portfolio file. Only admin can mutate; everyone reads.

## Implemented (2025-12)
- Backend (`/app/backend/server.py`)
  - Auth: POST /api/auth/login, /logout, GET /me
  - Projects: GET (list/detail public), POST/PUT/DELETE (admin only)
  - Contact singleton: GET (public), PUT (admin)
  - Portfolio file singleton: GET (public), PUT (admin)
  - Upload: POST /api/upload (multipart, images/videos/pdfs), served from /uploads
  - Seeds 1 admin + 6 sample projects on startup
- Frontend
  - / — Home (Hero / Projects / Skills / Contact / Footer)
  - /project/:id — Project Detail (Hero / Meta / Concept / Gallery / Video / Downloads)
  - /admin/login — Login (JWT)
  - /admin — Dashboard (Projects · Contact & Bio · Portfolio File tabs) + Project Editor with media uploads
- 100% pass on backend (15/15) + frontend test runs (testing_agent_v3 iteration 1)

## Test Credentials
See `/app/memory/test_credentials.md` — admin@studio.com / studio2026

## Prioritized Backlog
- P1: PATCH-style update endpoint (avoid sending full project for small edits)
- P1: Add brute-force lockout on /auth/login (5 fails → 15 min)
- P1: Drag-to-reorder for projects and gallery images in admin
- P2: Switch from `@app.on_event` to FastAPI lifespan handlers
- P2: Image optimisation pipeline (auto webp + responsive srcset) on upload
- P2: Project case studies — multilingual fields, custom hero text alignment
- P3: Cloudinary / S3 storage option (env-switchable)
- P3: Public-facing "Press / Awards" section
