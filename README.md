# LIFE OS

A personal command center for your day: tasks, habits, goals, calendar, notes and statistics, in one fast
dark-mode app built for your phone.

- **Static site.** React + TypeScript + Vite. No server, no build-time secrets, nothing to host except files.
- **Your data stays on your device** (IndexedDB, with a localStorage fallback). Optional cloud backup through your own Supabase project.
- **Installable and offline.** A PWA with a service worker, so it opens from your home screen and works without a connection.
- **Hosted on GitHub Pages** at `https://USERNAME.github.io/REPO/`, deployed automatically on every push to `main`.

## Put it online (GitHub Pages)

This project is already configured for GitHub Pages. You do not need to change any settings in the code.

### 1. Create a repository

1. Go to <https://github.com/new>.
2. Name it, for example `life-os`. (Any name works. The deployment reads the name automatically.)
3. Choose **Public**. GitHub Pages on a free account requires a public repository.
4. Leave "Add a README", ".gitignore" and "license" **unchecked**, because this project already has them.
5. Click **Create repository**.

### 2. Upload the project

**Option A: command line** (recommended). From this project's folder:

```bash
git init -b main
git add .
git commit -m "LIFE OS"
git remote add origin https://github.com/USERNAME/life-os.git
git push -u origin main
```

Replace `USERNAME` and `life-os` with your own. The branch **must be called `main`**, because the workflow runs on pushes to `main`.

**Option B: in the browser.** On the empty repository page click **uploading an existing file**, drag in the *contents* of this
folder (not the folder itself, and not `node_modules` or `dist`), and commit to `main`. Make sure the hidden `.github` folder is included,
since it holds the deployment workflow. Dragging from a file manager can skip hidden folders, so the command line is more reliable.

### 3. Turn on GitHub Pages and set the deployment source

1. In your repository open **Settings**, then **Pages** (left sidebar).
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
   (Do not pick "Deploy from a branch". The workflow publishes the build itself.)

Do this once. If the first workflow run already failed because Pages was not enabled yet, open the **Actions** tab,
pick the failed run and click **Re-run all jobs**.

### 4. Wait for the deployment

Open the **Actions** tab. The workflow **Deploy LIFE OS to GitHub Pages** starts on its own after each push to `main`
and takes about a minute. A green check on both `build` and `deploy` means it is live.

### 5. Find your live URL

- Go to **Settings, Pages**. The address is shown at the top ("Your site is live at …").
- It is also on the finished workflow run, under the **deploy** job.
- The format is `https://USERNAME.github.io/REPO/`, for example `https://sam.github.io/life-os/`.

Open it on your phone, then see [Install on your phone](#install-on-your-phone).

### Updating the app later

Change anything, commit and `git push`. The workflow rebuilds and redeploys automatically. Installed copies show a
"A new version of LIFE OS is ready" message with a **Reload** button. They never reload on their own while you are typing.

### How the subpath is handled

A project site lives at `/REPO/`, not at the domain root, so assets would 404 with a naive build.

- The workflow reads the correct base path from GitHub (`actions/configure-pages`) and passes it to Vite as `VITE_BASE`.
  This also works for `USERNAME.github.io` repositories (base `/`) and custom domains.
- Without `VITE_BASE` (for example `npm run build` on your own computer) the build uses a relative base, which works from any folder.
- **Routing uses the URL hash** (`#/tasks`), so refreshing or opening a deep link never needs server support and can never 404.
  If someone opens a path-style link such as `/REPO/tasks`, the generated `404.html` redirects to the app.

## Run it on your computer

Requires Node.js 20.19+ or 22.12+.

```bash
npm install        # install dependencies
npm run dev        # development server with hot reload, http://localhost:5173
npm test           # unit tests (streaks, quick-add parsing, stats, import validation, timeline)
npm run build      # type-check, then build to dist/
npm run preview    # serve the production build locally
```

To test the build exactly as GitHub Pages serves it, with the subpath:

```bash
VITE_BASE=/life-os/ npm run build
```

## Install on your phone

LIFE OS is a Progressive Web App. Installing it adds an icon to your home screen and opens it full screen. This is not an app store
download, and nothing is submitted to an app store.

- **iPhone (Safari):** tap **Share**, then **Add to Home Screen**.
- **Android (Chrome):** open the browser menu, then **Install app** (or **Add to Home screen**). Settings inside the app also shows an **Install** button when your browser offers one.

After the first visit the app works offline. Your data is kept on the device either way.

## Your data and backups

- Everything is saved in this browser on this device. Clearing site data or switching phones starts you with an empty app,
  so **export a backup now and then** (Settings, Export). Importing restores it, and you always get a confirmation first.
- The app asks the browser to protect its storage from automatic cleanup, and writes a synchronous safety copy if you leave the page while a save is still in progress.
- On first launch you get sample data so you can look around. Remove it from the banner on Home or in Settings. Your own items are never touched.
- GitHub Pages only serves files, so the app can never write to your repository. Nothing about your data goes to GitHub.

## Optional: cloud backup with Supabase

Skip this if you only use one device. To keep a copy in the cloud or move between devices:

1. Create a free project at <https://supabase.com>.
2. In **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql). It creates one table with Row Level Security, so each person can only ever read or write their own row.
3. In the app, open **Settings, Cloud backup**, paste the **Project URL** and the **anon (public)** key (Supabase, Project Settings, API), then create an account or sign in.
4. Use **Upload this device** or **Download cloud copy**. Sync is manual on purpose, and both directions ask before replacing anything.

Security: the anon key is meant to be public, and Row Level Security is what protects your data. The app **refuses** a `service_role`/secret key.
Never put a secret key in any frontend code. To pre-fill the connection for a deployment, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as repository
**variables** (Settings, Secrets and variables, Actions, Variables). See [`.env.example`](.env.example).

## What is inside

| Screen | What it does |
| --- | --- |
| **Home** | Today's progress ring, focus task, tasks with quick add, habits, upcoming events, goals, quick actions. Reorder or hide sections with *Customize Home*. |
| **Tasks** | Today, Upcoming, Overdue, Completed. Priorities, categories, deadlines, descriptions, search, filters, sorting. Quick add understands `Call dentist tomorrow 3pm !high #health`. |
| **Habits** | Daily or weekly habits, one-tap check-in, correct streaks, week navigation, monthly history, completion rates, 12-week heatmap, archive. |
| **Goals** | Track by steps, percent or amount (in your currency). Deadlines, progress, completed-goal history. |
| **Calendar** | Month, week and agenda views. Events and tasks together on one timeline. |
| **Notes** | Instant notes, autosave, tags, pinning and search. |
| **Statistics** | Weekly tasks, monthly productivity, habit rates, goal completion and activity history, all calculated from your stored data. |
| **Settings** | Name, accent color, currency, week start, Home layout, install, export/import, sample data, optional cloud backup. |

### Project structure

```
.github/workflows/deploy.yml   Official GitHub Pages deployment (build + deploy)
public/                        Icons (favicon, PWA, maskable, Apple touch)
scripts/make_icons.py          Regenerates the icons
supabase/schema.sql            Optional cloud backup table and security policies
src/
  main.tsx, App.tsx            Entry point, hash router, lazy-loaded screens
  features/                    One folder per screen (home, tasks, habits, goals, calendar, notes, stats, settings, more)
  components/                  Shared UI: sheets, forms, task rows, heatmap, navigation
  store/                       Zustand store and the persistence layer
  lib/                         Pure logic: streaks, stats, quick-add parser, validation, import sanitizing, cloud sync
vite.config.ts                 Base path for GitHub Pages, PWA manifest, service worker, 404 redirect
```

## Troubleshooting

- **The workflow fails at "Configure Pages".** Pages is not enabled yet. Do step 3 (Source: GitHub Actions), then re-run the job.
- **The page is blank or assets 404.** Make sure the site was deployed by the workflow (not by branch deployment) so it received the right base path.
- **I still see an old version.** Close and reopen the installed app, or use the **Reload** button when the update message appears.
- **My data disappeared.** Browser data was cleared or you are in a different browser or profile. Import your latest backup in Settings.
