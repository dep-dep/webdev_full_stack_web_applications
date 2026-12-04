# IMR Movie Portal

A full-stack web portal for the **Internet Movies Rental Company (IMR)** to manage its catalogue of movies and TV shows. Built for CPRG 306 (Web Development 2) at SAIT.

**Live site:** [https://webdevfullstackwebapplications.vercel.app](https://webdevfullstackwebapplications-h9faekatf-dep20.vercel.app/)

## Demo account

| Email | Password | Role |
|---|---|---|
| `demo.viewer@example.com` | `WebdevTest123` | Viewer: browse and search the catalogue |

This login is shared and public, so it can't add, edit or delete anything. An admin demo login is not published here because this repository is public; ask the team for it.

## Features

- **Movies & TV catalogue** listing each title's name, actors, release year and type
- **Add, edit and delete**, for admin accounts only
- **Two kinds of account.** Admins can change the catalogue. Viewers can browse it but not change it
- **Search** by title, actor or year, plus an **All / Movies / TV shows** filter
- **OMDb suggestions:** when adding a title, admins can pick from [OMDb](https://www.omdbapi.com/) results to fill in the actors, year and type automatically
- **Data validation** in three places: in the browser, on the server, and in the database
- Custom sticky navbar (shows the signed-in user and their role) and a site-wide footer
- Light and dark themes, and a layout that works on phones and desktops

## Team

| Member | Contributions |
|---|---|
| Isaac Jenkins | Project setup, database schema and security rules, navbar and layout, movies page with add/edit/delete, Zod validation |
| Harderick Dhillon | Repository setup, OMDb API and title suggestions, TV show support, duplicate protection |
| Jed Belayneh | Site footer |
| Evgeny Kutepov | Catalogue search |

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions) with TypeScript
- [Supabase](https://supabase.com): Postgres database, authentication, and Row Level Security
- [Tailwind CSS](https://tailwindcss.com) and [shadcn/ui](https://ui.shadcn.com) components
- [Zod](https://zod.dev) for validation
- Deployed on [Vercel](https://vercel.com)

## How access works

| | Logged out | Viewer | Admin |
|---|---|---|---|
| Home page | ✅ | ✅ | ✅ |
| Browse and search the catalogue | Redirected to login | ✅ | ✅ |
| Add, edit, delete titles | | | ✅ |

Every new account starts as a **viewer**. Admin rights are given in the Supabase dashboard (see below), so nobody can make themselves an admin from the app. The rules are enforced three times:

1. The interface hides the admin buttons.
2. Each server action checks the user's role.
3. Supabase's Row Level Security policies refuse changes from non-admins.

## Data validation

The same Zod schema (`schemas/movie.ts`) checks every title in the browser and again on the server. The database applies the same rules a third time (`supabase/schema.sql`).

| Field | Rules |
|---|---|
| Title | Required, 1–200 characters, extra spaces trimmed |
| Actors | At least 1, at most 50, each name up to 100 characters. Blank and duplicate names (ignoring capitals) are removed |
| Release year | A whole 4-digit year from 1888 (the first film) to 5 years from now (to account for upcoming releases) |
| Type | Movie or TV show |
| Duplicates | The same title, year and type can't be added twice |

## Running it locally

**Requirements:** Node.js 20.9 or newer, and a Supabase project.

```bash
git clone https://github.com/dep-dep/webdev_full_stack_web_applications.git
cd webdev_full_stack_web_applications
npm install
```

Copy `.env.example` to `.env.local` and fill in your values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
OMDB_API_KEY=your-omdb-api-key   # optional; without it the form simply shows no suggestions
```

Never commit `.env.local`. Never use Supabase's secret (`sb_secret_`) key in this app.

Then start the development server and open http://localhost:3000:

```bash
npm run dev
```

## Setting up the database

In the Supabase dashboard:

1. **SQL Editor:** run `supabase/schema.sql` (tables, validation trigger, security rules), then `supabase/seed.sql` (sample movies and TV shows). Both files are safe to run more than once.
2. **Authentication → Sign In / Providers → Email:** turn off **Confirm email** so new accounts can sign in straight away.
3. **Authentication → URL Configuration:** set the Site URL to your deployed address and add `http://localhost:3000/**` to the Redirect URLs.
4. Sign up in the app, then make your account an admin in the SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Run the production build |
| `npm run lint` | Check the code with ESLint |
| `npm run seed:omdb` | Look up a larger list of real titles on OMDb and write `supabase/seed-omdb.sql` (needs `OMDB_API_KEY`) |

## Project structure

```
app/
  page.tsx              Home page
  movies/page.tsx       Catalogue page (loads movies and the user's role)
  movies/actions.ts     Server actions: addMovie, updateMovie, deleteMovie
  api/omdb/route.ts     Admin-only OMDb search and lookup
  auth/                 Login, sign-up, password reset
components/
  navbar.tsx, footer.tsx
  movies/               Movie list, card, form, search, OMDb autocomplete
  ui/                   shadcn/ui building blocks
lib/
  auth.ts               getCurrentUser(): who is signed in and their role
  types.ts              Shared TypeScript types
  supabase/             Supabase clients for the browser and the server
schemas/movie.ts        Zod validation schema
supabase/               SQL for the database schema and sample data
```
