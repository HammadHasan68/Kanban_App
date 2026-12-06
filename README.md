# Kanban Board MVP

Single-board Kanban project-management web app built with Next.js, TypeScript, Tailwind CSS, dnd-kit, and Supabase.

## Features
- Five fixed columns with inline renaming.
- Cards with title, details, and responsible person.
- Drag-and-drop cards across and within columns.
- Add and delete cards, persisted per user in Supabase Postgres with Row Level Security.
- Supabase Auth email and password sign-in.
- Day and Night contrast themes.

## Setup
1. Apply `supabase/schema.sql` in your Supabase SQL Editor.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `frontend/.env.local`.

## Commands
Run inside `frontend/`:

```bash
npm run dev
npm run test
npm run test:e2e
npm run build
```
