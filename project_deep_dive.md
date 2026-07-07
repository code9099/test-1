# 🇮🇳 जनConnect (Citizen-Connect) — Complete Engineering Audit & Interview Knowledge Base

> **This document is your single source of truth.** Every claim is grounded in the actual source code. If something cannot be inferred from the code, it is explicitly stated.

---

# TABLE OF CONTENTS

1. [Quick-Fire Project Explanations (30s / 2min / 5min)](#1-quick-fire-project-explanations)
2. [Project Purpose & Business Problem](#2-project-purpose--business-problem)
3. [End-to-End Architecture](#3-end-to-end-architecture)
4. [Tech Stack](#4-tech-stack)
5. [Folder Structure (Annotated)](#5-folder-structure-annotated)
6. [File-by-File & Function-by-Function Breakdown](#6-file-by-file--function-by-function-breakdown)
7. [Complete Data Flows for Major User Actions](#7-complete-data-flows-for-major-user-actions)
8. [Database Schema](#8-database-schema)
9. [Authentication Deep Dive](#9-authentication-deep-dive)
10. [APIs, Integrations & Environment Variables](#10-apis-integrations--environment-variables)
11. [Frontend & Backend Responsibilities](#11-frontend--backend-responsibilities)
12. [AI Systems](#12-ai-systems)
13. [Deployment Architecture](#13-deployment-architecture)
14. [Design Decisions & Tradeoffs](#14-design-decisions--tradeoffs)
15. [Security Review](#15-security-review)
16. [Performance Review](#16-performance-review)
17. [Scalability Review](#17-scalability-review)
18. [Code Quality Review](#18-code-quality-review)
19. [Technical Debt & Future Improvements](#19-technical-debt--future-improvements)
20. [Common Bugs & Edge Cases](#20-common-bugs--edge-cases)
21. [Interview Questions with Ideal Answers](#21-interview-questions-with-ideal-answers)
22. [Implementation Cheat Sheet](#22-implementation-cheat-sheet)

---

# 1. Quick-Fire Project Explanations

## 30-Second Pitch

> "जनConnect is a civic grievance redressal platform for Delhi. Citizens report neighbourhood problems — potholes, garbage, broken streetlights — geolocated with Google Maps, and the community upvotes them to prioritize what gets fixed first. The full stack is React + TypeScript on the frontend with Supabase as the entire backend — Postgres, Auth, Realtime WebSockets, Storage, and Edge Functions. I designed it with a 'zero-login demo mode' so anyone — including recruiters — can test every feature instantly without signing up."

## 2-Minute Pitch

> "I built जनConnect to solve a real problem in Indian civic governance: there's no centralized, transparent, or democratic way for citizens to report infrastructure issues and hold local government departments accountable.
>
> **Architecture**: It's a React SPA built with Vite and TypeScript. The backend is entirely Supabase — PostgreSQL for data, Supabase Auth for email + OAuth login, Supabase Realtime for live updates, Storage for photo attachments, and Edge Functions for sending transactional emails. I use TanStack Query for server state management with automatic cache invalidation.
>
> **Key features**: Multi-step grievance submission with Google Maps geolocation, a community feed with upvoting (like Reddit for civic issues), real-time notifications via WebSocket when issues are created or resolved, a personal tracking dashboard with unique tracking IDs, department performance ratings, and a Delhi heatmap showing complaint clusters.
>
> **Design decisions**: I implemented a dual-mode auth system — in production it uses Supabase Auth with Google/GitHub/Facebook OAuth, but for demos it runs in 'guest mode' with a hardcoded profile so the app is fully functional without any setup. I also built a 3-tier map fallback — Google Maps → OpenStreetMap → SVG Delhi heatmap — so the app works even without API keys.
>
> **Scale considerations**: Supabase Realtime handles the pub/sub, the vote tallying has built-in race condition protection via check-then-act patterns, and the whole frontend is statically deployable to Vercel's CDN."

## 5-Minute Pitch

*Include everything from the 2-minute pitch, then add:*

> "Let me walk you through the data flow for the core use case — filing a complaint.
>
> The user navigates to `/report`, which renders `IssueReportForm.tsx` — a 768-line, 4-step wizard: Step 1 selects constituency and department, Step 2 picks the problem type (with 'custom' option), Step 3 captures the description, photos, geolocation (via `SimpleLocationManager` + Google Maps Autocomplete), and an anonymous toggle, Step 4 is a review-and-submit screen.
>
> On submit, `submitReport()` in `reports.ts` does 5 things sequentially: (1) authenticates the user via `getCurrentUser()` with a mock-user fallback, (2) looks up the user's row in `public.users` by `auth_id`, falling back to the first user if not found, (3) matches the department name via a case-insensitive `ilike` query, (4) INSERTs into the `issues` table with a generated `TR-{timestamp}-{random4}` tracking ID, and (5) uploads any photos to the `attachments` Supabase Storage bucket and creates `attachments` records. Then it fires two email notifications — a confirmation RPC and an Edge Function call.
>
> That INSERT triggers a Supabase Realtime Postgres Change event. The `use-realtime-issues` hook, subscribed via `supabase.channel('new-issues').on('postgres_changes', {event: 'INSERT', table: 'issues'})`, receives the payload and shows a toast notification to every connected client. The `IssueFeed` component automatically refetches the issues list.
>
> For voting, `IssueCard.tsx` uses a check-then-act pattern: query existing votes → if same vote exists, DELETE (toggle off); if different, UPDATE; if none, INSERT. Then it recounts all votes client-side and UPDATEs the denormalized `upvotes`/`downvotes` columns on the `issues` table. The `use-realtime-votes` hook subscribes to vote changes per-issue with a Postgres filter (`filter: issue_id=eq.${issueId}`) and refetches counts on any change.
>
> On the security front: the Supabase anon key is exposed (by design — it's the public key), and real security relies on Row-Level Security (RLS) policies configured in the Supabase dashboard, which are not visible in this repo. The main risk is that the current guest mode bypasses auth entirely — `AuthGuard` is a pass-through. In production, you'd restore the real `AuthContext` to use Supabase session management.
>
> The biggest technical debt items are: (1) duplicate Supabase-to-Issue conversion logic copy-pasted across 3 components (`IssueFeed`, `IssueTracker`, realtime refresh), (2) the `Trending.tsx` page uses hardcoded mock data instead of the real Supabase integration, (3) profile statistics bar charts are hardcoded percentages, and (4) the `data/departments.ts` file is deprecated but still imported by the report form."

---

# 2. Project Purpose & Business Problem

**Problem**: Delhi citizens have no centralized, transparent, or democratic platform to report civic infrastructure problems (potholes, garbage, water contamination, illegal construction, broken streetlights) to the correct government department, track resolution, and hold authorities accountable.

**Solution**: जनConnect — a "Reddit-for-civic-issues" platform where citizens:
- File geolocated, categorized grievances with photo evidence
- The community upvotes issues to democratically prioritize what gets fixed
- Track resolution status with unique tracking IDs
- Rate government department performance after resolution

**Target Users**:

| User Type | Details |
|---|---|
| Delhi Citizens | Primary users — file, vote, comment, track, rate |
| Government Officials | Future users — `users.is_government_official` flag exists; can post official responses |
| Recruiters / Evaluators | The "zero-login" guest mode is deliberately designed for portfolio demos |

---

# 3. End-to-End Architecture

```mermaid
graph TD
    subgraph "Browser (Client)"
        A["main.tsx<br>React root"] --> B[ThemeProvider]
        B --> C["App.tsx<br>QueryClient + AuthProvider + Router"]
        C --> D[MainLayout]
        D --> E["Pages<br>/ /trending /report /tracking /profile /login"]
        E --> F["Components<br>feed/ report/ tracking/ ratings/ maps/ auth/"]
        F --> G["Integration Layer<br>integrations/supabase/*.ts"]
        G --> H["Hooks<br>use-realtime-issues/votes/comments"]
    end

    subgraph "Supabase Cloud"
        I[(PostgreSQL<br>15+ tables)]
        J[Auth Service<br>Email + OAuth]
        K[Realtime<br>WebSocket channels]
        L[Storage<br>attachments bucket]
        M[Edge Functions<br>send-email]
        N[RPCs<br>send_complaint_confirmation<br>send_email_notification]
    end

    subgraph "External"
        O[Google Maps Platform<br>Maps JS + Places + Geocoding]
        P[Unsplash<br>Static images]
    end

    G -->|supabase-js SDK| I
    G -->|supabase.auth| J
    H -->|WebSocket| K
    G -->|supabase.storage| L
    G -->|supabase.functions.invoke| M
    G -->|supabase.rpc| N
    F -->|@react-google-maps/api| O
    E -->|<img> tags| P
```

**Provider Nesting Order** (from [main.tsx](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/main.tsx) and [App.tsx](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/App.tsx)):
```
ThemeProvider → QueryClientProvider → AuthProvider → BrowserRouter → MainLayout → Outlet (pages)
```

---

# 4. Tech Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Runtime | Node.js | 18+ | JS runtime |
| Build | Vite + SWC | 5.4 | Dev server + bundler (port 8080) |
| UI | React | 18.3 | Component library |
| Language | TypeScript | 5.5 | Type safety |
| Styling | Tailwind CSS | 3.4 | Utility-first CSS |
| Components | shadcn/ui + Radix UI | — | 24+ accessible primitives |
| Icons | Lucide React | 0.462 | Icon library |
| State | TanStack Query | 5.56 | Server state + caching |
| Forms | React Hook Form + Zod | 7.53 / 3.23 | Form mgmt + validation |
| Routing | React Router DOM | 6.26 | Client-side routing |
| Charts | Recharts | 2.12 | Data visualization |
| Maps | @react-google-maps/api | 2.20 | Google Maps integration |
| Backend | Supabase | 2.56 | Postgres + Auth + Realtime + Storage + Edge Functions |
| Theming | next-themes | 0.3 | Dark/light mode |
| Dates | date-fns | 2.30 | Date formatting |
| CSS Utils | clsx + tailwind-merge + CVA | — | Conditional class merging |

---

# 5. Folder Structure (Annotated)

```
Citizen-Connect/
├── .env / .env.example         # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_SITE_URL
├── DEPLOYMENT.md               # Vercel deployment guide
├── vite.config.ts              # Port 8080, @ → ./src alias
├── tailwind.config.ts          # Theme customization
├── components.json             # shadcn/ui config
│
└── src/
    ├── main.tsx                 # ThemeProvider wraps App
    ├── App.tsx                  # QueryClient + AuthProvider + 9 routes
    │
    ├── pages/
    │   ├── Index.tsx            # (494 lines) Hero banner + quick links + IssueFeed
    │   ├── Trending.tsx         # (458 lines) HARDCODED trending issues — NOT using Supabase
    │   ├── Report.tsx           # Wraps IssueReportForm
    │   ├── Tracking.tsx         # (186 lines) Stats cards + IssueTracker
    │   ├── Profile.tsx          # (389 lines) Tabs: Account / Notifications / Stats
    │   ├── Login.tsx            # (209 lines) Glassmorphic split layout + AuthForm
    │   └── Register.tsx         # Redirects to Login
    │
    ├── components/
    │   ├── auth/
    │   │   ├── AuthForm.tsx     # (31KB) Full login/register with OAuth buttons
    │   │   ├── AuthGuard.tsx    # PASS-THROUGH — returns children directly
    │   │   └── LoginCTA.tsx     # "Sign in to continue" card
    │   ├── feed/
    │   │   ├── IssueFeed.tsx    # (722 lines) Search + filters + tabs + issue list + detail dialog
    │   │   ├── IssueCard.tsx    # (461 lines) Card with realtime votes/comments
    │   │   └── CommentsSection  # (278 lines) Load/post comments from Supabase
    │   ├── report/
    │   │   ├── IssueReportForm  # (768 lines) 4-step wizard with Google Maps
    │   │   └── ImageDisplay.tsx # Photo attachment display
    │   ├── tracking/
    │   │   └── IssueTracker.tsx # (646 lines) Personal issues list + feedback dialog
    │   ├── ratings/
    │   │   ├── FeedbackForm.tsx # 3-dimension rating (responseTime/workQuality/satisfaction)
    │   │   └── RatingStars.tsx  # Interactive star rating component
    │   ├── maps/
    │   │   ├── DelhiHeatmap.tsx # SVG-based Delhi complaint heatmap (no API key needed)
    │   │   ├── GoogleMapComponent.tsx  # Google Maps wrapper
    │   │   ├── OpenStreetMapComponent.tsx  # OSM fallback (Leaflet)
    │   │   ├── FallbackMapComponent.tsx   # Static SVG fallback
    │   │   └── MapWrapper.tsx   # Auto-selects best available map provider
    │   ├── layout/
    │   │   ├── MainLayout.tsx   # (278 lines) Sidebar + header + mobile nav + outlet
    │   │   ├── NavMenu.tsx      # Nav link items
    │   │   └── MobileNavigation.tsx  # Bottom tab bar
    │   ├── location/            # Location autocomplete + GPS components
    │   ├── notifications/       # NotificationPreferences.tsx
    │   ├── email/               # EmailSummaryModal
    │   └── ui/                  # shadcn/ui primitives
    │
    ├── contexts/
    │   ├── AuthContext.tsx       # MOCK: hardcoded Guest Citizen, bypasses Supabase Auth
    │   └── ThemeContext.tsx      # Light/dark toggle with localStorage
    │
    ├── hooks/
    │   ├── use-realtime-issues.ts   # Supabase Realtime: INSERT + UPDATE on issues
    │   ├── use-realtime-votes.ts    # Supabase Realtime: per-issue vote changes
    │   ├── use-realtime-comments.ts # Supabase Realtime: per-issue comment changes
    │   ├── useCurrentLocation.ts    # Browser Geolocation API
    │   ├── useGeocoding.ts          # Google Geocoding + reverse
    │   ├── useGoogleMaps.ts         # Google Maps loader
    │   └── use-mobile.tsx           # Viewport detection
    │
    ├── integrations/supabase/
    │   ├── client.ts            # createClient(url, key) — single Supabase instance
    │   ├── types.ts             # Auto-generated DB schema (6 core tables)
    │   ├── auth.ts              # signIn/signUp/signOut/OAuth/resetPassword/updateProfile
    │   ├── issues.ts            # getAllIssues/getTrending/getByStatus/vote/comment/getComments
    │   ├── reports.ts           # submitReport (full pipeline: auth→user→dept→issue→attachments→email)
    │   ├── departments.ts       # getAllDepartments/getIssueTypes/getConstituencies/getRepresentative
    │   ├── notifications.ts     # sendComplaintConfirmation/sendStatusUpdate via RPCs
    │   ├── email.ts             # generateComplaintEmail (HTML) + sendEmail (Edge Function)
    │   └── user-stats.ts        # getUserStats/getUserIssues — aggregated metrics
    │
    ├── config/
    │   ├── environment.ts       # getSupabaseUrl()/getSupabaseAnonKey() with validation
    │   └── googleMaps.ts        # GOOGLE_MAPS_API_KEY + DEFAULT_MAP_CENTER (Delhi)
    │
    ├── data/
    │   └── departments.ts       # [DEPRECATED] Hardcoded 11 departments + 5 constituencies + reps
    │
    ├── lib/
    │   ├── mock-data.ts         # 7 realistic mock Issue objects for demo feed
    │   ├── utils.ts             # cn() — clsx + tailwind-merge
    │   └── locationUtils.ts     # Address parsing, geocoding utilities
    │
    ├── types/
    │   └── location.ts          # LocationData, LocationState, Coordinates, bounds (India)
    │
    └── utils/
        └── validateDeployment.ts # Startup validation: env vars, URL format, production checks
```

---

# 6. File-by-File & Function-by-Function Breakdown

## Core Integration Layer

### [client.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/integrations/supabase/client.ts)
- `supabase` — Singleton Supabase client created via `createClient(SUPABASE_URL, SUPABASE_KEY)` with `localStorage` persistence and auto-refresh.

### [auth.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/integrations/supabase/auth.ts)
| Function | What It Does |
|---|---|
| `signUpWithEmail(email, password, userData)` | `supabase.auth.signUp()` with `user_metadata` (full_name, phone, constituency) |
| `signInWithEmail(email, password)` | `supabase.auth.signInWithPassword()` |
| `signInWithOAuth(provider)` | `supabase.auth.signInWithOAuth({provider, redirectTo})` for Google/GitHub/Facebook |
| `signOut()` | `supabase.auth.signOut()` |
| `getCurrentUser()` | `supabase.auth.getUser()` — returns user or null |
| `getCurrentSession()` | `supabase.auth.getSession()` |
| `resetPassword(email)` | `supabase.auth.resetPasswordForEmail(email, {redirectTo})` |
| `updateUserProfile(updates)` | `supabase.auth.updateUser({data: updates})` |
| `onAuthStateChange(callback)` | `supabase.auth.onAuthStateChange(callback)` — returns unsubscribe |

### [issues.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/integrations/supabase/issues.ts)
| Function | What It Does |
|---|---|
| `getAllIssues()` | `SELECT * FROM issues` with nested JOINs to `users`, `departments`, `ratings`, `issue_updates`, ordered by `created_at DESC` |
| `getTrendingIssues(days=7)` | Same as above but filtered to last N days and sorted by `(upvotes - downvotes) DESC` |
| `getIssuesByStatus(status)` | Filtered by status enum |
| `voteOnIssue(issueId, voteType)` | **Check-then-act**: query existing vote → DELETE (toggle) / UPDATE (change) / INSERT (new) → recount all votes → UPDATE issues.upvotes/downvotes |
| `addComment(issueId, content)` | INSERT into `comments` + UPDATE `issues.comment_count` + 1 |
| `getIssueComments(issueId)` | SELECT from `comments` with nested JOIN to `users` |

### [reports.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/integrations/supabase/reports.ts)
| Function | What It Does |
|---|---|
| `submitReport(data, images)` | **Full pipeline**: (1) `getCurrentUser()` with fallback, (2) lookup user in `public.users` by auth_id, (3) match department by name via `ilike`, (4) INSERT issue with generated `TR-{timestamp}-{random4}` tracking_id, (5) upload images to Storage + create attachment records, (6) fire email RPCs |
| `getReportByTrackingId(trackingId)` | SELECT from issues WHERE tracking_id = ? |
| `getHeatmapData()` | SELECT latitude, longitude, status FROM issues WHERE lat/lng NOT NULL — for map visualization |

### [user-stats.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/integrations/supabase/user-stats.ts)
| Function | What It Does |
|---|---|
| `getUserStats()` | Auth → user lookup (with fallback) → 4 parallel queries: total issues, by-status counts, votes count, comments count, ratings count |
| `getUserIssues()` | Auth → user lookup → SELECT from issues with full nested JOINs for that user |

### [departments.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/integrations/supabase/departments.ts)
| Function | What It Does |
|---|---|
| `getAllDepartments()` | SELECT * FROM departments WHERE is_active = true |
| `getIssueTypesByDepartment(deptId)` | SELECT from issue_types WHERE department_id |
| `getConstituencies()` | SELECT * FROM constituencies WHERE is_active = true |
| `getRepresentativeByConstituency(name)` | SELECT from representatives WHERE constituency name matches, with initiatives |

### [AuthContext.tsx](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/contexts/AuthContext.tsx)
- **Currently hardcoded to Guest Mode** — `user` state initialized to `{id: '00000000-...', name: 'Guest Citizen', email: 'guest.citizen@citizenconnect.org', constituency: 'Rohini'}`
- `signIn()` / `signUp()` / `signOut()` / `signInWithOAuth()` — all immediately set/clear mock state, no Supabase calls
- `updateProfile()` — merges data into local state
- `loading` starts as `false` — no auth check delay

## Realtime Hooks

### [use-realtime-issues.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/hooks/use-realtime-issues.ts)
- Subscribes to **two channels**: `new-issues` (INSERT on `issues`) and `issue-status-updates` (UPDATE on `issues` where `old.status !== new.status`)
- Shows toast notifications: "New Issue Reported" / "Issue Status Updated" with human-readable messages
- Returns `{newIssue?, updatedIssue?, timestamp}` — consumed by `IssueFeed` to trigger refetch

### [use-realtime-votes.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/hooks/use-realtime-votes.ts)
- Per-issue subscription: `supabase.channel('votes-${issueId}')` with filter `issue_id=eq.${issueId}`
- On ANY change to votes table, refetches vote counts client-side
- Returns `{upvotes, downvotes}` or null

### [use-realtime-comments.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/hooks/use-realtime-comments.ts)
- Per-issue subscription with filter
- On ANY change, refetches comment count
- Returns `number`

---

# 7. Complete Data Flows for Major User Actions

## Flow 1: Filing a Complaint

```mermaid
sequenceDiagram
    participant U as Citizen
    participant RF as IssueReportForm
    participant SR as reports.ts
    participant SB as Supabase DB
    participant ST as Supabase Storage
    participant EF as Edge Function
    participant RT as Supabase Realtime
    participant OF as Other Feed Clients

    U->>RF: Step 1: Select constituency + department
    U->>RF: Step 2: Select problem type
    U->>RF: Step 3: Describe + geolocate + upload photos
    U->>RF: Step 4: Review + Submit
    RF->>SR: submitReport(data, images)
    SR->>SB: getCurrentUser() [may return mock user]
    SB-->>SR: auth user or null
    SR->>SB: SELECT FROM users WHERE auth_id = ?
    SB-->>SR: user.id [or fallback: first user in table]
    SR->>SB: SELECT FROM departments WHERE name ILIKE ?
    SB-->>SR: department_id
    SR->>SB: INSERT INTO issues (tracking_id = TR-{ts}-{rand})
    SB-->>SR: issue record
    SR->>ST: Upload photos to 'attachments' bucket
    ST-->>SR: file_paths
    SR->>SB: INSERT INTO attachments (for each photo)
    SR->>SB: RPC: send_complaint_confirmation
    SR->>EF: invoke('send-email', {html, recipient})
    SR-->>RF: {success: true, trackingId: 'TR-...'}
    RF->>U: Success screen with tracking ID

    Note over RT: Postgres Change event fires on INSERT

    RT->>OF: Broadcast to 'new-issues' channel
    OF->>OF: Toast: "New Issue Reported: {title}"
    OF->>SB: Refetch all issues
```

## Flow 2: Voting on an Issue

```mermaid
sequenceDiagram
    participant U as Citizen
    participant IC as IssueCard
    participant VI as issues.ts voteOnIssue()
    participant SB as Supabase DB
    participant RT as Realtime

    U->>IC: Click upvote/downvote
    IC->>IC: Set isVoting = true (optimistic UI)
    IC->>VI: voteOnIssue(issueId, 'up'|'down')
    VI->>SB: getCurrentUser() + user lookup
    VI->>SB: SELECT FROM votes WHERE user_id + issue_id
    alt Same vote exists
        VI->>SB: DELETE FROM votes (toggle off)
    else Different vote exists
        VI->>SB: UPDATE votes SET vote_type
    else No vote
        VI->>SB: INSERT INTO votes
    end
    VI->>SB: SELECT count(*) FROM votes WHERE issue_id GROUP BY vote_type
    VI->>SB: UPDATE issues SET upvotes = ?, downvotes = ?
    VI-->>IC: {success, upvotes, downvotes}
    IC->>IC: Update local vote state

    Note over RT: Postgres Change fires for votes table
    RT->>IC: use-realtime-votes refetches counts
```

## Flow 3: Posting a Comment

```mermaid
sequenceDiagram
    participant U as Citizen
    participant CS as CommentsSection
    participant IS as issues.ts
    participant SB as Supabase DB

    U->>CS: Type comment + click Post
    CS->>IS: addComment(issueId, content)
    IS->>SB: getCurrentUser() + user lookup (with fallback)
    IS->>SB: INSERT INTO comments (issue_id, user_id, content)
    IS->>SB: UPDATE issues SET comment_count = comment_count + 1
    IS-->>CS: {success: true}
    CS->>IS: getIssueComments(issueId) [reload]
    IS->>SB: SELECT FROM comments JOIN users WHERE issue_id
    SB-->>CS: comments array
    CS->>CS: Re-render comments list
    CS->>CS: Notify parent of new count via onCommentCountChange()
```

## Flow 4: Loading the Community Feed

```mermaid
sequenceDiagram
    participant P as Index Page
    participant IF as IssueFeed
    participant IS as issues.ts
    participant SB as Supabase DB
    participant RT as Realtime

    P->>IF: Mount with initialTab from URL params
    IF->>IS: getAllIssues()
    IS->>SB: SELECT issues + JOIN users, departments, ratings, issue_updates
    SB-->>IS: Raw Supabase rows
    IS-->>IF: Converted Issue[] array
    IF->>IF: Apply tab-based sorting (trending=net votes, recent=date, nearby=constituency filter, resolved=status filter)
    IF->>IF: Apply search query filter (title, description, location)
    IF->>IF: Apply dropdown filters (department, status)
    IF->>IF: Render IssueCard[] list

    Note over RT: Continuous subscription
    RT->>IF: issueUpdates from use-realtime-issues
    IF->>IS: Refetch getAllIssues()
    IS->>SB: Re-query
    SB-->>IF: Updated data
```

---

# 8. Database Schema

### 6 Core Tables (from [types.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/integrations/supabase/types.ts))

```mermaid
erDiagram
    users {
        uuid id PK
        text auth_id "links to supabase auth.users"
        text email
        text full_name
        text phone
        text constituency
        text avatar_url
        text google_id
        text provider
        boolean is_government_official
        boolean is_verified
        uuid department_id FK
    }

    departments {
        uuid id PK
        text code
        text name
        text description
        text contact_email
        text contact_phone
        boolean is_active
    }

    issues {
        uuid id PK
        text title
        text description
        text location
        float8 latitude
        float8 longitude
        text issue_type
        text status "pending|in_progress|resolved|rejected"
        text priority "low|medium|high|urgent"
        text tracking_id "TR-timestamp-random"
        int4 upvotes
        int4 downvotes
        int4 comment_count
        boolean is_anonymous
        text image_url
        timestamptz resolved_at
        uuid user_id FK
        uuid department_id FK
    }

    comments {
        uuid id PK
        text content
        boolean is_official
        uuid issue_id FK
        uuid user_id FK
        uuid parent_id FK "self-ref for threads"
    }

    votes {
        uuid id PK
        text vote_type "up|down"
        uuid issue_id FK
        uuid user_id FK
    }

    attachments {
        uuid id PK
        text file_name
        text file_path
        int4 file_size
        text mime_type
        uuid issue_id FK
        uuid user_id FK
    }

    users ||--o{ issues : "reports"
    users ||--o{ comments : "writes"
    users ||--o{ votes : "casts"
    departments ||--o{ issues : "assigned to"
    issues ||--o{ comments : "has"
    issues ||--o{ votes : "receives"
    issues ||--o{ attachments : "has"
    comments ||--o{ comments : "replies to"
```

### Additional Tables (referenced in integration code)

| Table | Purpose |
|---|---|
| `issue_types` | Per-department categorized issue types |
| `constituencies` | Active Delhi constituencies |
| `representatives` | MLAs/MPs linked to constituencies |
| `representative_initiatives` | Initiatives by each representative |
| `ratings` | 3-dimension ratings (response_time, work_quality, satisfaction) |
| `issue_updates` | Status change audit log (old → new status + message + is_official) |
| `email_templates` | Server-stored HTML templates |
| `email_notifications` | Email send history |
| `notification_preferences` | Per-user email notification toggles |

---

# 9. Authentication Deep Dive

### Dual-Mode Architecture

**Mode 1: Guest / Demo Mode (CURRENTLY ACTIVE)**
- [AuthContext.tsx](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/contexts/AuthContext.tsx) initializes `user` to hardcoded Guest Citizen profile
- [AuthGuard.tsx](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/components/auth/AuthGuard.tsx) → `return <>{children}</>` — no protection
- All mock: `signIn/signUp/signOut` immediately set/clear local state
- Every Supabase function has a **fallback pattern**: if `getCurrentUser()` returns null, or if the user isn't found in `public.users`, it falls back to the first user in the table

**Mode 2: Production Auth (DORMANT, fully built)**
- [auth.ts](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/integrations/supabase/auth.ts) has complete Supabase Auth integration:
  - Email/password signup + signin
  - OAuth: Google, GitHub, Facebook
  - Password reset via `resetPasswordForEmail`
  - Profile update via `auth.updateUser({data: metadata})`
  - Auth state listener via `onAuthStateChange`
- [AuthForm.tsx](file:///c:/Users/d7101/OneDrive/Desktop/citizen/Citizen-Connect/src/components/auth/AuthForm.tsx) (31KB!) — full login/register UI with OAuth buttons, constituency selection, password reset

### Activation Path
To switch to real auth: (1) restore `AuthContext` to use real Supabase functions, (2) re-enable `AuthGuard` redirect to `/login`, (3) set initial `loading = true` and `false` after session check.

---

# 10. APIs, Integrations & Environment Variables

### Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase public anon key |
| `VITE_SITE_URL` | Yes | OAuth redirect base URL |
| `VITE_GOOGLE_MAPS_API_KEY` | No | Google Maps (falls back to OSM/SVG) |

### Supabase APIs Used

| API | SDK Method | Usage |
|---|---|---|
| Database | `supabase.from().select/insert/update/delete` | All CRUD for 10+ tables |
| Auth | `supabase.auth.*` | signup, signin, OAuth, reset, session |
| Realtime | `supabase.channel().on('postgres_changes')` | 3 channels: issues INSERT/UPDATE, votes, comments |
| Storage | `supabase.storage.from('attachments').upload/getPublicUrl` | Photo uploads |
| RPCs | `supabase.rpc('send_complaint_confirmation')` | Server-side email triggers |
| Edge Functions | `supabase.functions.invoke('send-email')` | Email delivery |

### Google Maps APIs

| API | Usage |
|---|---|
| Maps JavaScript API | Map rendering in report form |
| Places API (Autocomplete) | Address search suggestions |
| Geocoding API | Address ↔ coordinates conversion |

---

# 11. Frontend & Backend Responsibilities

| Concern | Owner | How |
|---|---|---|
| Routing | Frontend | React Router DOM — 9 routes |
| Auth state | Frontend | AuthContext (currently mock) |
| Data fetching | Frontend | TanStack Query + Supabase SDK |
| Form validation | Frontend | React Hook Form + Zod |
| Real-time sync | Frontend | 3 custom hooks → Supabase Realtime |
| Theming | Frontend | ThemeContext + localStorage |
| Email HTML | Frontend | `email.ts` generates full HTML client-side |
| Database | Supabase | PostgreSQL with 15+ tables |
| Authorization | Supabase | Row-Level Security (dashboard config) |
| File storage | Supabase | Storage with `attachments` bucket |
| Server logic | Supabase | RPCs + Edge Functions |
| Email delivery | Supabase | Edge Function `send-email` |

---

# 12. AI Systems

> **There are no AI/ML systems in this codebase.** No LLM integration, no NLP, no recommendation engine, no automated classification. The app is purely CRUD + real-time.

---

# 13. Deployment Architecture

```mermaid
graph LR
    A[Developer] -->|git push| B[GitHub<br>code9099/Citizen-Connect]
    B -->|Auto Deploy| C[Vercel<br>vite build]
    C --> D[CDN Edge<br>Static SPA]
    D <-->|HTTPS| E[(Supabase Cloud)]
    D <-->|WSS| F[Supabase Realtime]
    D <-->|HTTPS| G[Google Maps APIs]
```

| Aspect | Detail |
|---|---|
| Build command | `vite build` |
| Dev server | `vite` on port 8080 |
| Startup validation | `validateDeployment.ts` checks env vars and logs warnings |
| Supabase project | `lrrdoxsqykwqqolfbmtw.supabase.co` |

---

# 14. Design Decisions & Tradeoffs

| Decision | Rationale | Tradeoff |
|---|---|---|
| **Zero-login guest mode** | Makes portfolio demo instant for recruiters | Auth is effectively disabled; any user can act as any user |
| **Supabase as entire backend** | Zero server code needed; Postgres + Auth + Realtime + Storage in one service | Vendor lock-in; can't customize server-side logic beyond RPCs/Edge Functions |
| **Denormalized vote counts** | `issues.upvotes`/`issues.downvotes` stored directly for fast reads | Must be kept in sync; vulnerable to count drift if updates fail mid-operation |
| **Client-side email HTML generation** | Email templates generated in `email.ts` on the frontend | HTML visible in browser; no server-side templating |
| **3-tier map fallback** | Google Maps → OpenStreetMap → SVG Delhi map | Complex code; three different map implementations to maintain |
| **Deprecated but still imported `data/departments.ts`** | Original hardcoded data, now superseded by Supabase tables | Two sources of truth; report form still uses the deprecated file |
| **User fallback to first user in table** | Prevents crashes when auth user isn't found in `public.users` | In production, this could silently attribute actions to the wrong user |
| **TanStack Query without mutation hooks** | Data fetching uses TanStack Query, but mutations use raw async functions | No automatic cache invalidation on mutations; requires manual refetching |

---

# 15. Security Review

| Area | Finding | Severity |
|---|---|---|
| **Supabase anon key in `.env`** | Public key — safe by design if RLS is properly configured | Low (expected) |
| **AuthGuard is a pass-through** | Any route is accessible without authentication | Critical (intentional for demo) |
| **User fallback pattern** | If auth fails, actions are attributed to the first user in the table | High |
| **No CSRF protection** | SPA architecture; Supabase handles this via JWT | Low |
| **No rate limiting on client** | Voting, commenting, and report submission have no client-side throttle | Medium |
| **Image uploads** | Files uploaded to Supabase Storage without content-type validation on client | Medium |
| **RLS policies not visible** | Security relies on Supabase dashboard config — not in this repo | Cannot audit |
| **`window.location.href` for navigation** | Used in Trending.tsx instead of React Router `navigate()` — causes full page reload | Low |
| **localStorage for auth** | Supabase SDK stores session in localStorage | Low (industry standard) |

---

# 16. Performance Review

| Area | Finding | Impact |
|---|---|---|
| **Realtime channel per IssueCard** | Each card creates TWO Supabase Realtime channels (votes + comments) | 100 cards = 200 WebSocket subscriptions — will hit Supabase limits |
| **Full refetch on realtime update** | When any issue changes, `IssueFeed` refetches ALL issues instead of updating the one that changed | O(n) network cost on every single change |
| **Image preloading on Index.tsx** | 6 Unsplash images preloaded on every Index page mount | ~4-6MB unnecessary network on first load |
| **No virtualization** | Issue feed renders all issues at once — no windowing | Potential jank with 100+ issues |
| **Duplicate conversion logic** | Supabase→Issue conversion duplicated in IssueFeed, IssueTracker, and realtime handler | Code bloat, not a runtime issue |
| **No query pagination** | `getAllIssues()` fetches ALL issues from Supabase with no LIMIT | O(n) data transfer grows unbounded |

---

# 17. Scalability Review

| Concern | Current State | Recommendation |
|---|---|---|
| **Data volume** | No pagination — all issues fetched at once | Add cursor-based pagination |
| **Realtime connections** | Per-card subscriptions × concurrent users | Move to a single channel with client-side filtering |
| **Vote tallying** | Client-side recount after each vote | Use a Postgres trigger or RPC for atomic vote counting |
| **Search** | Client-side string matching | Use Supabase full-text search (tsvector) |
| **Image storage** | No size limits or compression | Add client-side compression + server-side max size |
| **Departments** | Deprecated hardcoded file still in use | Complete migration to Supabase tables |

---

# 18. Code Quality Review

| Aspect | Assessment |
|---|---|
| **TypeScript usage** | Good — most code is typed, but some `any` casts exist (e.g., `issue_type as any`) |
| **Component sizing** | Several God Components: IssueFeed (722 lines), IssueReportForm (768 lines), IssueTracker (646 lines) |
| **DRY violations** | Supabase→Issue conversion logic copy-pasted across 3 files |
| **Error handling** | Consistent try/catch pattern with toast notifications |
| **Comments** | Adequate — key decisions are documented (e.g., deprecated file header) |
| **Testing** | Minimal — `__tests__` directories exist for config and lib, but no component tests visible |
| **Consistency** | Mixed navigation: some use `navigate()`, some use `window.location.href` |
| **Date handling** | CommentsSection has custom `formatTimeAgo()` instead of using date-fns (which is installed) |

---

# 19. Technical Debt & Future Improvements

| Priority | Item | Details |
|---|---|---|
| 🔴 High | **Extract shared conversion utility** | The Supabase-to-Issue conversion is duplicated in IssueFeed.tsx (2x), IssueTracker.tsx, and the realtime handler. Extract to a shared `convertSupabaseIssue()` function. |
| 🔴 High | **Connect Trending.tsx to Supabase** | Currently uses hardcoded mock data with separate `TrendingIssue` type. Should use `getTrendingIssues()` from issues.ts. |
| 🔴 High | **Remove deprecated departments.ts import** | `IssueReportForm` still imports from `data/departments.ts`. Should use `integrations/supabase/departments.ts`. |
| 🟡 Medium | **Add pagination** | `getAllIssues()` fetches entire table. Add cursor-based pagination with `range()`. |
| 🟡 Medium | **Consolidate realtime subscriptions** | Per-card vote/comment channels don't scale. Use a single issues channel. |
| 🟡 Medium | **Atomic vote counting** | Move vote tallying to a Postgres trigger instead of client-side recount. |
| 🟡 Medium | **Hardcoded profile stats** | Profile page shows hardcoded bar chart percentages (40%, 25%, 20%, 15%). Should query real data. |
| 🟢 Low | **Consistent navigation** | Replace `window.location.href` with React Router `navigate()` everywhere. |
| 🟢 Low | **Consistent date formatting** | Use date-fns throughout instead of custom `formatTimeAgo()`. |
| 🟢 Low | **Component decomposition** | Break God Components (700+ lines) into smaller focused components. |

---

# 20. Common Bugs & Edge Cases

| Bug/Edge Case | Where | What Happens |
|---|---|---|
| **Vote count drift** | `issues.ts` `voteOnIssue()` | If the UPDATE to `issues.upvotes` fails after the vote INSERT succeeds, counts become permanently out of sync |
| **Race condition on concurrent votes** | `voteOnIssue()` | Two users voting simultaneously could both read the same count and write back stale values |
| **Trending.tsx uses `localStorage.getItem("auth")`** | `Trending.tsx:34` | Checks for auth via raw localStorage key instead of AuthContext — bypasses the mock auth system entirely |
| **Anonymous issues still linked to user_id** | `reports.ts` | The `is_anonymous` flag hides the name in the UI, but the database still stores `user_id` — a DB admin can deanonymize |
| **Unsplash image failures** | `Index.tsx`, `Trending.tsx` | If Unsplash is down, banner and issue images break. Fallback is a gradient (good) but not consistent |
| **Comment count desync** | `addComment()` | Increments `issues.comment_count + 1` without checking current value — if a comment fails to insert but the count updates, count drifts |
| **User fallback writes** | All Supabase functions | In guest mode, all issues/votes/comments are attributed to the first user in the table, overwriting their data |
| **Email edge function not in repo** | `email.ts` | The `send-email` Edge Function is invoked but its source code is not in this repository — it lives in Supabase's Edge Functions |
| **Location bounds validation** | `location.ts` | Bounds are set for all of India (lat 6-37, lng 68-97) but the app is Delhi-specific |

---

# 21. Interview Questions with Ideal Answers

## Easy Level

**Q1: What problem does this project solve?**
> It's a civic grievance platform for Delhi. Citizens report infrastructure issues (potholes, garbage, water), the community upvotes them for priority, and departments respond. Think Reddit for civic complaints.

**Q2: What's the tech stack?**
> React 18 + TypeScript + Vite frontend, Supabase as the full backend (Postgres, Auth, Realtime, Storage, Edge Functions), Tailwind CSS + shadcn/ui for styling, TanStack Query for server state.

**Q3: How does the real-time feature work?**
> Supabase Realtime uses Postgres's logical replication. I subscribe to `postgres_changes` events on the `issues`, `votes`, and `comments` tables via WebSocket channels. When a row changes, the hook receives the payload and either refetches data or shows a toast.

**Q4: How do you handle image uploads?**
> Images are uploaded to Supabase Storage's `attachments` bucket using `supabase.storage.from('attachments').upload()`. The returned file path is stored in the `attachments` table alongside the issue_id.

## Medium Level

**Q5: Explain the vote system and its potential issues.**
> It's a check-then-act pattern: query existing votes for (user_id, issue_id), then either DELETE (toggle off), UPDATE (change direction), or INSERT (new vote). After the vote operation, I recount all votes for that issue and UPDATE the denormalized `upvotes`/`downvotes` on the issues table. The main risk is race conditions — two concurrent votes could read the same count and overwrite each other. The fix would be a Postgres trigger or `UPDATE issues SET upvotes = (SELECT count(*) FROM votes WHERE ...)` as an atomic operation.

**Q6: Why did you choose the "guest mode" architecture?**
> It's a portfolio project. I wanted recruiters to test every feature instantly without creating an account. The real Supabase Auth integration (email + Google/GitHub/Facebook OAuth) is fully built but dormant. Reactivating it requires restoring 3 things: (1) the AuthContext to use real Supabase functions, (2) the AuthGuard to redirect unauthenticated users, (3) the loading state to wait for session checks.

**Q7: How does the 3-tier map fallback work?**
> `MapWrapper.tsx` checks for the Google Maps API key. If present → `GoogleMapComponent`. If not → `OpenStreetMapComponent` (Leaflet). If that fails → `FallbackMapComponent` (static SVG). The `DelhiHeatmap` is always SVG-based and works independently.

**Q8: How would you add pagination?**
> Currently `getAllIssues()` fetches the entire table. I'd use Supabase's `.range(from, to)` for cursor-based pagination, pass `page` and `pageSize` params, and use TanStack Query's `useInfiniteQuery` for seamless infinite scroll. The sort order is already handled server-side, so I just need to add `LIMIT` + `OFFSET` or keyset pagination.

## Hard Level

**Q9: What's the biggest scalability concern?**
> Per-card Realtime subscriptions. Each `IssueCard` creates TWO WebSocket channels (votes + comments). With 100 issues × 1000 concurrent users = 200,000 channels. Supabase has connection limits. The fix: use a single channel per table with client-side filtering, or use Supabase's Broadcast instead of Postgres Changes.

**Q10: Why is there a deprecated `data/departments.ts` file that's still imported?**
> It's a data migration in progress. Originally, all departments/constituencies/representatives were hardcoded. I built Supabase equivalents in `integrations/supabase/departments.ts`, but the 768-line `IssueReportForm` still imports from the old file. This creates two sources of truth. The fix is to complete the migration by updating IssueReportForm to use the Supabase functions with TanStack Query.

**Q11: How would you make the anonymous reporting truly anonymous?**
> Currently, `is_anonymous` only hides the name in the UI — the `user_id` FK is still stored. For true anonymity, I'd: (1) not store user_id when `is_anonymous=true`, (2) use a Supabase RPC that inserts the issue with `user_id = NULL`, (3) add RLS policies that prevent even admins from seeing the auth context of the insert.

**Q12: Describe the exact sequence of events when `submitReport()` is called.**
> (1) Call `getCurrentUser()` — returns Supabase auth user or null. (2) Query `public.users` by `auth_id` — if not found, fallback to first user. (3) ILIKE-match department name from `departments` table. (4) Generate `TR-{Date.now()}-{Math.random().toString(36).slice(2,6)}` tracking ID. (5) INSERT into `issues` with all data. (6) For each image: upload to Storage bucket, INSERT attachment record. (7) Call `send_complaint_confirmation` RPC. (8) Call `send-email` Edge Function with HTML payload. Returns `{success, trackingId}`.

## Staff Level

**Q13: If you were to rebuild this for 10 million users, what changes?**
> (1) Replace per-card Realtime with a single topic-based pub/sub and client-side state reconciliation. (2) Move vote counting to a Postgres trigger or Redis counter. (3) Add full-text search via Postgres tsvector or Elasticsearch. (4) Implement cursor-based pagination with keyset pagination for stable ordering. (5) Add a CDN-backed image pipeline with server-side resizing. (6) Implement proper RLS policies with JWT claims for role-based access. (7) Add a background job queue (pg_cron or separate service) for email delivery instead of synchronous Edge Function calls. (8) Shard the issues table by constituency for geographic partitioning.

**Q14: Critique the data model. What would you change?**
> (1) Vote counts are denormalized on `issues` — should be computed via Postgres materialized view or trigger. (2) The `comments` table has `parent_id` for threading but the UI doesn't implement nested replies. (3) `issue_type` is a text field — should be an FK to `issue_types`. (4) `tracking_id` generation uses `Math.random()` — not cryptographically secure; use `crypto.randomUUID()`. (5) `is_anonymous` stores the user_id anyway — violates privacy principle. (6) No `UNIQUE` constraint visible for `(user_id, issue_id)` on votes — relies on application logic to prevent duplicate votes.

**Q15: How would you add an admin dashboard for government officials?**
> (1) Use the existing `users.is_government_official` flag and `department_id` FK. (2) Create protected admin routes with a real AuthGuard that checks the flag. (3) Build an admin view showing issues assigned to their department, filterable by status/priority/date. (4) Add status update mutations that create `issue_updates` records with `is_official = true`. (5) Implement RLS policies: officials can UPDATE issues only for their department_id; citizens can only INSERT. (6) Add a response composition UI that posts official comments and triggers email notifications.

---

# 22. Implementation Cheat Sheet

> **Memorize these. They cover 90% of what you'll be asked in interviews.**

### Architecture One-Liner
```
React SPA (Vite) → TanStack Query → Supabase SDK → Supabase Cloud (Postgres + Auth + Realtime + Storage + Edge Functions)
```

### Provider Nesting
```
ThemeProvider → QueryClientProvider → AuthProvider → BrowserRouter → MainLayout → Pages
```

### The 3 Realtime Channels
1. `new-issues` → `postgres_changes` INSERT on `issues` → toast + refetch
2. `issue-status-updates` → `postgres_changes` UPDATE on `issues` WHERE status changed → toast
3. `votes-${issueId}` / `comments-${issueId}` → per-issue filtered channels → refetch counts

### The User Fallback Chain
```
getCurrentUser() → if null, return mock user
Query public.users WHERE auth_id = ? → if empty, SELECT * FROM users LIMIT 1
```

### Tracking ID Format
```
TR-{Date.now()}-{Math.random().toString(36).slice(2,6)}
Example: TR-1719216903000-a3f7
```

### Vote Logic (check-then-act)
```
1. SELECT FROM votes WHERE user_id AND issue_id
2. IF same vote_type → DELETE (toggle off)
3. IF different → UPDATE vote_type
4. IF no row → INSERT
5. Recount all votes → UPDATE issues.upvotes/downvotes
```

### Report Submission Pipeline
```
1. Auth user (with mock fallback)
2. Lookup user in public.users
3. Match department by name (ilike)
4. INSERT issue with tracking_id
5. Upload images to Storage
6. Send confirmation email via RPC + Edge Function
```

### Key File Sizes (Interview Signal)
- `IssueReportForm.tsx` — 768 lines (4-step wizard)
- `IssueFeed.tsx` — 722 lines (feed + filters + detail dialog)
- `IssueTracker.tsx` — 646 lines (personal dashboard)
- `IssueCard.tsx` — 461 lines (card with realtime)
- `Trending.tsx` — 458 lines (**hardcoded mock data!**)
- `AuthForm.tsx` — 31KB (full auth UI)

### 3 Things That Would Break In Production
1. `AuthGuard` is a pass-through — no route protection
2. User fallback attributes actions to wrong user
3. Per-card Realtime channels will hit Supabase connection limits

### 3 Strongest Technical Decisions
1. Dual-mode auth (guest + real) for seamless demo UX
2. 3-tier map fallback (Google → OSM → SVG) for resilience
3. Supabase Realtime for live collaborative experience without custom WebSocket server
