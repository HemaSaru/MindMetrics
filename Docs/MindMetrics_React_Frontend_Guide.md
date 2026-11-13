# MindMetrics: React Frontend Development Guide

This guide covers the frontend of MindMetrics: the public landing page, signup and login, and the signed-in application with its dashboards and charts, for both Clients and Practitioners.

## 1. Responsibilities

React handles:
- The UI.
- Forms and validation messages.
- Calling the .NET API.
- Charts.

React does not calculate sentiment, choose treatments or enforce permissions. It displays what the API returns. Hiding a page from the wrong role is only a convenience; the API enforces access.

`@supabase/supabase-js` is used for **authentication only** (signup, login, logout, session). All data comes from the .NET API.

## 2. Setup

```bash
npm create vite@latest mindmetrics-web -- --template react-ts
cd mindmetrics-web
npm install react-router-dom @supabase/supabase-js @tanstack/react-query recharts
npm install -D tailwindcss @tailwindcss/vite
```

(Plain JavaScript works too, but TypeScript makes API shapes easier to track.)

Add the Tailwind plugin to `vite.config.ts` and `@import "tailwindcss";` in `src/index.css`, following the Tailwind docs for Vite.

**Environment variables** (`.env`, never committed):

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>
VITE_API_BASE_URL=https://localhost:7000
```

The anon key is meant to be public, but never put a `service_role` key in the frontend.

## 3. Folder structure

```
src/
├─ lib/
│  ├─ supabase.js          Supabase client (auth only)
│  └─ api.js               fetch wrapper that attaches the JWT
├─ auth/
│  ├─ AuthProvider.jsx     session + role context
│  ├─ ProtectedRoute.jsx   redirects if not signed in / wrong role
│  └─ useAuth.js
├─ components/
│  ├─ layout/              Navbar, Sidebar, AppShell, Footer
│  ├─ charts/              TrendChart, ScoreGauge, ScoreDistribution
│  └─ ui/                  Button, Card, Input, Spinner, EmptyState, Toast
├─ pages/
│  ├─ public/              Landing, Login, Signup, NotFound
│  ├─ client/              Journal, History, Insights, MyPractitioner, Notes
│  └─ practitioner/        Overview, Clients, ClientDetail
├─ hooks/                  useJournal, useTrends, useClients ...
├─ types/                  API response types
├─ App.tsx                 routes
└─ main.tsx
```

## 4. Routes

| Path | Page | Access |
|---|---|---|
| `/` | Landing page | Public |
| `/login` | Login | Public (redirects if signed in) |
| `/signup` | Signup | Public |
| `/app` | Redirects by role | Signed in |
| `/app/journal` | Write an entry, see result | Client |
| `/app/history` | Past entries and trend chart | Client |
| `/app/insights` | Charts and statistics | Client |
| `/app/practitioner` | Choose or view practitioner | Client |
| `/app/notes` | Notes from the practitioner | Client |
| `/app/overview` | Summary across clients | Practitioner |
| `/app/clients` | Client list | Practitioner |
| `/app/clients/:id` | Client trend, entries, notes | Practitioner |
| `*` | Not found | Public |

## 5. Auth layer

### `lib/supabase.ts`

```ts
import { createClient } from '@supabase/supabase-js';
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
```

### `lib/api.ts`

One wrapper that attaches the current access token to every call:

```ts
import { supabase } from './supabase';

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401) { await supabase.auth.signOut(); throw new Error('Session expired'); }
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.title ?? 'Request failed');
  return res.status === 204 ? (undefined as T) : res.json();
}
```

The JavaScript app in this workspace uses `.env.example` as the template for its local `.env` file. The API responses consumed by its workspace screens use these JSON shapes:

- `GET /api/journal`: an array of `{ id, content, score, createdAt, recommendation }`.
- `POST /api/journal`: `{ score, recommendation: { name, description }, showCrisisNotice }`.
- `GET /api/practitioner/clients`: an array of `{ id, fullName, latestScore, lastEntryAt }`.
- `GET /api/practitioner/clients/{id}/trends`: an array of `{ date, averageScore }`.

Use camelCase JSON consistently, or update the frontend mapping if the API serializes different property names.

### `AuthProvider`

- On mount, call `supabase.auth.getSession()` and subscribe to `onAuthStateChange`.
- Store the session, and read the role from `session.user.app_metadata.role`.
- Expose `{ session, user, role, loading, signOut }`.
- While `loading` is true, render a spinner so signed-in users don't flash the login page.

### `ProtectedRoute`

- If loading: spinner.
- If no session: redirect to `/login`.
- If `allowedRoles` is given and the user's role isn't in it: redirect to `/app`.
- Otherwise render the children.

## 6. Public pages

### 6.1 Landing page (`/`)

Aim for a calm, trustworthy look, since this is a wellness product. Soft colors, generous whitespace, one accent color.

Sections, top to bottom:

1. **Navbar:** logo, links (Features, How it works, For Practitioners), Login and a highlighted Sign up button. Collapse to a menu on mobile.
2. **Hero:** headline (for example, "Understand your emotions. Get guidance that fits."), a one-line subheading, two buttons (Get started, For practitioners), and an illustration or a product screenshot of the dashboard.
3. **How it works:** three steps with icons:
   1. Write a journal entry.
   2. We analyze your emotional tone.
   3. Receive a suggested wellness practice, and share progress with your practitioner.
4. **Features:** cards for Sentiment tracking, Personalized recommendations, Trend visualization, Practitioner dashboard, Secure and private.
5. **For Practitioners:** a short block with a trend-chart mock and a Join as practitioner button.
6. **Privacy and trust:** short statements about encryption, role-based access and that only an assigned practitioner can see entries.
7. **Disclaimer:** "MindMetrics is a wellness tool, not a medical service or a replacement for professional care." Include a helpline note.
8. **Footer:** links, project credit.

Build it as a static page with no API calls, so it loads fast. Use Tailwind responsive classes (`md:`, `lg:`) and test at phone width.

### 6.2 Signup (`/signup`)

Fields: full name, email, password and confirm password. Public signup creates a Client account. Do not accept a Practitioner role from the browser or copy a role from `user_metadata` into `app_metadata`; provision Practitioner accounts through a trusted administrator or verified invitation flow. Both roles use the same sign-in page.

```ts
const { error } = await supabase.auth.signUp({
  email,
  password,
  options: { data: { full_name: fullName } },
});
```

- Validate before submitting: non-empty name, a valid email, a password of at least 8 characters, and matching confirmation.
- Show a password strength hint.
- If email confirmation is enabled in Supabase, show a "check your email" screen. For the demo you can turn confirmation off in Supabase Auth settings, so signup logs in straight away.
- For provisioned Practitioners, add a second step or a profile form on first login: healing methodology, years of experience and bio. These save via a profile endpoint on the API (add `PUT /api/practitioner/profile` to the .NET side if you want this).
- Show readable errors ("This email is already registered").

### 6.3 Login (`/login`)

```ts
const { error } = await supabase.auth.signInWithPassword({ email, password });
```

On success, navigate to `/app`, which redirects by role: Client goes to `/app/journal`, Practitioner goes to `/app/overview`. Include a "Forgot password" link using `supabase.auth.resetPasswordForEmail`.

## 7. Application shell (`/app/*`)

`AppShell` wraps all signed-in pages:

- **Sidebar** (collapses to a bottom bar or drawer on mobile) with links depending on role.
- **Top bar:** page title, user name and role badge, and a Log out button.
- **Content area** with consistent padding.

Every data page needs three visible states: **loading** (skeleton or spinner), **error** (message plus Retry) and **empty** (friendly text with a call to action, such as "No entries yet. Write your first one").

## 8. Client area

### 8.1 Journal (`/app/journal`)

- A large textarea with a character counter (limit matches the API).
- A "Analyze and save" button, disabled while empty or submitting.
- On success, show a **result card**:
  - the sentiment label (Negative, Neutral, Positive) and a visual **score gauge** from -1 to +1;
  - the recommended therapy name and description;
  - when `showCrisisNotice` is true, a clearly visible, gentle message encouraging the person to reach out to a professional or a helpline.
- Below it, the last 3 entries in a compact list.

```ts
const mutation = useMutation({
  mutationFn: (content: string) =>
    api<JournalResult>('/api/journal', { method: 'POST', body: JSON.stringify({ content }) }),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['journal'] }),
});
```

### 8.2 History (`/app/history`)

- A list or table of entries: date, a short preview, the score as a colored badge, and the recommended therapy.
- Click a row to expand the full text and recommendation.
- Paging or "Load more".
- A line chart of scores over time above the list.

### 8.3 Insights (`/app/insights`)

This is the client's chart page. A range selector (7, 30, 90 days) controls all of it.

- **Trend line chart:** average score per day.
- **Mood distribution:** a bar or donut chart of counts for Negative, Neutral and Positive entries.
- **Stat cards:** average score, best day, entries this week, current streak.
- **Most recommended therapies:** a small bar chart.

### 8.4 My Practitioner (`/app/practitioner`)

- If unassigned: a list of practitioners (name, methodology, experience, bio) with a "Choose" button that calls `POST /api/assignments`.
- If assigned: show the practitioner's card and the assignment status.

### 8.5 Notes (`/app/notes`)

A read-only list of notes and feedback from the practitioner, newest first.

## 9. Practitioner area

### 9.1 Overview (`/app/overview`)

- **Stat cards:** number of active clients, entries this week, clients trending down.
- **Needs attention:** clients whose recent average dropped sharply or sits below the crisis threshold, with a link to each.
- **Weekly summary chart:** average score across all clients per week.

### 9.2 Clients (`/app/clients`)

A table with: client name, latest score badge, last entry date, a small **sparkline** (a tiny line chart of the last 10 scores), and a View button. Add search and a sort by "latest score".

### 9.3 Client detail (`/app/clients/:id`)

- Header with the client name and assignment status.
- **Trend chart** with a range selector.
- **Entries list** with score badges and recommendations.
- **Notes panel:** a form to add a note or feedback, and the list of notes already left.
- If the API returns 403 or 404, show "You don't have access to this client".

## 10. Charts (Recharts)

Keep all charts in `components/charts/` as reusable components that take plain data as props.

**Trend chart** (used in Insights, History and Client detail):

```tsx
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid } from 'recharts';

export function TrendChart({ data }: { data: { date: string; averageScore: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis domain={[-1, 1]} />
        <ReferenceLine y={0} strokeDasharray="4 4" />
        <Tooltip />
        <Line type="monotone" dataKey="averageScore" strokeWidth={2} dot />
      </LineChart>
    </ResponsiveContainer>
  );
}
```

Chart guidelines:

- Fix the Y axis at -1 to +1 and draw a zero line, so ups and downs read correctly.
- Always label axes and show tooltips with the exact date and score.
- Do not rely on color alone. Pair colors with labels or icons (for example, "Negative" text next to a red badge) for accessibility.
- Handle days with no entries (gaps are fine) and show an empty state when there is no data at all.
- Keep chart colors consistent across the app: one color per sentiment label.

**Other chart components:** `ScoreGauge` (a semi-circle or a horizontal bar from -1 to +1), `ScoreDistribution` (bar chart of Negative, Neutral and Positive counts), `Sparkline` (a tiny line with no axes).

## 11. Data fetching pattern (TanStack Query)

Wrap the app in a `QueryClientProvider`. Create one hook per resource:

```ts
export const useTrends = (days: number) =>
  useQuery({ queryKey: ['trends', days], queryFn: () => api<TrendPoint[]>(`/api/journal/trends?days=${days}`) });
```

Benefits: caching, automatic loading and error states, and easy refetching after the journal POST by invalidating query keys.

## 12. Security on the frontend

- Never store tokens yourself. `supabase-js` manages the session.
- Never put a `service_role` key in the frontend.
- Render journal and note text as plain text (React escapes it by default). Never use `dangerouslySetInnerHTML` with user content.
- Do not log journal text to the console.
- Remember that route guards are cosmetic. The API is the real gate.

## 13. UI and UX details

- **Responsive:** design for phone width first, then widen. Sidebar becomes a drawer on small screens.
- **Accessibility:** labels on every input, visible focus states, sufficient contrast, keyboard-friendly forms, and meaningful alt text.
- **Feedback:** toasts for success and error, disabled buttons while submitting.
- **Tone:** gentle, non-clinical wording. Avoid labeling someone's mood in alarming terms.
- **Dark mode:** optional, easy with Tailwind's `dark:` classes if you have time.

## 14. Deployment

- Deploy to Vercel or Netlify, and set the three `VITE_` variables in the dashboard.
- Add a rewrite rule so all paths serve `index.html` (needed for React Router): `vercel.json` with a rewrite to `/index.html`, or `public/_redirects` with `/* /index.html 200` on Netlify.
- In Supabase Auth settings, add your deployed URL to the allowed redirect URLs and Site URL.
- In the .NET API, add the deployed URL to the CORS allowed origins.

## 15. Build order

1. Vite project, Tailwind, router, Supabase client, environment variables.
2. Landing page (static), then Signup and Login.
3. `AuthProvider`, `ProtectedRoute`, `AppShell` and role-based redirect. Test: sign up, log in, see your role.
4. `api.ts` wrapper and a call to `GET /api/me`.
5. Client Journal page (the core feature), then History.
6. Chart components and the Insights page.
7. My Practitioner (choose a practitioner) and Notes.
8. Practitioner Overview, Clients and Client detail.
9. Loading, error and empty states, mobile polish, accessibility pass.
10. Deploy and test the full flow with the seeded demo accounts.

## 16. Demo script (for the live session)

1. Show the landing page and explain the product in 20 seconds.
2. Sign up as a new client and write an entry. Show the score, recommendation and the crisis notice with a very negative entry.
3. Open Insights and show the trend chart (use the seeded history).
4. Choose a practitioner.
5. Log out and log in as the practitioner. Show Overview, the client list and the client detail chart.
6. Leave a note, then log back in as the client and show the note.
7. Show that a practitioner cannot open an unassigned client (the access-denied state).

Keep two seeded demo accounts per role and a backup of the app running locally.
