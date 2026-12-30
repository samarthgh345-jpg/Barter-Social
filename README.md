# Barter Social — Full-Stack Barter Exchange Platform

Barter Social is a full-stack web application where people exchange **products and services** directly without necessarily using money. Users list what they are offering, specify what they want in return, propose barter swaps, negotiate via real-time chat, confirm exchanges with dual-party verification, and build trust through post-trade reviews.

---

## Features

- **Authentication & Security:** JWT auth (HTTP-only cookies + Bearer header fallback), bcrypt password hashing, role-based access (`user` / `admin`), rate limiting, Helmet security headers, strict CORS, and `express-validator` server-side validation.
- **Product & Service Listings:** Full CRUD, Cloudinary image uploads (up to 6 per listing, 5 MB max, JPEG/PNG/WebP), search, category/type/condition/location filters, sorting, pagination, and favourites.
- **Complete Barter Request Workflow:** Offer one of your active listings in exchange for another user's listing. Prevents duplicates and self-trades. Accepting a request reserves both listings, auto-declines competing pending requests for those listings, and automatically creates a `Trade` and `Conversation`.
- **Dual-Party Trade Completion:** A trade is marked `completed` **only** after both participants confirm completion. Cancelling an in-progress trade restores both listings to `active`.
- **Real-Time Chat & Notifications:** Socket.IO authenticated messaging and live notifications with automatic REST polling fallback if a WebSocket connection drops.
- **Ratings & Reviews:** Available only after a trade reaches `completed`. One review per participant per trade. Ratings recalculate automatically.
- **Admin Console:** Protected role-based dashboard backed by real MongoDB statistics, user suspension/reactivation, listing moderation, trade monitoring, report resolution, and review moderation.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript, React Router v6, Tailwind CSS, Lucide React, Axios, Socket.IO Client |
| **Backend** | Node.js, Express.js, REST API, Socket.IO, express-validator, Helmet, CORS, express-rate-limit |
| **Database** | MongoDB Atlas, Mongoose |
| **Auth & Storage** | JWT, bcryptjs, HTTP-only cookies, Cloudinary, Multer |
| **Testing** | Jest, Supertest, mongodb-memory-server |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas, Cloudinary |

---

## Project Structure

```text
barter-social/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/      # Navbar, Footer, ListingCard, StatusBadge, StarRating, etc.
│   │   ├── context/         # AuthContext, SocketContext, NotificationContext, ToastContext
│   │   ├── layouts/         # MainLayout, DashboardLayout, AdminLayout
│   │   ├── pages/           # Public, Auth, Dashboard, and Admin pages
│   │   ├── services/        # Axios API client & Socket URL helper
│   │   └── utils/           # Constants & formatters
│   ├── vercel.json          # SPA routing fallback
│   └── vite.config.js
│
├── server/                  # Node.js + Express + Socket.IO backend
│   ├── config/              # env.js, db.js, cloudinary.js
│   ├── controllers/         # Modular route controllers
│   ├── middleware/          # auth, validate, upload, rateLimiter, errorHandler
│   ├── models/              # 10 Mongoose schemas
│   ├── routes/              # REST API routers
│   ├── scripts/             # createAdmin.js bootstrap script
│   ├── services/            # notificationService, ratingService
│   ├── sockets/             # socketHandler.js
│   ├── tests/               # barter.integration.test.js
│   ├── utils/               # errors, tokens, pagination, constants
│   ├── app.js
│   └── server.js
│
├── docs/
│   ├── USER_GUIDE.md
│   └── ADMIN_GUIDE.md
├── render.yaml              # Render backend blueprint
├── .env.example
└── README.md
```

---

## Database Design & Relationships

- **User**: Account info, bcrypt-hashed password, role (`user`/`admin`), suspension status, rating average/count, completed trade count.
- **Listing** → belongs to `User` (`owner`). Stores product/service details, images, `offering`, `wantedExchange`, and status (`active`/`reserved`/`traded`/`removed`).
- **BarterRequest** → references `sender` (`User`), `receiver` (`User`), `offeredListing` (`Listing`), `requestedListing` (`Listing`), plus `statusHistory`.
- **Trade** → unique 1:1 with accepted `BarterRequest`, tracks `participants`, both listings, coordination details, and `confirmations` (`initiatorConfirmed`, `responderConfirmed`).
- **Conversation** → links `participants`, optional `barterRequest` and `trade`, `lastMessage`, and per-user `unreadCounts`.
- **Message** → belongs to `Conversation` and `sender` (`User`).
- **Notification** → belongs to `recipient` (`User`) with optional `actor`.
- **Favourite** → unique compound index `(user, listing)`.
- **Review** → unique compound index `(trade, reviewer)`. Visible reviews aggregate into `reviewee`'s `ratingAverage` and `ratingCount`.
- **Report** → references `reporter` and one target (`targetListing`, `targetUser`, or `targetReview`).

---

## Key API Endpoints

| Group | Method & Path | Access | Description |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Public | Server & MongoDB health check |
| Auth | `POST /api/auth/register` | Public | Register a new user |
| Auth | `POST /api/auth/login` | Public | Log in & set cookie + token |
| Auth | `POST /api/auth/logout` | Public | Clear session cookie |
| Auth | `GET /api/auth/me` | Private | Get current user |
| Users | `GET /api/users/:id` | Public | Public profile & active listings |
| Users | `PUT /api/users/me` | Private | Update profile |
| Users | `POST /api/users/me/avatar` | Private | Upload avatar to Cloudinary |
| Users | `GET /api/users/me/dashboard` | Private | User dashboard metrics |
| Listings | `GET /api/listings` | Public | Search, filter, sort, paginate |
| Listings | `GET /api/listings/mine` | Private | Own listings |
| Listings | `GET /api/listings/:id` | Public | Listing details & related |
| Listings | `POST /api/listings` | Private | Create listing (multipart images) |
| Listings | `PUT /api/listings/:id` | Owner/Admin | Update listing |
| Listings | `DELETE /api/listings/:id` | Owner/Admin | Delete/soft-remove listing |
| Requests | `POST /api/requests` | Private | Send barter request |
| Requests | `GET /api/requests/incoming` | Private | List incoming requests |
| Requests | `GET /api/requests/outgoing` | Private | List outgoing requests |
| Requests | `PATCH /api/requests/:id/status` | Sender/Receiver | Accept, reject, or cancel |
| Trades | `GET /api/trades` | Private | List user trades |
| Trades | `GET /api/trades/:id` | Participant/Admin | Trade details & reviews |
| Trades | `PATCH /api/trades/:id/details` | Participant | Update meetup/agreed notes |
| Trades | `POST /api/trades/:id/confirm-complete` | Participant | Confirm completion (dual-party) |
| Trades | `POST /api/trades/:id/cancel` | Participant | Cancel & restore listings |
| Chat | `GET /api/conversations` | Private | List conversations |
| Chat | `POST /api/conversations` | Participant | Get/create conversation |
| Chat | `GET /api/conversations/:id/messages` | Participant | Message history |
| Chat | `POST /api/conversations/:id/messages` | Participant | Send message |
| Notifications | `GET /api/notifications` | Private | List notifications & unread count |
| Notifications | `PATCH /api/notifications/:id/read` | Private | Mark one read |
| Notifications | `PATCH /api/notifications/read-all` | Private | Mark all read |
| Favourites | `GET /api/favourites` | Private | Saved listings |
| Favourites | `POST /api/favourites/:listingId` | Private | Toggle favourite |
| Reviews | `POST /api/reviews` | Participant | Review completed trade |
| Reviews | `GET /api/reviews/user/:userId` | Public | Visible reviews for user |
| Reports | `POST /api/reports` | Private | Report listing, user, or review |
| Admin | `GET /api/admin/stats` | Admin | Real DB-backed stats |
| Admin | `GET/PATCH /api/admin/users...` | Admin | Manage/suspend users |
| Admin | `GET/PATCH /api/admin/listings...` | Admin | Moderate listings |
| Admin | `GET /api/admin/trades` | Admin | Monitor trades |
| Admin | `GET/PATCH /api/admin/reports...` | Admin | Resolve reports |
| Admin | `GET/PATCH /api/admin/reviews...` | Admin | Hide/restore reviews |

---

## Local Setup

### 1. Clone and install dependencies
```bash
git clone <your-repo-url>
cd barter-social

cd server
npm install

cd ../client
npm install
```

### 2. Configure environment variables
Copy `.env.example` into `server/.env` and `client/.env`:
- **Backend (`server/.env`)**: set `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=http://localhost:5173`, and optional Cloudinary credentials.
- **Frontend (`client/.env`)**: set `VITE_API_URL=http://localhost:5000/api` and `VITE_SOCKET_URL=http://localhost:5000`.

### 3. Run in development
In terminal 1:
```bash
cd server
npm run dev
```
In terminal 2:
```bash
cd client
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Bootstrap the first Admin account
See [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md).

---

## Testing & Production Build

```bash
# Run backend API integration tests (uses in-memory MongoDB)
cd server
npm test

# Build frontend for production
cd ../client
npm run build
```

---

## Production Deployment

1. **Database — MongoDB Atlas**
   - Create a free M0 cluster, create a database user, allow network access (`0.0.0.0/0` for Render or specific IPs), and copy the connection string into `MONGODB_URI`.
2. **Image Storage — Cloudinary**
   - Create a free Cloudinary account and copy `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
3. **Backend — Render**
   - Deploy the `server/` directory as a Node Web Service (or use the included `render.yaml`).
   - Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, and Cloudinary keys.
   - Verify `https://<your-render-url>/api/health` returns `database: "connected"`.
4. **Frontend — Vercel**
   - Import the repo with Root Directory set to `client`.
   - Set `VITE_API_URL=https://<your-render-url>/api` and `VITE_SOCKET_URL=https://<your-render-url>`.
   - `client/vercel.json` handles SPA routing fallback automatically.

---

## Documentation

- [User Onboarding Guide](docs/USER_GUIDE.md)
- [Administrator Guide](docs/ADMIN_GUIDE.md)
