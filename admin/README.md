# Parfumi Admin (web dashboard)

Web version of the admin side of the mobile app, with the same dark glass look.

Sections:
- **Products**: search, filter (All / Visible / Hidden), add a fragrance, edit it, hide or show it, add a new brand from the form.
- **Orders**: 3 phases like the app. To review (Accept / Reject), To ship (Mark as shipped / Reject), History (shipped, delivered, rejected, cancelled). A shipped order waits for the customer to confirm delivery in the app. Refreshes every 15 s. Click a card for full details.
- **Customers**: search, contact info, addresses, order history, deactivate / reactivate.
- **Account**: your info, store numbers, edit name and phone, change password, sign out.

Only accounts with the `admin` role can sign in. The backend enforces the role on every request.

## Run it

1. Start the backend: `cd backend && npm start` (port 5000).
2. Start the dashboard (no `npm install` needed, Node 18+):

```bash
cd admin
npm start
```

3. Open http://localhost:3000 and sign in with your admin account (`npm run seed:admin` in `backend/` creates the first one).

`server.js` serves the page and forwards `/api` to the backend, so you do not need to change CORS.

Options (environment variables):
- `PORT` : dashboard port (default `3000`)
- `API_URL` : backend address (default `http://localhost:5000`)

Example: `API_URL=http://192.168.1.20:5000 PORT=8080 npm start`

## Files

- `server.js` : tiny static server + `/api` proxy (no dependencies)
- `public/index.html`, `public/styles.css`, `public/app.js` : the dashboard
- `public/assets/` : the same background photos as the mobile app

No backend change was needed: the dashboard uses the existing `/api/admin/*`, `/api/products`, `/api/brands` and `/api/users/me` routes.
