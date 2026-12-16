# MindCare – Your Mental Wellness Companion

A confidential, multilingual (Tamil, English, Hindi), role-based mental wellness platform built for college students using Node.js, Express, MongoDB/Mongoose, and a single-deployment responsive SPA.

## Key Capabilities
- **Student Wellness Suite:** Dashboard, PHQ-9 & GAD-7 (with exact scoring bands and item-9 safety escalation), non-validated Academic Pressure Check, 7-mood tracker with 30-day Chart.js trend & per-entry counsellor sharing, public Resource Library, conflict-free Counsellor Booking, consent-gated Urgent Support, Safety Plan Builder, Guided Breathing Exercise, Crisis-Aware AI Companion, and Privacy Centre (access logs, JSON export, account deletion).
- **Counsellor Workspace:** Approve/reject/reschedule bookings, manage urgent support queue (`open -> acknowledged -> in_progress -> resolved`), view strictly shared student records (access-logged), and maintain author-only private session notes.
- **Admin Governance:** Counts and workflow status only (strictly blocked from reading journals, screening answers, escalation messages, or session notes), k-anonymous Campus Pulse (`< 10` students per group hidden), staff provisioning, resource management, and escalation assignment.
- **Honest Integrations:** Unconfigured SMTP (`forgot-password`) and unconfigured `LLM_API_KEY` (`assistant`) explicitly report unavailability instead of faking behaviour.

## Quick Commands
- `npm install` — install dependencies
- `npm run seed` — seed admin, demo counsellor, demo student, and sample resources
- `npm start` — start Express API + SPA server
- `npm test` — run syntax check, i18n key parity check, API smoke tests, JSDOM UI tests, and MongoDB E2E tests

See [DEPLOY.md](DEPLOY.md) for MongoDB Atlas, Render, and Vercel instructions.
