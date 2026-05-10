<div align="center">

<img src="https://img.icons8.com/fluency/96/airplane-mode-on.png" alt="Traveloop Logo" width="80"/>

# Traveloop

### Personalized Travel Planning Made Easy

**An AI-powered, full-stack multi-city travel planning platform**  
*Plan. Organize. Explore. Share.*

[![Node.js](https://img.shields.io/badge/Node.js-24-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://postgresql.org)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com)

</div>

---

## 📖 Overview

**Traveloop** is a personalized, intelligent, and collaborative travel planning SaaS platform that transforms the way individuals plan and experience travel. The platform empowers users to dream, design, and organize trips with ease by offering an end-to-end travel planning tool that combines flexibility and interactivity.

It envisions a world where users can explore global destinations, visualize their journeys through structured itineraries, make cost-effective decisions, and share their travel plans within a community — making travel planning as exciting as the trip itself.

---

## 🎯 Problem Statement

Travel planning is fragmented across note apps, map tools, booking sites, spreadsheets, and group chats. Users struggle to:

- Organize multi-city trips with changing dates and stops
- Estimate budgets accurately across currencies
- Keep day-wise plans updated collaboratively
- Maintain packing lists and trip notes in one place
- Share beautiful itineraries with friends or the public

**Traveloop solves this** with a single, unified platform backed by a relational database, secure JWT authentication, and a responsive modern UI.

---

## ✨ Features

| # | Feature | Description |
|---|---------|-------------|
| 1 | 🔐 **Authentication** | Secure signup/login with JWT access + refresh tokens, bcrypt password hashing |
| 2 | 🏠 **Dashboard** | Central hub with upcoming trips, recommended destinations, and budget highlights |
| 3 | ✈️ **Create Trip** | Full trip creation form — name, dates, budget range, travel type, cover image, privacy settings |
| 4 | 📋 **My Trips** | Trip list with cards showing date range, destination count, and management actions |
| 5 | 🗺️ **Itinerary Builder** | Add cities (stops), plan each day with themed activities, time slots, and notes |
| 6 | 📅 **Itinerary View** | Day-wise layout with activity blocks, time and cost labels |
| 7 | 🔍 **City Search / Explore** | Discover destinations by name, country, cost index, and popularity score |
| 8 | 🎡 **Activity Search** | Browse and assign activities to itinerary days with cost, category, and duration info |
| 9 | 💰 **Budget Tracker** | Log expenses by category, view pie/bar charts, over-budget alerts, remaining budget |
| 10 | 🧳 **Packing Checklist** | Per-trip categorized checklist with packed/unpacked toggle |
| 11 | 🔗 **Public Sharing** | Generate a shareable public link; anyone can view or copy the trip |
| 12 | 👤 **User Profile** | Edit name, avatar, currency preference, change password, manage saved destinations |
| 13 | 📓 **Trip Notes / Journal** | Add timestamped notes per trip, stop, or day |
| 14 | 📊 **Admin Dashboard** | Analytics on users, trips, top destinations (admin role only) |

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| React 19 + Vite 7 | UI framework and build tool |
| TypeScript 5.9 | End-to-end type safety |
| TailwindCSS v4 | Utility-first styling |
| shadcn/ui | Accessible component library |
| Framer Motion | Animations and transitions |
| TanStack Query v5 | Server state, caching, mutations |
| React Hook Form + Zod | Form handling and validation |
| Recharts | Budget pie and bar charts |
| Wouter | Lightweight client-side routing |

### Backend
| Technology | Purpose |
|---|---|
| Express 5 | REST API framework |
| Node.js 24 | Server runtime |
| TypeScript | Type-safe backend logic |
| JWT (jsonwebtoken) | Stateless authentication |
| bcryptjs | Password hashing |
| Zod | Request body validation |
| Pino | Structured logging |

### Database
| Technology | Purpose |
|---|---|
| PostgreSQL 15 | Primary relational database |
| Drizzle ORM | Type-safe schema & query builder |
| drizzle-kit | Schema migrations & push |

### Workspace
| Technology | Purpose |
|---|---|
| pnpm workspaces | Monorepo package management |
| esbuild | Fast API server bundler |
| Orval | OpenAPI → React Query codegen |

---

## 🗄️ Database Schema

The application uses a normalized PostgreSQL schema with the following core tables:

```
users               — accounts, roles, preferences
refresh_tokens      — JWT refresh token rotation
trips               — user trips with budget, dates, privacy
itinerary_stops     — city stops within a trip (ordered)
itinerary_days      — per-day planning within a stop
day_activities      — activities scheduled per day
destinations        — city database with cost index & popularity
activities          — activity catalogue per destination
expenses            — per-trip expense log by category
checklist_items     — packing list items per trip
notes               — freeform notes per trip/stop/day
shared_trips        — public share tokens
trip_collaborators  — multi-user trip access control
notifications       — in-app user notifications
saved_destinations  — user-bookmarked destinations
```

---

## 📁 Project Structure

```
Traveloop/
├── artifacts/
│   ├── api-server/          # Express REST API
│   │   └── src/
│   │       ├── routes/      # auth, trips, stops, itinerary, expenses, ...
│   │       ├── middlewares/ # requireAuth, requireAdmin
│   │       └── lib/         # JWT sign/verify, logger
│   └── traveloop/           # React frontend (Vite)
│       └── src/
│           ├── pages/       # landing, dashboard, trips/*, explore, profile, admin, shared
│           ├── components/  # layout, ui (shadcn)
│           ├── context/     # AuthContext
│           └── hooks/       # use-toast, use-debounce
├── lib/
│   ├── api-client-react/    # Auto-generated React Query hooks (from OpenAPI)
│   ├── api-spec/            # OpenAPI YAML source of truth
│   ├── api-zod/             # Auto-generated Zod schemas
│   └── db/                  # Drizzle ORM schema + migrations
├── scripts/                 # Seed scripts (destinations, activities)
├── .env.example             # Environment variable template
├── pnpm-workspace.yaml      # Workspace + catalog config
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+ (v24 recommended)
- **pnpm** v8+ → `npm install -g pnpm`
- **PostgreSQL** 15+ running locally

### 1. Clone the Repository

```bash
git clone https://github.com/Vrund-23/Traveloop.git
cd Traveloop
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/traveloop
SESSION_SECRET=your_long_random_secret_here
PORT=8080
```

### 4. Create the Database

Using psql:
```bash
psql -U postgres -c "CREATE DATABASE traveloop;"
```

### 5. Push Database Schema

```bash
$env:DATABASE_URL = "postgresql://postgres:your_password@localhost:5432/traveloop"
pnpm --filter @workspace/db run push
```

### 6. Seed Sample Data

```bash
$env:DATABASE_URL = "postgresql://postgres:your_password@localhost:5432/traveloop"
pnpm --filter @workspace/scripts run seed
```

This seeds **15 destinations** and **23 activities** into the database.

### 7. Start the API Server

```bash
# In Terminal 1
$env:DATABASE_URL = "postgresql://postgres:your_password@localhost:5432/traveloop"
$env:SESSION_SECRET = "your_long_random_secret_here"
$env:PORT = "8080"
$env:NODE_ENV = "development"
pnpm --filter @workspace/api-server run dev
```

The API will be available at `http://localhost:8080`

### 8. Start the Frontend

```bash
# In Terminal 2
$env:PORT = "3000"
$env:BASE_PATH = "/"
pnpm --filter @workspace/traveloop run dev
```

Open **http://localhost:3000** in your browser. 🎉

---

## 🔑 API Overview

The REST API is prefixed with `/api/v1/`.

| Group | Endpoints |
|---|---|
| **Auth** | `POST /auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me` |
| **Users** | `GET/PUT /users/profile`, `PUT /users/password`, `GET/POST/DELETE /users/saved-destinations` |
| **Trips** | `GET/POST /trips`, `GET/PUT/DELETE /trips/:id`, `GET /trips/:id/summary` |
| **Stops** | `GET/POST /trips/:id/stops`, `PUT/DELETE /stops/:stopId` |
| **Itinerary** | `GET /trips/:id/itinerary`, `POST /days`, `POST/DELETE /day-activities` |
| **Destinations** | `GET /destinations/search`, `GET /destinations/trending`, `GET /destinations/:id` |
| **Activities** | `GET /activities/search`, `GET /activities/:id` |
| **Budget** | `GET /trips/:id/budget`, `GET/POST/DELETE /trips/:id/expenses` |
| **Checklist** | `GET/POST/PUT/DELETE /trips/:id/checklist` |
| **Notes** | `GET/POST/PUT/DELETE /trips/:id/notes` |
| **Sharing** | `POST /trips/:id/share`, `GET /shared/:token`, `POST /shared/:token/copy` |
| **Admin** | `GET /admin/analytics`, `/admin/users`, `/admin/trips`, `/admin/destinations/top` |

---

## 🔒 Security

- **JWT** access tokens (15 min) + refresh tokens (7 days) stored in DB for revocation
- **bcrypt** password hashing (cost factor 12)
- **Zod** validation on all request bodies — client and server
- **Role-based access** — `USER` and `ADMIN` roles enforced via middleware
- **Soft deletes** on users and trips — data is never permanently destroyed
- Tokens stored in `localStorage` with Bearer injection via custom fetch wrapper

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `pnpm install` | Install all workspace dependencies |
| `pnpm --filter @workspace/api-server run dev` | Start API server in dev mode (port 8080) |
| `pnpm --filter @workspace/traveloop run dev` | Start React frontend (port 3000) |
| `pnpm --filter @workspace/db run push` | Push DB schema changes |
| `pnpm --filter @workspace/scripts run seed` | Seed destinations and activities |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate API hooks from OpenAPI spec |
| `pnpm run typecheck` | Full TypeScript typecheck across all packages |
| `pnpm run build` | Typecheck + build all packages |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit using conventional commits: `git commit -m "feat: add calendar view toggle"`
4. Push the branch: `git push origin feat/your-feature`
5. Open a Pull Request

**Commit Convention:**
- `feat:` — New feature
- `fix:` — Bug fix
- `refactor:` — Code change that neither fixes nor adds a feature
- `docs:` — Documentation only
- `chore:` — Build process, dependencies

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Built with ❤️ for the Hackathon · **Traveloop** © 2025

*Making travel planning as exciting as the journey itself.*

</div>
