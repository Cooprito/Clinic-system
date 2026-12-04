# Dental Case Monitor

A private, real-time workspace for a small dental clinic. It keeps patient files,
procedures (cases), lab stages, follow-ups and progress notes in one calm place,
with access scoped by team role and clinical specialty.

This is a full rebuild of the original vanilla-JavaScript app as a modern React
single-page application. The Firebase backend, Firestore data model and security
rules are preserved, so existing clinic data continues to work.

---

## Highlights

- **Real-time data** — patients, cases, team members and settings stream from
  Firestore with `onSnapshot`, so every signed-in device stays in sync.
- **Role-aware access** — admins manage the clinic; members only see the case
  types assigned to them, plus cases they created or are assigned to.
- **Case workflow** — statuses, priority, tooth/area, next visit, chief
  complaint, diagnosis, treatment plan and a timestamped progress-note timeline.
- **Patient files** — file number/initials, age, sex and medical alerts, with
  every related procedure grouped on one page.
- **Dashboard** — active workload, urgent cases, overdue follow-ups, upcoming
  visits, workload by case type and recent team activity.
- **Search and filters** — instant search across patients and cases, quick
  filters (all / urgent / overdue / mine) and status filtering.
- **Polished UI** — responsive layout, light/dark theme, accessible modals,
  toast notifications, confirm dialogs and skeleton loading states.
- **No open sign-up** — accounts are created by the clinic admin only.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Build tool | [Vite](https://vite.dev/) 8 |
| UI | [React](https://react.dev/) 19 |
| Routing | [React Router](https://reactrouter.com/) 7 |
| Backend | [Firebase](https://firebase.google.com/) 13 (Auth + Firestore) |
| Icons | [lucide-react](https://lucide.dev/) |
| Styling | Hand-written CSS with custom properties (no UI framework) |

The UI is intentionally dependency-light: React, React Router, Firebase and an
icon set. Everything else — buttons, cards, modals, toasts, forms, theming — is
built in `src/components` and `src/styles/globals.css`.

---

## Getting started

### Requirements

- Node.js 20+ (developed on Node 26)
- npm 10+
- A Firebase project with Authentication (Email/Password) and Firestore enabled

### Install and run

```bash
npm install
npm run dev
```

Vite prints a local URL (usually `http://localhost:5173`). Open it and sign in
with a clinic account.

### Build for production

```bash
npm run build     # outputs to dist/
npm run preview   # serve the production build locally
```

### Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Type-check-free production build into `dist/` |
| `npm run preview` | Preview the built app locally |

---

## Firebase configuration

The Firebase **web** config is not a secret — it identifies the project and is
safe to ship in client code. Access is enforced by Authentication and Firestore
security rules, not by hiding the config.

`src/firebase/config.js` contains the current project's values as a fallback and
allows every value to be overridden with Vite environment variables:

```bash
# .env.local (never committed)
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Copy `.env.example` to `.env.local` if you want to point the app at a different
Firebase project. Environment variables take precedence over the built-in
fallback, which keeps the current deployment working unchanged.

> The Firebase project in use is `dental-clinic-b3c56`. Authentication uses
> synthetic emails of the form `username@casemonitor.app`; users sign in with a
> username, not an email address.

---

## Access model

A signed-in user must have a matching document at `members/{auth.uid}`. Accounts
without one are sent to a "no access" screen.

| Role | Capabilities |
| --- | --- |
| **Admin** | Read and write every patient and case; manage team members and case types. |
| **Member** | Read all patient files, but only cases they created, are assigned to, or whose case type is one of their assigned titles. Can create cases in their own specialties. Can only edit a case (including its next visit, notes and deletion) when they are the assigned operator; otherwise it opens read-only. |

Upcoming visits on the dashboard are private: members only see visits assigned to
them, while admins see every scheduled visit. Firestore rules enforce the same
edit rule (`update`/`delete` allowed only for an admin or the case assignee).

Case-type access is stored as `titles` on the member document. Admin-only routes
(`/team`) are guarded in the router as well as by Firestore rules.

### Firestore collections

```
members/{uid}
  username   string
  name       string
  role       "admin" | "member"
  titles     string[]        // assigned case types

patients/{id}
  pid        string          // file number or initials
  age        string
  sex        "Female" | "Male" | ""
  alerts     string          // allergies / medical alerts
  by         string          // uid
  created    string          // YYYY-MM-DD

cases/{id}
  title      string          // case type, e.g. "Endodontist"
  assignee   string          // member uid
  status     "Planned" | "In treatment" | "Awaiting lab" |
             "Awaiting review" | "Completed" | "On hold"
  priority   "Routine" | "Urgent"
  teeth      string
  nextVisit  string          // YYYY-MM-DD
  complaint  string
  diagnosis  string
  plan       string
  patientId  string          // patients/{id}
  pid        string          // denormalised patient file number
  attachments Array<{
               kind    "xray" | "intraoral" | "extraoral" | "dicom" | "other"
               label   string   // optional caption
               url     string   // http(s) link to the stored file or study
               addedAt ISO string
             }>              // max 12 per procedure
  notes      Array<{ at: ISO string, by: uid, t: string }>
  by         string          // uid
  created    string          // YYYY-MM-DD
  updatedAt  ISO string

settings/titles
  list       string[]        // editable case-type list
```

`firestore.rules` is the source of truth for access. Members read cases through
equality queries (`assignee == uid`, `by == uid`, `title == <assigned title>`)
because Firestore rules cannot filter arbitrary `where` clauses. The client data
layer merges those subscriptions into a single de-duplicated case list.

> **Spark plan friendly.** This version does not upload files, so no Firebase
> Storage rules or billing plan upgrade are required. Images and DICOM studies
> are stored in an external system (PACS, cloud drive, imaging portal) and the
> procedure keeps a link to them.

### Images, photos and DICOM

Every procedure form has an **Images & documents** section for X-rays,
intraoral photos, extraoral photos and DICOM studies. Each attachment stores a
type, an optional caption, and an `http(s)` link to the file where it already
lives.

- Links only: the app never copies the file, so there is no upload size limit
  and no Storage bucket to secure or pay for. Paste a sharing link from Google
  Drive, the imaging system, PACS viewer, or another cloud drive.
- **Google Drive:** paste a normal share link (`drive.google.com/file/d/…`,
  `drive.google.com/drive/folders/…`, or a Docs/Sheets link). Drive links are
  recognised automatically, opened in the Drive viewer, and publicly shared
  images preview as thumbnails. Folders and Docs/Sheets open in Drive.
  Share the file or folder as **“Anyone with the link”**, otherwise other team
  members will see a permission error.
- Google Drive **upload/picker integration is not included**. Doing that needs
  a Google Cloud OAuth client and Drive API scopes in addition to the Firebase
  project. The current link flow needs no OAuth setup.
- DICOM studies work the same way: store the export in your PACS/imaging
  portal (or a Drive folder) and paste the viewer link. Browsers cannot
  reliably open raw `.dcm` files, so a viewer or exported JPEG/PNG is the
  practical option.
- Links are validated to start with `http://` or `https://`, so `javascript:`
  and `data:` URLs are rejected. Duplicate links are ignored, including the
  same Drive file pasted in different formats, and each procedure is capped at
  12 attachments.
- Only `http(s)` links are accepted because the metadata is shown to every team
  member who can read the case. Do not paste links that require a password
  inside the URL; use the normal sign-in for Drive or your imaging system.

If the clinic later moves to Firebase Storage for direct uploads, the same
`attachments` field can hold the download URL without changing the UI or the
Firestore schema.

---

## Project structure

```
.
├── index.html                 # App shell + pre-paint theme bootstrap
├── vite.config.js
├── firebase.json              # Firebase Hosting (dist/, SPA rewrite)
├── .firebaserc                # Default Firebase project
├── vercel.json                # Vercel SPA rewrite
├── firestore.rules            # Security rules
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx               # Providers + router entry
    ├── App.jsx                # Route table and guards
    ├── constants/             # Statuses, titles, navigation, limits
    ├── firebase/              # App initialization and auth helpers
    ├── services/              # Firestore reads/writes (cases, patients, members, settings)
    ├── context/               # Auth, clinic data, toast and confirm providers
    ├── hooks/                 # useAuth, useClinicData, useTheme, useDebounce, …
    ├── utils/                 # Dates, formatting, validation, error messages
    ├── components/
    │   ├── ui/                # Button, Card, Badge, Modal, Field, StatCard, …
    │   ├── layout/            # Sidebar, Topbar, AppLayout, route guards
    │   ├── cases/             # CaseCard, CaseModal, status badges, notes
    │   ├── patients/          # PatientCard, PatientModal
    │   └── team/              # MemberModal, TitlesManager
    ├── pages/                 # Login, Dashboard, Patients, Patient detail, Cases, Team, …
    └── styles/
        └── globals.css        # Design tokens and all component styles
```

### Data flow

```
Firebase Auth ──▶ AuthProvider ──▶ members/{uid} profile
                        │
                        ▼
                ClinicDataProvider
        ┌───────────────┼────────────────┐
        ▼               ▼                ▼
     patients        cases            members / titles
   (onSnapshot)  (onSnapshot,       (onSnapshot)
                  role-aware)
        │
        ▼
   Pages & components (useClinicData)
```

Writes go through `src/services/*`, which normalizes payloads and keeps
denormalised fields (such as `pid` on cases) in sync.

---

## Deployment

### Firebase Hosting

`firebase.json` now serves the Vite build output and rewrites all routes to
`index.html` for client-side routing:

```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  },
  "firestore": { "rules": "firestore.rules" }
}
```

Deploy:

```bash
npm run build
firebase deploy --only hosting
# Rules (only when they change):
firebase deploy --only firestore:rules
```

### Vercel

`vercel.json` rewrites every path to `index.html`, so deep links such as
`/patients/abc123` keep working. Import the repository in Vercel and keep the
defaults:

- Build command: `npm run build`
- Output directory: `dist`

Any `VITE_FIREBASE_*` variables can be added in the Vercel project settings.

---

## Theming and UI conventions

- **Design tokens** live at the top of `src/styles/globals.css` as CSS custom
  properties. `[data-theme="dark"]` overrides them for dark mode.
- The saved theme is applied by a small inline script in `index.html` before
  first paint, so there is no light flash on reload.
- Theme preference is stored in `localStorage` under `dcm-theme`.
- **Modals** lock body scroll, close on Escape and backdrop click, trap initial
  focus and restore focus on close.
- **Toasts** are announced with `role="status"`; errors stay visible longer.
- **Confirmations** are Promise-based (`useConfirm`) and render through the same
  accessible modal.
- Layout sizes are token-driven (`--surface`, `--border`, `--accent`, …), so new
  screens should reuse existing classes in `globals.css` rather than introduce
  one-off styles.

---

## Common tasks

### Create the first admin

There is no sign-up flow. In the Firebase console:

1. **Authentication → Users → Add user** with
   `admin@casemonitor.app` (or any chosen username + `@casemonitor.app`) and a
   password.
2. Copy the new user's UID.
3. **Firestore → members → Add document** with that UID as the document ID:

   ```json
   {
     "username": "admin",
     "name": "Clinic Admin",
     "role": "admin",
     "titles": []
   }
   ```

4. Sign in with the username (`admin`) and password.

Use the **Team** page afterwards to create member accounts. Member accounts are
created in a secondary Firebase app so the admin stays signed in.

### Change a member's password

Members can change their own password from the key icon in the top bar. Admins
cannot read or reset another member's password; use the Firebase console if a
reset is needed.

### Remove a member

Removing a member from the Team page deletes their `members/{uid}` document and
immediately revokes data access. The Firebase Authentication login is **not**
deleted automatically — remove it in the Firebase console as well.

---

## Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| "Your account is not set up yet" | No `members/{uid}` document, or the rules rejected the read. Create the member document as the admin. |
| Wrong username or password | Usernames map to `username@casemonitor.app`. Confirm the Auth user uses that exact email. |
| Cases list is empty for a member | The member has no `titles`, and no cases are assigned to or created by them. Ask an admin to assign case types. |
| `failed-precondition` / missing index | Create the composite index Firebase suggests in the console link from the error. |
| Permission denied after removing a member | Expected — the member document no longer exists, so rules deny access. |
| Deep links 404 in production | The host must rewrite to `index.html`. `firebase.json` and `vercel.json` already do this. |
| Password change says "requires recent login" | Sign out and back in, then retry. |

---

## Repository

- GitHub: <https://github.com/Cooprito/Clinic-system>
- Firebase project: `dental-clinic-b3c56`

This app is intended for internal clinic use. Keep patient identifiers minimal
(file numbers or initials) and never commit `.env.local` or service-account
credentials.
