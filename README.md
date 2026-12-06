# Red Sea Institute website

Public website and staff admin for the Red Sea Institute (RSI).

- **Public site:** Home, Research (4 programmes), Publications (search/filter), Article pages, Experts directory and profiles, Events with registration and calendar download, Take Five video series, About, Contact.
- **Admin at `/admin`:** staff log in, write articles in a rich-text editor, upload video, manage experts/staff (photo, bio), events, and see contact messages, registrations and subscribers. Anything set to **Published** appears on the site automatically (within about a minute, or instantly after saving).

| Layer | Tool | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript | Server components, server actions, no separate API server |
| Database, login, files | Supabase (Postgres, Auth, Storage) | Security rules are in the SQL migration |
| Video | Mux | Direct browser upload, adaptive streaming, webhook marks it ready |
| Hosting | Vercel | Auto-deploys from GitHub |
| Editor | Tiptap | Output is sanitised on save and again on render |

Design reference: the approved design canvas is at https://claude.ai/artifact/7jTPEfS3UHnvQomcGkDoua (ask the owner for access). Tokens: Navy `#0B2D4B`, Horizon Orange `#D45A1F`, Sand `#E8E8E3`, Teal `#2F6F8F`, Paper `#F4F4F0`. Fonts: DM Sans (headlines/UI), Libre Caslon Text (body), Montserrat (tags and section headings). All tokens live at the top of `app/globals.css`.

---

## 1. Run it locally

```bash
npm install
cp .env.example .env.local     # then fill in the values (section 3 and 4)
npm run dev                    # http://localhost:3000
npm run lint                   # TypeScript check
npm run build                  # production build
```

The site renders without any keys (empty states), so you can browse the layout before connecting services. `/admin` shows a setup notice until Supabase keys are present.

## 2. Repository access (owner, one time)

1. On GitHub: **New repository** → name `red-sea-institute` → **Private** → create (empty, no README).
2. Upload this project (drag the unzipped files onto the repo page, or `git init && git add . && git commit -m "Initial site" && git remote add origin <url> && git push -u origin main`).
3. Add the developer: repo → **Settings → Collaborators → Add people** (or add them to your GitHub organization). They accept by email and can then clone and push. Use a branch + pull request workflow if you want to review changes before they go live; Vercel makes a preview link for every pull request.

## 3. Supabase (database, login, image/PDF storage)

1. Create a project at supabase.com (free plan is fine to start; **Pro, $25/month, is recommended for production** because free projects pause after a week of inactivity and have a 1 GB file limit).
2. **SQL Editor → New query:** paste `supabase/migrations/0001_schema.sql` → Run.
3. Optional sample content from the design: paste `supabase/seed.sql` → Run. Delete the sample rows in `/admin` before launch.
4. **Project Settings → API:** copy `Project URL`, `anon public` key and `service_role` key into `.env.local` (and Vercel, section 5). The service-role key is secret: never commit it, never expose it in browser code. It is used only on the server for form submissions and the Mux webhook.
5. **Authentication → Providers → Email:** turn **off** "Allow new users to sign up" (staff are invited, the public cannot register).
6. **Authentication → URL Configuration:** set Site URL to the production URL, and add `http://localhost:3000/**` and the production URL to Redirect URLs (password-reset links use this).
7. **Authentication → Users → Add user → Create new user** for the first staff member (tick "Auto confirm"). **The first user created becomes `admin`; everyone after is `editor`.** Admins can change roles at `/admin/team`.

Storage: the migration creates a public `media` bucket (staff can upload, everyone can read). Uploaded images and PDFs get public URLs.

How security works: row-level security is enabled on every table. The public (anon) key can only read published content; only logged-in staff can write; form tables (`contact_messages`, `registrations`, `subscribers`) cannot be read or written by the public at all, the site writes to them through server actions using the service-role key. `/admin/*` is also protected in `middleware.ts`.

## 4. Mux (video for Take Five)

1. Create an account at mux.com. The free plan allows 10 stored videos and 100K delivery minutes a month; upgrade when you outgrow it.
2. **Settings → API Access Tokens → Generate new token** with *Mux Video* Full Access. Put the ids in `MUX_TOKEN_ID` and `MUX_TOKEN_SECRET`.
3. **Settings → Webhooks → Create new webhook:** URL `https://YOUR-DOMAIN/api/mux/webhook` (environment: Production). Copy its **Signing secret** into `MUX_WEBHOOK_SECRET`.
4. Flow: admin → **Take Five videos → Upload a video** → the browser uploads straight to Mux → Mux calls the webhook when ready → the video row becomes `ready` → set it to Published.

For local testing the webhook needs a public URL (e.g. `ngrok http 3000`); otherwise upload on a Vercel preview deployment.

## 5. Deploy on Vercel

1. vercel.com → **Add New → Project → Import** the GitHub repo. Framework is detected automatically.
2. Add every variable from `.env.example` under **Settings → Environment Variables** (Production and Preview).
3. Deploy. Every push to `main` redeploys; pull requests get preview URLs.
4. **Domain:** buy the domain, then Vercel → **Settings → Domains → Add** and follow the DNS instructions. Set `NEXT_PUBLIC_SITE_URL` to `https://your-domain` and redeploy. Update the Supabase Site URL and the Mux webhook URL to match.
5. **Plan:** Vercel's free Hobby plan is restricted to personal, non-commercial use. An organisation's site should use **Pro ($20/month per seat)**.

Optional: set `RESEND_API_KEY` (resend.com, verify the domain) so contact-form messages and event registrations also arrive by email at `NOTIFY_EMAIL`. Without it they are still stored and visible in `/admin`.

## 6. Where things live

```
app/(site)/…              public pages (home, research, publications, experts, events, take-five, about, contact)
app/admin/…               staff area: login, (panel)/ pages, actions.ts holds every save/delete
app/api/mux/webhook       Mux → site callback
app/actions/forms.ts      contact, registration, subscribe (validated with zod, honeypot field)
components/               Header, Footer, shared cards; components/admin = editor, uploaders
lib/content.ts            static copy: About, Mission, Values, Research programmes, contact details
lib/data.ts               all public database reads
lib/util.ts               topic/region/type lists, slug + date helpers, HTML sanitiser
supabase/migrations       database schema and security rules
supabase/seed.sql         optional sample content from the design
public/brand              logos (SVG)
```

- **Public pages cache for 60 seconds** (`export const revalidate = 60`) and are refreshed immediately when staff save. Scheduled articles go live by themselves once their time passes (the database rule checks `published_at <= now()`), visible within a minute.
- **Topics, regions, article types and expert groups** are lists in `lib/util.ts`; edit them there (they are also check-constrained or free text in the database, see the SQL).
- **About / Research / Values copy** is in `lib/content.ts` and changes with a code deploy. If the client wants to edit these without a developer, the next step is a `pages` table + admin form.

## 7. Known gaps / suggested next steps for the developer

- **Visual polish pass against the design canvas.** Structure, content, colours, type and responsive behaviour are in; hero artwork, hover details, photo treatments and some spacing were rebuilt in plain CSS and should be compared side-by-side with the canvas.
- **Expert photos and article images** are uploaded through the admin; the design's illustrative portraits are not included (initials are shown until a photo is uploaded).
- **Social links** in the footer/contact page point to the platforms' home pages; replace with the Institute's real profiles in `components/Footer.tsx` and `app/(site)/contact/page.tsx`.
- **Email addresses** (`hello@`, `media@`, `press@theredseainstitute.org`) are placeholders in `lib/content.ts` until mailboxes exist.
- **Newsletter:** subscribers are stored and exportable as CSV (`/admin/subscribers`). Sending a digest needs an email service (Resend, Mailchimp or similar); not included.
- **Search** is a simple title/summary match on Publications. If it needs ranking or full text, add a Postgres `tsvector` column.
- **Analytics, cookie banner, privacy policy and terms pages** are not included.
- Add automated tests and a staging Supabase project if the team grows.

## 8. Day-to-day: how staff publish

See `docs/STAFF-GUIDE.md` (plain-language, for non-technical editors).

## Design fidelity (important for developers)

The public pages are generated from the approved design files so they match it exactly.
The generator lives in `tools/` (Python) and writes `lib/design/**` and `app/design.css`.
Do not hand-edit generated files in `lib/design/pages`; change the data in Supabase, or re-run the generator
against an updated design export. When the database is empty the pages show the design's own sample content.
Page behaviour (forms, video playback, share, filters) is in `components/Enhance.tsx`.

After running `tools/step*.py`, run `python3 tools/post.py` (it makes article bylines and dates link to the article, not the author).
