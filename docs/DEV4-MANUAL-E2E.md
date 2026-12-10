# Dev 4 — Manual E2E scenarios

Use two student accounts (User A = requester, User B = offerer) with approved listings for B in the same category as A's request.

| # | Steps | Expected |
|---|--------|----------|
| 1 | User A: POST `/api/requests` or UI `/requests/new` | Request on `/requests`, status Open |
| 2 | User B: open detail, **I have this** + listing | Offer pending, navigate to chat |
| 3 | B sends message (socket) | A sees message without full page reload |
| 4 | A accepts offer | Request Fulfilled; offer accepted |
| 5 | A PATCH another user's request | 403/404 |
| 6 | Logged-out `/requests/new` | Redirect to `/login` |

**Run locally**

- `cd server && npm run dev` (port 5000)
- `cd client && npm run dev` (Vite default 5173; set `VITE_API_BASE_URL=http://localhost:5000`)
- Ensure `CLIENT_URL` in server `.env` matches the Vite origin for Socket.IO CORS