# 🇮🇳 जनConnect (Citizen-Connect) — Civic Grievance Redressal & Engagement Platform

[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind--CSS-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-2.56-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![MIT License](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](https://opensource.org/licenses/MIT)

**जनConnect** (Citizen-Connect) is a next-generation civic engagement and grievance redressal web application. It bridges the communication gap between citizens and local government bodies, enabling transparent issue reporting, real-time response tracking, and democratic prioritization of neighborhood concerns.

---

## 🚀 Key Features

*   **Democratic Prioritization (Community Feed)**: A responsive feed where citizens can upvote critical local issues (e.g. potholes, non-functional streetlights, illegal dumping), raising public awareness and signaling urgency to government authorities.
*   **Structured Grievance Submission**: An intuitive, step-by-step reporting form supporting exact geolocated coordinates, category selection, detailed descriptions, photo attachments, and a **Shielded Anonymous Mode** for citizen safety.
*   **Geospatial Issue Heatmaps**: Interactive mapping visualization tool showing clustered zones of active complaints, helping authorities identify infrastructure bottleneck areas at a glance.
*   **Department Performance Rating**: Provides citizen feedback channels allowing users to rate government resolutions on quality and speed, promoting public accountability.
*   **Supabase Real-time Sync**: Harnesses Postgres Changes to sync upvotes, comments, and status updates instantly across all active clients.
*   **⚡ Instant Recruiter Preview Mode (Zero-Login Onboarding)**: Custom-built developer mode that automatically logs in any visitor with a fully-configured mock citizen profile. Recruiters can test every single feature (including reporting, tracking, voting, and editing profile details) immediately, with robust fail-safes that work seamlessly even without configured Supabase credentials.

---

## 🏛️ System Architecture

```mermaid
graph TD
    A[React SPA / Client View] -->|useAuth Context| B(Authentication State Manager)
    A -->|React Router / Pages| C{Routing Guard}
    C -->|Bypassed / Open| D[Index Feed]
    C -->|Bypassed / Open| E[Report Grievance]
    C -->|Bypassed / Open| F[Track My Issues]
    C -->|Bypassed / Open| G[Profile Settings]
    
    A -->|TanStack Query| H[Supabase Client Layer]
    H -->|Postgres Reads/Writes| I[(Supabase PostgreSQL)]
    H -->|Postgres Realtime Subscription| J[Real-time Hook / Broadcast]
    J -->|State Sync| A
    
    subgraph Mock Data & Failures Fallback
        K[Default Local Guest Profile] -.-> B
        L[Local Database User Fallback] -.-> H
    end
```

---

## 🛠️ Tech Stack & Engineering Practices

*   **Frontend Architecture**: React 18, TypeScript, and Vite for lightning-fast bundling.
*   **Design System & UI**: Tailwind CSS for modern responsive styling, Radix UI primitives, and `shadcn/ui` for high-quality, accessible interactive components.
*   **State Management & Data Fetching**: TanStack Query (React Query) for caching, optimistic UI updates, and synchronization.
*   **Form Management**: React Hook Form with Zod validation schemas for client-side type-safe form verification.
*   **Real-time Features**: Supabase WebSockets and Realtime channels for collaborative, live voting and comment feeds.
*   **Resiliency & Clean Code**: Clean separation of API interactions, business logic, design components, and custom hooks. Includes fallback database queries to handle connection limits or unauthenticated database constraints gracefully.

---

## 📂 Directory Structure

```
src/
├── components/          # Reusable presentation & layout components
│   ├── auth/           # Authentication forms, guards, and CTAs
│   ├── feed/           # Issue card, feeds, and comments
│   ├── layout/         # Navigation sidebars, headers, and footers
│   ├── ratings/        # Department rating and feedback widgets
│   ├── report/         # Step-by-step grievance report forms
│   ├── tracking/       # User dashboard to track active complaints
│   └── ui/             # Core UI components (buttons, cards, dialogs)
├── config/              # Environment configurations & validation
├── data/                # Departments, problem types, and constant values
├── hooks/              # Custom React hooks (real-time listeners, styling)
├── integrations/        # Backend SDK client initializations
│   └── supabase/       # Supabase service helpers (auth, issues, stats, client)
├── lib/                # Shared utilities and mock data sets
├── pages/              # Primary route view components
└── main.tsx            # Main app bootstrapping
```

---

## 🚦 Getting Started

### Prerequisites

*   Node.js (v18.0.0 or higher)
*   npm or Bun package manager

### Installation

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/code9099/Citizen-Connect.git
    cd Citizen-Connect
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Setup Environment Variables**:
    Create a `.env` file in the root directory. (Note: The application has built-in fallbacks if credentials are omitted for local demo previews).
    ```env
    VITE_SUPABASE_URL=your_supabase_project_url
    VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
    ```

4.  **Start the Local Server**:
    ```bash
    npm run dev
    ```
    Access the application at `http://localhost:8080/`.

---

## 🧪 Available Scripts

*   `npm run dev` - Launches the Vite local development server.
*   `npm run build` - Compiles the TypeScript code and bundles the project for production.
*   `npm run lint` - Code quality scan using ESLint rules.
*   `npm run preview` - Runs a local server to preview the production-built bundle.

---

## 🔒 License

This project is licensed under the MIT License. See [LICENSE](file:///c:/Users/d7101/OneDrive/Desktop/New%20folder/Citizen-Connect/LICENSE) for details.
