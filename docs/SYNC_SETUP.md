# Turning on sign-in sync (phone + computer)

Petal Break works fully without this. Once it is set up, a **Phone + computer** section under
**MORE** lets you sign in with an email and password, and your garden syncs automatically between
every device you sign in on. Takes about 15 minutes, free.

How it works: each device keeps its own copy (so it still works offline). On sign-in, when the app
comes back to the foreground, and a few seconds after each change, it downloads the cloud copy,
merges the two (`src/lib/sync.ts`), and uploads the result. One database row per user, locked down
with row-level security so nobody can read anyone else's garden.

## 1. Create a free Supabase project

1. Go to <https://supabase.com> and sign up (GitHub sign-in is fine).
2. Click **New project**.
   - Name: `petal-break`
   - Database password: click **Generate**, then save it in your password manager (you will rarely need it).
   - Region: the one closest to you (for Hong Kong or Perth, pick Singapore).
3. Click **Create new project** and wait a minute or two until it says it is ready.

## 2. Create the table

1. In the left sidebar open **SQL Editor**, then **New query**.
2. Open [`supabase/schema.sql`](../supabase/schema.sql) from this repo, copy everything, paste it in.
3. Click **Run**. You should see "Success. No rows returned".

## 3. Set up sign-in

1. Left sidebar: **Authentication**, then **Sign In / Providers** (may be called **Providers**).
2. Make sure **Email** is enabled.
3. Recommended for a personal app: turn **Confirm email** **off**, then **Save**.
   Why: the free built-in email sender only sends 2 emails per hour, and you don't need to confirm your own address.
   (If you leave it on, new accounts get a confirmation link first; tap it, then sign in in the app.)
4. Still under **Authentication**, open **URL Configuration**:
   - **Site URL**: `https://eshaha-r.github.io/petal-break/`
   - **Redirect URLs**: add `https://eshaha-r.github.io/petal-break/` and `http://localhost:5173/`
   - Save.

## 4. Copy the two connection values

1. Left sidebar: **Project Settings** (gear icon), then **API Keys** (on some projects: **Data API** / **API**).
2. Copy the **Project URL**. It looks like `https://abcdefghijkl.supabase.co`.
3. Copy the **publishable** key (starts with `sb_publishable_`). On older projects it is called the
   **anon public** key; that works too.

> Never copy the **secret** / **service_role** key anywhere. The publishable key is meant to be public:
> it is safe in a website because the row-level security from step 2 decides what it can touch.

## 5. Give them to GitHub

1. Open the repo on GitHub: **Settings** tab, then **Secrets and variables**, then **Actions**.
2. Choose the **Variables** tab (not Secrets), then **New repository variable**. Add two:

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | the Project URL |
   | `VITE_SUPABASE_KEY` | the publishable key |

3. Go to the **Actions** tab, click **Deploy to GitHub Pages**, then **Run workflow** (or just push any commit).
   When it finishes (green tick), the site has sign-in.

## 6. Try it

1. On your computer, open the site, go to **MORE**, choose **New account**, enter an email and a password (8+ characters).
2. On your phone, open the site (or the home-screen app), **MORE**, **Sign in** with the same email and password.
3. Both gardens merge. Play a break on one device; the other updates next time you open it.

## Running locally with sync

Create a file called `.env.local` in the project folder (it is ignored by git):

```
VITE_SUPABASE_URL=https://abcdefghijkl.supabase.co
VITE_SUPABASE_KEY=sb_publishable_xxxxxxxx
```

then `npm run dev`.

## Good to know

- **Free projects pause after about a week with no activity.** Using the app counts as activity. If it
  does pause, Supabase emails you; open the project dashboard and press **Restore**. The app keeps working
  offline in the meantime and syncs again afterwards.
- **Only three breaks a day count, across devices.** If two devices are offline and both play, the merge keeps
  the earliest three breaks of that day.
- **Signing out** keeps the garden on that device. To wipe everything, sign out first, then **Clear my garden**.
  Your cloud copy can be deleted in Supabase under **Table Editor > saves**.
