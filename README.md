# MyTownMap — Enterprise Luxury Real Estate Platform (Public Website + API + Admin CMS & CRM)

A full-stack, feature-modular real estate platform built with **Next.js 15 (App Router)**, **Express 5 + TypeScript**, and **MySQL (`mysql2/promise`)**.

## Ports & Services

> Ports `3000`, `3001`, and `4000` are intentionally untouched.

| Service | Local URL | Directory |
| :--- | :--- | :--- |
| Public Website (`Frontend`) | `http://localhost:3100` | `Frontend/` |
| Enterprise Admin Console (`AdminPanel`) | `http://localhost:3101` | `AdminPanel/` |
| REST API (`Backend`) | `http://localhost:5100/api/v1` | `Backend/` |

## Enterprise Capabilities

### 1. Public Website (`Frontend/`)
- **Dynamic Header & Auto-Sliding Announcement Bar** (`/api/v1/announcements/public`)
- **Luxury Hero & Downward-Opening Search Engine** (`/api/v1/hero/public`)
- **Curated Discovery — Browse by Category** (`/api/v1/categories/public` + client-side Recent Searches)
- **Dynamic Homepage Sections, Testimonials & Blog Insights** (`/api/v1/cms/sections`, `/testimonials`, `/blog`)
- **Verified Property Explorer & Detail Pages** (`/properties`, `/properties/[slug]` with gallery lightbox, floor plans, map, JSON-LD, site-visit booking)
- **Dynamic Site Settings, Footer, Contact & Legal/CMS Pages** (`/api/v1/cms/settings`, `/api/v1/cms/pages/:slug`)
- **Customer Portal** (`/login`, `/register`, `/account`)

### 2. Enterprise Admin Panel (`AdminPanel/`)
- **Role-Based Access Control (6 Staff Roles)**: `super_admin`, `admin`, `sales_manager`, `agent`, `content_manager`, `seo_manager` (plus `customer`)
- **Executive Dashboard & Analytics** (`/`) — 12 live KPIs, date range filters (`7D / 30D / 90D / All`), portfolio breakdown, conversion funnel, lead sources, popular localities, and CSV report export
- **Property Management** (`/properties`) — 6-step wizard (Basic Info, Location, Pricing & Specs, Images & Docs, Amenities & Nearby, SEO & Publish), save draft, duplicate, archive, soft-delete trash & restore, image ordering
- **Location Hierarchy** (`/locations`) — Country -> State -> City -> Locality -> Sector -> Landmark
- **Leads & Sales CRM** (`/leads`) — 9 pipeline stages, priority badges, budget & preferred location, duplicate phone detection, advisor assignment, activity timeline, manual lead entry, CSV export
- **Agents & Team/Roles** (`/agents`, `/customers`)
- **Website CMS & Marketing** (`/announcements`, `/hero`, `/categories`, `/cms` — Homepage section visibility/copy, Blog create/edit/draft/SEO, Static pages, Testimonials)
- **Centralized Media Library** (`/media`) — Multi-file upload, folder filtering, copy URL, protected deletion (blocks deleting images in use by published properties)
- **SEO & 301 Redirects** (`/seo`) & **Website Settings** (`/settings`)
- **Audit Logs & Login History** (`/activity`)

## Setup & Database Migrations

1. Configure `Backend/.env` with your local MySQL credentials:
   ```env
   PORT=5100
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=YOUR_MYSQL_PASSWORD
   DB_NAME=my_town_map
   JWT_SECRET=change-me-to-a-long-random-secret
   CORS_ORIGINS=http://localhost:3100,http://localhost:3101
   ```
2. Run numbered SQL migrations (`001` through `009`) and seed demo accounts & records:
   ```bash
   cd Backend
   npm run db:migrate
   npm run db:seed
   ```
3. Start all three services:
   ```bash
   # Terminal 1 — Backend API (:5100)
   cd Backend && npm run dev

   # Terminal 2 — Public Website (:3100)
   cd Frontend && npm run dev

   # Terminal 3 — Admin Console (:3101)
   cd AdminPanel && npm run dev
   ```

## Seeded Demo Accounts (after `npm run db:seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| Super Admin | `superadmin@mytownmap.com` | `Admin@12345` |
| Administrator | `admin@mytownmap.com` | `Admin@12345` |
| Advisor / Agent | `ananya.sharma@mytownmap.com` | `Agent@12345` |

## Verification Commands

```bash
cd Backend && npm run typecheck && npm run lint && npm run build
cd Frontend && npm run typecheck && npm run lint && npm run build
cd AdminPanel && npm run typecheck && npm run lint && npm run build
```
