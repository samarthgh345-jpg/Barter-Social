# Barter Social — Administrator Guide

This guide explains how to securely create the first administrator account and operate the Admin Console.

## 1. Creating the first admin account (no hardcoded credentials)

Public registration always creates normal `user` accounts. To bootstrap the first administrator account:

1. Configure `server/.env` (or Render environment variables / shell) with:
   ```bash
   ADMIN_BOOTSTRAP_NAME="Platform Admin"
   ADMIN_BOOTSTRAP_EMAIL="your-admin-email@example.com"
   ADMIN_BOOTSTRAP_PASSWORD="A-Strong-Password-At-Least-12-Chars!"
   ```
2. Run the bootstrap script from the `server/` directory:
   ```bash
   npm run create-admin
   ```
3. **Important security step:** Remove `ADMIN_BOOTSTRAP_PASSWORD` from your `.env` or Render environment variables immediately after the script succeeds.

## 2. Accessing the Admin Console
1. Log in with your admin email and password.
2. You will be redirected to `/admin`, or click the dark **Admin** button in the top navigation bar.
3. Normal users are strictly denied access to both `/admin` UI routes and `/api/admin/*` endpoints (HTTP `403`).

## 3. Admin features
- **Overview & Reports (`/admin`)**: Real-time MongoDB-backed counts for total users, active/flagged listings, pending requests, completed trades, open reports, total reviews, and category breakdown.
- **User Management (`/admin/users`)**: Search accounts, view completed trade counts, and **suspend** or **reactivate** user accounts (with optional reason). Suspended users are immediately blocked from logging in and calling protected endpoints.
- **Listing Moderation (`/admin/listings`)**: Search listings, filter flagged items, clear false flags, remove policy-violating listings (notifies owner), or restore removed listings.
- **Trade Monitoring (`/admin/trades`)**: Inspect in-progress, completed, and cancelled trades along with both parties' confirmation status.
- **User Reports (`/admin/reports`)**: Review submitted reports against listings, users, or reviews, and mark them resolved or dismissed with admin notes.
- **Review Moderation (`/admin/reviews`)**: Hide or restore abusive reviews. User rating averages recalculate automatically.
