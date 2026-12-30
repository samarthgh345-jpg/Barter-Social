# Barter Social

**A full-stack peer-to-peer marketplace for exchanging products and services directly—without necessarily using money.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Netlify-00C7B7?style=flat-square&logo=netlify&logoColor=white)](https://barter-social.netlify.app)
[![Backend API](https://img.shields.io/badge/API-Render-46E3B7?style=flat-square&logo=render&logoColor=black)](https://barter-social-api.onrender.com/api/health)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101?style=flat-square&logo=socket.io&logoColor=white)](https://socket.io)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Cloudinary](https://img.shields.io/badge/Media-Cloudinary-3448C5?style=flat-square&logo=cloudinary&logoColor=white)](https://cloudinary.com)

- **Live Website:** https://barter-social.netlify.app
- **Backend API:** https://barter-social-api.onrender.com
- **API Health Check:** https://barter-social-api.onrender.com/api/health
- **Source Code:** https://github.com/samarthgh345-jpg/Barter-Social

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Database Design](#database-design)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Variables](#environment-variables)
- [API Overview](#api-overview)
- [Testing](#testing)
- [Production Deployment](#production-deployment)
- [Security Considerations](#security-considerations)
- [Future Improvements](#future-improvements)
- [Documentation](#documentation)
- [Author](#author)

---

## Project Overview

Conventional online marketplaces revolve around cash payments, pricing, and checkout carts. However, many students, creators, and local community members already own useful items or possess valuable skills (such as web development, design, or tutoring) they would gladly swap for something they need.

**Barter Social** solves this by structuring the entire platform around direct **Offering ⇄ Wants** exchanges. Users list what they are offering, clearly state what they want in return, propose structured swaps against other active listings, negotiate in real time, and finalize trades only after **both parties confirm completion**.

---

## Key Features

### User Authentication & Profiles
- Account registration, login, logout, and session persistence using JWT (HTTP-only cookies with `Authorization: Bearer` header fallback).
- Passwords hashed with `bcryptjs` (salt rounds: 12).
- Public signup always assigns the `user` role (prevents privilege escalation).
- Public user profiles with bio, location, skills, completed trade count, average rating, and active listings.
- Editable profiles with Cloudinary avatar upload support.
- Protected user and administrator routes on both frontend and backend.

### Explore & Search Listings
- Public discovery page supporting both **products** and **services**.
- Search across title, description, offering summary, wanted exchange, category, and location.
- Filter by category (14 categories), listing type (`product` / `service`), condition, and location.
- Sort by newest, oldest, most viewed, or title (A–Z), with server-side pagination.

### Create, Edit & Manage Listings
- Full CRUD for product and service listings with ownership validation (users cannot edit or delete others' listings).
- Dedicated fields for **offering**, **wanted exchange**, and optional preferred exchange categories.
- Soft-deletion safeguards when a listing is already referenced by barter requests (automatically cancels pending requests).
- Availability status tracking (`active`, `reserved`, `traded`, `removed`).

### Image Uploads with Cloudinary
- Multi-image listing uploads (up to 6 images per listing) and profile avatars via `multer` (in-memory storage) and Cloudinary.
- Strict file validation: JPEG, PNG, and WebP only, maximum 5 MB per file.
- Automatic server-side image resizing/optimization and cleanup of removed images.

### Barter Requests & Trade Management
- Complete exchange workflow:
  1. User A proposes a swap offering one of their active listings for User B's active listing.
  2. Server blocks self-trades, inactive listings, and duplicate active requests.
  3. Accepting a request **reserves both listings**, automatically declines competing pending requests for those listings, and creates a linked `Trade` and `Conversation`.
  4. Participants can record meetup/delivery details and agreed terms.
  5. **Dual-party completion:** A trade transitions to `completed` **only** after both the initiator and responder confirm completion. Listings are then marked `traded` and both users' completed trade counts increment.
  6. Cancelling an in-progress trade restores both reserved listings to `active`.

### Real-Time Chat
- Private conversations linked to barter requests or trades, restricted strictly to participants.
- Live message delivery and typing indicators powered by JWT-authenticated **Socket.IO** rooms.
- Automatic **REST polling fallback** (every 6 seconds) if the WebSocket connection is unavailable.

### Notifications
- Persistent MongoDB notifications with live Socket.IO delivery for:
  - New barter requests, acceptances, rejections, and cancellations
  - New chat messages
  - Trade detail updates and completion
  - New reviews received
  - Listing moderation and account status updates
- Mark single or all notifications as read, and delete notifications.

### Favourites & Reviews
- Bookmark and manage favourite listings from cards, detail pages, and the Favourites dashboard.
- Post-trade ratings (1–5 stars) and comments unlocked only after a trade reaches `completed`.
- One review per participant per trade; user `ratingAverage` and `ratingCount` recalculate automatically via MongoDB aggregation.

### Admin Dashboard & Moderation
- Role-protected console (`/admin` and `/api/admin/*`) backed by real MongoDB queries—no hardcoded statistics.
- Overview metrics (total/suspended users, active/flagged listings, pending requests, in-progress/completed trades, open reports, total reviews) and category breakdown.
- **User management:** search accounts, suspend or reactivate users (immediately revokes login and protected API access).
- **Listing moderation:** filter flagged listings, clear false flags, remove or restore listings.
- **Trade monitoring:** inspect platform trades and both parties' confirmation statuses.
- **Reports & review moderation:** resolve or dismiss user reports; hide or restore reviews with automatic rating recalculation.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, JavaScript, React Router v6, Tailwind CSS, Lucide React, Axios, Socket.IO Client |
| **Backend** | Node.js (>=18), Express.js 4, REST API, Socket.IO 4, Mongoose 8, `express-validator`, Helmet, CORS, `express-rate-limit`, Morgan, Multer |
| **Database** | MongoDB Atlas |
| **Authentication & Media** | JWT (`jsonwebtoken`), `bcryptjs`, HTTP-only cookies, Cloudinary |
| **Testing** | Jest, Supertest, `mongodb-memory-server` |
| **Deployment** | Netlify (Frontend), Render (Backend), MongoDB Atlas, Cloudinary |

---

## System Architecture

```mermaid
flowchart LR
    User["Browser / Mobile User"] --> Netlify["Frontend (React + Vite on Netlify)"]
    Netlify -- "HTTPS REST API (Axios + JWT/Cookie)" --> Render["Backend (Express + Socket.IO on Render)"]
    Netlify <-- "WebSocket / Polling Fallback (Socket.IO)" --> Render
    Render -- "Mongoose ODM" --> Atlas[("MongoDB Atlas")]
    Render -- "Image Upload / Destroy API" --> Cloudinary["Cloudinary Media Storage"]
```

- **Authentication Flow:** On login/register, the Express API issues a signed JWT stored in an HTTP-only cookie and also returned in the JSON payload for the Axios Bearer header fallback across separate frontend/backend domains.
- **Real-Time Flow:** Socket.IO authenticates connections with the same JWT, joins each user to a personal room (`user:<userId>`), and verifies conversation membership before joining `conversation:<conversationId>`.

---

## Project Structure

```text
barter-social/
├── client/                      # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/          # Reusable UI (Navbar, Footer, ListingCard, StatusBadge, StarRating, etc.)
│   │   ├── context/             # AuthContext, SocketContext, NotificationContext, ToastContext
│   │   ├── layouts/             # MainLayout, DashboardLayout, AdminLayout
│   │   ├── pages/               # Public, Auth, Dashboard, and Admin views
│   │   │   ├── admin/           # AdminDashboard, Users, Listings, Trades, Reports, Reviews
│   │   │   ├── auth/            # Login, Signup, ForgotPassword
│   │   │   └── dashboard/       # Overview, MyListings, ListingForm, Requests, Trades, Messages, etc.
│   │   ├── services/            # Axios API client & Socket URL configuration
│   │   ├── utils/               # Categories, conditions, report reasons, formatters
│   │   ├── App.jsx              # Route definitions
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json              # Optional SPA fallback config
│   └── vite.config.js
│
├── server/                      # Node.js + Express + Socket.IO backend
│   ├── config/                  # env.js, db.js, cloudinary.js
│   ├── controllers/             # Modular route handlers (auth, user, listing, request, trade, chat, etc.)
│   ├── middleware/              # auth, validate, upload, rateLimiter, errorHandler
│   ├── models/                  # 10 Mongoose schemas
│   ├── routes/                  # REST API route modules
│   ├── scripts/                 # createAdmin.js (secure first-admin bootstrap)
│   ├── services/                # notificationService, ratingService
│   ├── sockets/                 # socketHandler.js
│   ├── tests/                   # barter.integration.test.js
│   ├── utils/                   # errors, tokens, pagination, constants
│   ├── .env.example
│   ├── app.js                   # Express app factory (used by server.js & tests)
│   └── server.js                # HTTP + Socket.IO server entry point
│
├── docs/
│   ├── USER_GUIDE.md            # Step-by-step end-user guide
│   └── ADMIN_GUIDE.md           # First-admin setup & moderation guide
├── render.yaml                  # Render web service blueprint
├── .env.example                 # Root placeholder env reference
├── .gitignore
└── README.md
```

---

## Database Design

The application uses **10 Mongoose schemas** in MongoDB:

- **User:** Account details, hashed password (`select: false`), `role` (`user` | `admin`), suspension flags, avatar, bio, location, skills, `ratingAverage`, `ratingCount`, and `completedTradesCount`.
- **Listing:** Owned by `User`. Stores title, description, `type` (`product` | `service`), `category`, `condition`, `offering`, `wantedExchange`, `wantedCategories`, location, images, `status` (`active` | `reserved` | `traded` | `removed`), views, and moderation flags. Indexed for text/category/owner search.
- **BarterRequest:** References `sender`, `receiver`, `offeredListing`, `requestedListing`, message, status (`pending` | `accepted` | `rejected` | `cancelled` | `completed`), and `statusHistory`.
- **Trade:** Unique 1:1 with an accepted `BarterRequest`. Tracks `participants`, both listings, coordination notes, status (`in_progress` | `completed` | `cancelled`), and dual-party `confirmations` (`initiatorConfirmed`, `responderConfirmed`).
- **Conversation:** Links `participants`, optional `barterRequest` / `trade`, `lastMessage`, and per-user `unreadCounts`.
- **Message:** References `conversation` and `sender`, stores trimmed text and `readBy`.
- **Notification:** References `recipient` and optional `actor`, typed event, title, message, link, and `isRead`.
- **Favourite:** Unique compound index on `(user, listing)`.
- **Review:** Unique compound index on `(trade, reviewer)`. Tracks rating (1–5), comment, and `isHidden` for moderation.
- **Report:** References `reporter` and a target (`listing`, `user`, or `review`), reason, details, resolution status, and admin notes.

---

## Installation & Local Setup

### Prerequisites
- Node.js `>= 18`
- npm
- A MongoDB Atlas cluster (or local MongoDB URI)
- A Cloudinary account (optional for local testing without image uploads)

### 1. Clone the repository
```bash
git clone https://github.com/samarthgh345-jpg/Barter-Social.git
cd Barter-Social
```

### 2. Install dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 3. Configure environment variables
- Copy `server/.env.example` to `server/.env` and fill in your values.
- Copy `client/.env.example` to `client/.env` and fill in your values.

### 4. Start the development servers
Terminal 1 (Backend):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd client
npm run dev
```

The Vite dev server runs at `http://localhost:5173` and proxies `/api` and `/socket.io` requests to `http://localhost:5000`.

### 5. Bootstrap the first admin account
Public registration always creates standard `user` accounts. To create or promote the first administrator securely, set `ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD` (12+ characters) in `server/.env`, then run:

```bash
cd server
npm run create-admin
```

Remove `ADMIN_BOOTSTRAP_PASSWORD` from your environment immediately afterward. See [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) for full details.

---

## Environment Variables

Placeholder values only — never commit real `.env` files or credentials.

### Backend (`server/.env`)
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/barter-social?retryWrites=true&w=majority
JWT_SECRET=<strong_random_secret_at_least_32_characters>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
COOKIE_NAME=barter_token
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
CLOUDINARY_CLOUD_NAME=<your_cloud_name>
CLOUDINARY_API_KEY=<your_api_key>
CLOUDINARY_API_SECRET=<your_api_secret>
```

### Frontend (`client/.env`)
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## API Overview

Base URL (production): `https://barter-social-api.onrender.com/api`

| Group | Method & Path | Access | Description |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Server & MongoDB health check |
| **Auth** | `POST /api/auth/register` | Public | Register a new user (`role: user`) |
| **Auth** | `POST /api/auth/login` | Public | Authenticate user, issue cookie & token |
| **Auth** | `POST /api/auth/logout` | Public | Clear auth cookie |
| **Auth** | `GET /api/auth/me` | Private | Fetch authenticated user |
| **Auth** | `POST /api/auth/forgot-password` | Public | Password recovery notice (SMTP not configured) |
| **Users** | `GET /api/users/:id` | Public | Public profile & active listings |
| **Users** | `PUT /api/users/me` | Private | Update profile details |
| **Users** | `POST /api/users/me/avatar` | Private | Upload/replace avatar (Cloudinary) |
| **Users** | `GET /api/users/me/dashboard` | Private | User dashboard metrics & recent activity |
| **Listings** | `GET /api/listings/meta` | Public | Categories, conditions, types, Cloudinary status |
| **Listings** | `GET /api/listings` | Public | Search, filter, sort, and paginate listings |
| **Listings** | `GET /api/listings/mine` | Private | Authenticated user's own listings |
| **Listings** | `GET /api/listings/:id` | Public | Single listing details & related items |
| **Listings** | `POST /api/listings` | Private | Create listing (up to 6 images) |
| **Listings** | `PUT /api/listings/:id` | Owner / Admin | Update listing & images |
| **Listings** | `DELETE /api/listings/:id` | Owner / Admin | Delete or soft-remove listing |
| **Requests** | `POST /api/requests` | Private | Send a barter request |
| **Requests** | `GET /api/requests/incoming` | Private | Incoming barter requests |
| **Requests** | `GET /api/requests/outgoing` | Private | Outgoing barter requests |
| **Requests** | `GET /api/requests/:id` | Participant / Admin | Single request details |
| **Requests** | `PATCH /api/requests/:id/status` | Sender / Receiver | Accept, reject, or cancel request |
| **Trades** | `GET /api/trades` | Private | User's trades & history |
| **Trades** | `GET /api/trades/:id` | Participant / Admin | Trade details, reviews & linked conversation |
| **Trades** | `PATCH /api/trades/:id/details` | Participant | Update meetup/agreed coordination notes |
| **Trades** | `POST /api/trades/:id/confirm-complete` | Participant | Confirm completion (requires both parties) |
| **Trades** | `POST /api/trades/:id/cancel` | Participant | Cancel trade & restore reserved listings |
| **Chat** | `GET /api/conversations` | Private | List user's conversations |
| **Chat** | `POST /api/conversations` | Participant | Get or create conversation for request/trade |
| **Chat** | `GET /api/conversations/:id/messages` | Participant | Fetch message history & mark read |
| **Chat** | `POST /api/conversations/:id/messages` | Participant | Send message (rate-limited, Socket.IO broadcast) |
| **Notifications** | `GET /api/notifications` | Private | List notifications & unread count |
| **Notifications** | `PATCH /api/notifications/read-all` | Private | Mark all notifications as read |
| **Notifications** | `PATCH /api/notifications/:id/read` | Private | Mark single notification as read |
| **Notifications** | `DELETE /api/notifications/:id` | Private | Delete notification |
| **Favourites** | `GET /api/favourites` | Private | Saved favourite listings |
| **Favourites** | `POST /api/favourites/:listingId` | Private | Toggle favourite status |
| **Reviews** | `GET /api/reviews/user/:userId` | Public | Visible reviews for a user |
| **Reviews** | `GET /api/reviews/mine` | Private | Reviews received and given |
| **Reviews** | `POST /api/reviews` | Participant | Submit review for a completed trade |
| **Reports** | `POST /api/reports` | Private | Report a listing, user, or review |
| **Admin** | `GET /api/admin/stats` | Admin | Real DB-backed platform statistics |
| **Admin** | `GET /api/admin/users` | Admin | List/search user accounts |
| **Admin** | `PATCH /api/admin/users/:id/status` | Admin | Suspend or reactivate user |
| **Admin** | `GET /api/admin/listings` | Admin | List/filter listings for moderation |
| **Admin** | `PATCH /api/admin/listings/:id` | Admin | Clear flag, remove, or restore listing |
| **Admin** | `GET /api/admin/trades` | Admin | Monitor platform trades |
| **Admin** | `GET /api/admin/reports` | Admin | View submitted reports |
| **Admin** | `PATCH /api/admin/reports/:id` | Admin | Update report status & resolution note |
| **Admin** | `GET /api/admin/reviews` | Admin | List reviews for moderation |
| **Admin** | `PATCH /api/admin/reviews/:id` | Admin | Hide/restore review & recalculate rating |

---

## Testing

The backend includes an end-to-end API integration test suite powered by **Jest**, **Supertest**, and **`mongodb-memory-server`** (`server/tests/barter.integration.test.js`):

```bash
cd server
npm test
```

Verified test coverage (7 / 7 passing):
1. Health check endpoint and database connectivity.
2. User registration/login, duplicate email rejection, invalid password rejection, and prevention of role escalation to `admin`.
3. Listing creation, search/category filtering, ownership enforcement (`403` for non-owners), and favourites toggling.
4. Barter request lifecycle, duplicate request blocking (`409`), authorization guards, and automatic `Trade` + `Conversation` creation on accept.
5. Private messaging, notification creation, and blocking unauthorized outsiders (`403`).
6. Dual-party trade completion (remains `in_progress` until both confirm) and post-trade review gating + rating aggregation.
7. Admin role protection (`403` for normal users), real DB-backed stats, and user suspension/reactivation blocking login and protected routes.

To build the frontend production bundle:

```bash
cd client
npm run build
```

---

## Production Deployment

| Component | Platform | URL / Notes |
| --- | --- | --- |
| **Frontend** | Netlify | https://barter-social.netlify.app |
| **Backend API** | Render | https://barter-social-api.onrender.com (blueprint in `render.yaml`) |
| **Database** | MongoDB Atlas | Managed cloud MongoDB |
| **Image Storage** | Cloudinary | Hosted media uploads & optimization |

- **Cross-origin configuration:** Render is configured with `CLIENT_URL` pointing to the Netlify origin, `trust proxy` enabled, `COOKIE_SECURE=true`, and `COOKIE_SAMESITE=none`.
- **Health check:** Render monitors `GET /api/health`.
- **Alternative frontend config:** `client/vercel.json` is also included for SPA routing if deploying the frontend on Vercel.
- **Note on free hosting:** Render's free tier sleeps after inactivity, so the first request after idle periods may experience a brief cold start.

---

## Security Considerations

- **Password & Secret Hygiene:** Passwords are hashed with `bcryptjs`; secrets are loaded strictly from environment variables and excluded via `.gitignore`.
- **Access Control:** JWT authentication middleware (`protect`) verifies user existence and blocks suspended accounts on every protected request. Role-based middleware (`authorize('admin')`) protects all admin endpoints, and ownership/participant checks protect listings, requests, trades, conversations, and notifications.
- **Request Hardening:** `helmet` security headers, strict CORS allow-listing, `express-rate-limit` on general API, auth, and messaging routes, `express-validator` input validation, and centralized error handling that hides stack traces in production.
- **Upload Safety:** Multer restricts uploads to JPEG/PNG/WebP images up to 5 MB and at most 6 images per listing.
- **No Hardcoded Admin Credentials:** First admin accounts are provisioned via `server/scripts/createAdmin.js`.

---

## Future Improvements

The following features are **not yet implemented** and are planned for future iterations:

- SMTP-based password reset emails (currently `/forgot-password` displays an honest notice to contact the administrator).
- Optional Google OAuth sign-in once OAuth client credentials are configured.
- Automated frontend component and end-to-end (Playwright/Cypress) tests.
- Upgrading `multer` from `1.x` to `2.x` to clear upstream dependency advisories.
- Real-time image previews and push notifications via Web Push API.

---

## Documentation

- [User Onboarding Guide](docs/USER_GUIDE.md) — walkthrough for registration, listings, swaps, chat, trades, and reviews.
- [Administrator Guide](docs/ADMIN_GUIDE.md) — secure admin bootstrap instructions and moderation reference.

---

## Author

**Samarth Ghanekar**
- GitHub: [@samarthgh345-jpg](https://github.com/samarthgh345-jpg)
- Project Repository: [Barter-Social](https://github.com/samarthgh345-jpg/Barter-Social)
