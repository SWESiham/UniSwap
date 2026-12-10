# Dev 4 — Requests & Chat: Implementation Plan

**Project:** UniSwap (DEPI Graduation)  
**Owner:** Dev 4 — Requests & Chat (`feature/communication`)  
**Audience:** Implementer (separate session), full-stack end-to-end  
**Source of truth:** `UniSwap_Project_Documentation.pdf` (root copy), `docs/UniSwap_Project_Documentation_extracted.txt`, `docs/figma_imgs/`, codebase on `main`

---

## 1. Executive summary

Deliver an **MVP** for **student requests**, **“I have this” offers**, and **real-time chat** (Socket.IO), aligned with existing Express + Mongoose + React + Vite patterns. The feature must be **shippable on `feature/communication`** with **no refactors or functional changes** to Dev 1–3 or Dev 5 areas except explicitly whitelisted integration hooks.

**Branch:** `feature/communication` from latest `main`  
**Merge target:** `main` via Pull Request after self-test and checklist below

---

## 2. Non-negotiable constraints

### 2.1 Consistency with codebase

| Layer | Convention to follow |
|--------|----------------------|
| **Server structure** | `models/` → `validators/` (zod) → `services/` → `controllers/` → `routes/`; register routes in `app.ts` only |
| **Auth** | `authenticate` from `auth.middleware.ts`; ownership checks in **services**, not only UI |
| **Errors** | Throw `{ status, message }` or use existing `ApiError`; `errorHandler` returns `{ error: message }` |
| **Client structure** | Pages under `client/src/pages/…`, colocated `*.css`; API wrappers in `client/src/services/*.api.ts`; shared types in `client/src/types/index.ts` |
| **HTTP client** | `api` from `client/src/services/api.ts` + `VITE_API_BASE_URL`; Bearer token via interceptor |
| **UI** | Match marketplace patterns (`Browse`, `ProductDetails`, `Navbar.css`): Lucide icons, section headings, glass/dark tokens, loading/error/empty states |
| **i18n** | Add keys to `client/src/locales/en.json` and `ar.json` (navbar already has `requests` / `chat`) |
| **Routing** | Register routes in `client/src/routes/AppRoutes.tsx` inside `MainLayout` where appropriate |

### 2.2 Do not touch other devs’ work

**Forbidden (unless explicit exception below):**

- `client/src/pages/admin/**`, `AdminLayout`, `admin.api.ts`
- `client/src/pages/listings/**` (Add Item, AI, Product Details logic) — **read-only** for listing pickers
- `client/src/pages/marketplace/Browse.tsx` / marketplace APIs — no behavior changes
- `server/src/routes/admin.routes.ts`, `services/admin.service.ts`, report/listing/marketplace/favorite **logic** refactors
- Auth registration/login flows, JWT utils, role middleware semantics

**Whitelisted minimal edits (integration only, smallest diff):**

| File | Allowed change |
|------|----------------|
| `server/src/app.ts` | `app.use` for new Dev 4 route modules only |
| `server/src/server.ts` | HTTP server + Socket.IO bootstrap (no change to DB connect pattern) |
| `server/src/services/request.service.ts` | Fix existing Dev 4 stub (`requester` → `user`) — **Dev 4 owned** |
| `server/src/controllers/request.controller.ts` | Dev 4 owned |
| `server/src/routes/request.routes.ts` | Dev 4 owned |
| `server/src/models/Request.ts`, `Offer.ts` | Dev 4 owned (avoid breaking fields other teams rely on) |
| `client/src/routes/AppRoutes.tsx` | Add Dev 4 routes only |
| `client/src/components/Navbar.tsx` | Wire `/requests`, `/chat` badges/counts only — no layout redesign |
| `client/src/types/index.ts` | **Append** Dev 4 types only |

**Avoid** `dashboard.controller.ts` / `user.routes.ts` if possible: implement **`GET /api/requests/me`** and **`GET /api/conversations/me/summary`** instead of changing Dev 1’s `501` handler. If product owner requires dashboard counts, limit to replacing `requests: null` / `chats: null` with real counts — no other dashboard logic.

**Do not** rewrite `Home.tsx` mock requests for MVP unless time permits; optional stretch goal.

---

## 3. MVP scope

### 3.1 In scope (must ship)

1. **Requests board** — list open requests, search, filter by category, “Post a request”
2. **Create / edit / delete** own requests while `status === "open"`
3. **Request details** — budget, date, requester, status badge, faculty (if set)
4. **Matching banner** — “N of your listings match this request” (see §5.4)
5. **Offers** — list on request detail; **I have this** → pick own approved active listing → create offer
6. **Offer actions** — requester **accept** / **decline**; accept → offer `accepted`, others on same request `declined`, request → `fulfilled`
7. **Conversations & messages** — REST + **Socket.IO** for new messages
8. **Messages list** + **chat thread** — product card on thread (listing from offer), safety banner, quick replies (static strings → send as message)
9. **My requests** page (authenticated) — pagination like other “my” lists
10. **Navbar** — chat unread badge (sum of conversation unread)

### 3.2 Out of scope (do not block MVP)

- Exchange proposal (FR-18 optional)
- Full notifications center (`Notification` model persistence) — unread via conversations is enough
- Request image upload (`images[]` on model — leave unused in MVP)
- Email notifications
- Admin moderation of requests
- OCR / changes to PDF in `Documents/`

### 3.3 Known codebase debt (fix only in Dev 4 files)

- `request.service.ts` uses field `requester`; `Request` schema uses **`user`**. All queries/creates must use **`user`**.
- Category populate: use `name` (see `Category` model), not `nameEn`.
- Duplicate `app.use` for reports in `app.ts` — **do not fix** (not Dev 4).

---

## 4. Architecture overview

```
[React Pages] → *.api.ts → REST /api/requests|offers|conversations
                              ↓
                    controllers → services → Mongoose models
                              ↓
[Chat UI] ──socket.io-client──→ Socket.IO (JWT auth) → Message service
```

**Real-time:** Socket.IO is required per project docs. REST remains source of truth for history and pagination; socket delivers `message:new` and `conversation:updated`.

---

## 5. Data model specification

### 5.1 Request (existing — align usage)

File: `server/src/models/Request.ts`

- Owner: `user` (ObjectId → User)
- Fields used in MVP: `title`, `description`, `category`, `budget?`, `faculty?`, `status`, `offersCount`
- Status: `open` | `fulfilled` | `closed` — MVP uses `open` and `fulfilled` only (delete or `closed` on cancel optional)

**Service rule:** increment/decrement `offersCount` when offers are created/removed (optional but recommended for UI).

### 5.2 Offer (existing — align usage)

File: `server/src/models/Offer.ts`

- `request`, `offerer`, `requester`, `listing` (required)
- `message?` (optional intro, max 500)
- `conversation?` (set when offer created)
- `status`: `pending` | `accepted` | `declined` | `cancelled`
- Unique index: `(request, offerer, listing)` — handle duplicate with 409

### 5.3 Conversation (new)

File: `server/src/models/Conversation.ts`

Suggested shape (match team patterns):

```ts
participants: [ObjectId, ObjectId]  // exactly 2 users, sorted ids for dedup optional
request: ObjectId  // ref Request
listing: ObjectId  // ref Listing
offer: ObjectId    // ref Offer
lastMessageText?: string
lastMessageAt?: Date
unreadCounts: [{ user: ObjectId, count: Number }]  // default 0
```

Index: `participants` + `offer` or unique on `offer`.

### 5.4 Message (new)

File: `server/src/models/Message.ts`

```ts
conversation: ObjectId
sender: ObjectId
body: string  // trim, max 2000
readBy: [ObjectId]  // MVP: mark read when user opens thread
```

Index: `{ conversation: 1, createdAt: -1 }`

### 5.5 Matching listings (logic, not new model)

For `GET /api/requests/:id/matching-listings` (authenticated):

- Listing.seller = current user
- `approvalStatus === "approved"`, `status === "active"`, `isSold === false`
- `listing.category === request.category`
- Optional: `listing.price <= request.budget` when budget is set

Return `{ count, listings: [...] }` (cap listings at e.g. 10 for UI).

---

## 6. REST API specification

Base prefix: **`/api`** (consistent with `request.routes` today).

### 6.1 Requests

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/requests` | Yes | Public open requests; query: `search`, `category` |
| GET | `/requests/me` | Yes | Current user’s requests; query: `page`, `limit`, optional `status` |
| GET | `/requests/:id` | Yes | Detail + populated `user`, `category` |
| POST | `/requests` | Yes | Create |
| PATCH | `/requests/:id` | Yes | Update own, only if `open` |
| DELETE | `/requests/:id` | Yes | Delete own (or soft `closed`) |
| GET | `/requests/:id/matching-listings` | Yes | Matching seller listings for banner |

**Validator** `server/src/validators/request.validator.ts` (zod `.strict()`):

- Create: `title` 3–120, `description` 10–2000, `category` ObjectId string, `budget` optional ≥0, `faculty` optional max 100

**Response shape** (align with existing controllers): `{ message?, request }` or `{ requests, count }`.

### 6.2 Offers

New module: `offer.routes.ts` → `/api/offers` or nested under requests (prefer nested for clarity):

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/requests/:requestId/offers` | Yes | Request owner sees all; offerer sees own only (or 403 for others) |
| POST | `/requests/:requestId/offers` | Yes | Body: `{ listingId, message? }`; cannot offer on own request |
| PATCH | `/offers/:id/accept` | Yes | Requester only; transaction: accept one, decline others, request `fulfilled` |
| PATCH | `/offers/:id/decline` | Yes | Requester only |

Register nested routes under `request.routes.ts` or separate file mounted in `app.ts`.

### 6.3 Conversations & messages

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/conversations` | Yes | Inbox list, sorted by `lastMessageAt` desc |
| GET | `/conversations/summary` | Yes | `{ totalUnread }` for navbar |
| GET | `/conversations/:id` | Yes | Participant check |
| GET | `/conversations/:id/messages` | Yes | Pagination `page`, `limit` (max 50) |
| POST | `/conversations/:id/messages` | Yes | Body `{ body }` — also used as fallback if socket fails |
| PATCH | `/conversations/:id/read` | Yes | Reset unread for current user |

### 6.4 Listing picker (no new endpoint required)

Use existing **`GET /api/listings/user/:id`** (seller) with client-side filter for approved/active, or add query only if missing — **prefer client filter** to avoid touching listing controller.

---

## 7. Socket.IO specification

### 7.1 Server setup

- Change `server.ts` to create `http.createServer(app)` and `new Server(http, { cors: { origin: client URL } })`
- New file: `server/src/socket/index.ts` (or `socket.ts`)

### 7.2 Authentication

- Client connects with `auth: { token: localStorage.getItem('token') }`
- Server verifies JWT same as `verifyToken` in `utils/jwt.ts`
- Reject connection if invalid

### 7.3 Events (namespaced per conversation)

| Event | Direction | Payload |
|-------|-----------|---------|
| `conversation:join` | C→S | `{ conversationId }` — verify participant |
| `message:send` | C→S | `{ conversationId, body }` |
| `message:new` | S→room | Full message object |
| `conversation:updated` | S→user rooms | Inbox metadata (last message, unread) |

Room name: `conversation:${id}`.

**Persistence:** `message:send` handler calls same service as REST POST message.

---

## 8. Frontend specification

### 8.1 New pages (create folders)

| Route | Component path | Figma reference |
|-------|----------------|-----------------|
| `/requests` | `pages/requests/RequestsBoard.tsx` + `.css` | `Screenshot …123349.png` |
| `/requests/new` | `pages/requests/RequestForm.tsx` | `…123420.png` |
| `/requests/:id/edit` | same `RequestForm.tsx` | same |
| `/requests/:id` | `pages/requests/RequestDetails.tsx` | `…123522.png`, `…093521.png` |
| `/requests/mine` | `pages/requests/MyRequests.tsx` | (dashboard doc) |
| `/chat` | `pages/chat/MessagesList.tsx` | `…123625.png` |
| `/chat/:conversationId` | `pages/chat/ChatThread.tsx` | `…123646.png` |

Use `MainLayout` wrapper in `AppRoutes.tsx` (same as `/browse`).

### 8.2 New services

- `client/src/services/requests.api.ts`
- `client/src/services/offers.api.ts`
- `client/src/services/conversations.api.ts`

### 8.3 New hooks (optional but clean)

- `client/src/hooks/useChatSocket.ts` — connect/disconnect with auth, subscribe to active conversation

### 8.4 UI behaviors

- **Requests board:** debounced search; category dropdown from `getCategories()` (`categories.api.ts`)
- **Request form:** redirect to detail on success; toast “Your request is live” (match Figma)
- **Request details:** Offers section; **I have this** opens modal listing seller’s eligible listings; on submit → navigate to chat
- **Chat:** left list / right thread on desktop; stacked on mobile; quick reply buttons prefill/send message
- **Safety banner:** static copy from Figma (i18n)
- **Auth gates:** redirect to `/login` if unauthenticated (match `AddItem` behavior)

### 8.5 Navbar

- Link `/requests` already exists
- Link `/chat` exists — set badge from `GET /conversations/summary` on mount + after socket updates
- Do not implement notification bell backend

### 8.6 Types (`client/src/types/index.ts`)

Add interfaces: `StudentRequest`, `Offer`, `Conversation`, `ChatMessage` — mirror API populated fields.

---

## 9. Implementation phases (ordered)

### Phase A — Branch & server foundation (Day 1)

1. `git checkout main && git pull && git checkout -b feature/communication`
2. Fix `request.service.ts` / controller to use `user`
3. Add `request.validator.ts`; wire validation in controller
4. Complete requests routes per §6.1
5. Manual test with Postman/curl + JWT

**Commit:** `feat(requests): fix request CRUD and validation for Dev 4`

### Phase B — Models offers flow (Day 1–2)

1. Add `Conversation.ts`, `Message.ts`
2. `offer.service.ts`, `offer.controller.ts`, routes
3. Implement accept/decline transaction (mongoose session if available)
4. Matching-listings endpoint

**Commit:** `feat(offers): add I-have-this flow and offer actions`

### Phase C — Chat REST (Day 2)

1. `conversation.service.ts`, `message.service.ts`, controllers, routes
2. Register in `app.ts`
3. Postman: create offer → open conversation → POST messages

**Commit:** `feat(chat): add conversations and messages API`

### Phase D — Socket.IO (Day 2–3)

1. Refactor `server.ts` for HTTP + IO
2. Socket auth + handlers
3. Client hook + integrate in `ChatThread`

**Commit:** `feat(chat): wire Socket.IO for real-time messages`

### Phase E — Frontend requests (Day 3–4)

1. APIs + types + i18n keys
2. `RequestsBoard`, `RequestForm`, `RequestDetails`, `MyRequests`
3. `AppRoutes` registration

**Commit:** `feat(client): add requests UI per Figma`

### Phase F — Frontend chat (Day 4)

1. `MessagesList`, `ChatThread`
2. Navbar unread summary
3. Polish loading/empty/error states

**Commit:** `feat(client): add messages and chat UI`

### Phase G — Verification (Day 5)

1. End-to-end script (two users): request → offer → chat → accept
2. `npx tsc --noEmit` in `server` and `client`
3. Smoke RTL/i18n on one chat screen
4. PR description + test plan

**Commit:** `test(dev4): document manual E2E scenarios` (optional, or include in PR only)

---

## 10. Git workflow & commit guidelines

### 10.1 Workflow

1. Work only on `feature/communication`
2. Rebase or merge `main` before PR if team requires; no direct push to `main`
3. Open PR to `main` with title: `feat(communication): Requests, offers, and chat (Dev 4 MVP)`

### 10.2 Commit messages (match repo history)

Team uses short messages and some `feat(scope):` prefixes (see `aa884c0 feat(auth): …`).

**Format:**

```
feat(requests): <imperative summary>

Optional body: what and why in 1-2 lines.
```

**Scopes:** `requests`, `offers`, `chat`, `client`, `socket`  
Avoid vague messages like `New Updates` or `pull the latest changes`.

### 10.3 PR checklist (paste in description)

- [ ] Only Dev 4 files changed (+ whitelisted files)
- [ ] No edits to admin/marketplace/listing features
- [ ] Requests CRUD works with `user` field
- [ ] I have this → offer → conversation
- [ ] Real-time message without refresh
- [ ] Accept offer sets request `fulfilled`
- [ ] i18n EN/AR for new strings
- [ ] `tsc --noEmit` passes server + client

---

## 11. Testing & acceptance criteria

### 11.1 Manual E2E (required)

| # | Steps | Expected |
|---|--------|----------|
| 1 | User A creates request | Appears on `/requests`, status Open |
| 2 | User B opens detail, I have this + listing | Offer pending, chat opens |
| 3 | B sends message via socket | A sees message without reload |
| 4 | A accepts offer | Request Fulfilled; offer accepted |
| 5 | User A edits someone else’s request via API | 403/404 |
| 6 | Unauthenticated `/requests/new` | Redirect login |

### 11.2 API ownership tests

- Non-owner PATCH/DELETE request → 404 or 403
- Offer on own request → 400
- Non-participant GET conversation → 403
- Invalid category on create → 400

### 11.3 Automated (stretch)

- Add `server/scripts/test-dev4.cjs` mirroring `test-dev1.cjs` pattern — optional, not required for MVP

---

## 12. Environment & runbook

**Server:** `cd server && npm run dev` — port `5000`  
**Client:** `cd client && npm run dev` — port `3000` (verify `.env` `VITE_API_BASE_URL`)

**New env (document in `server/.env.example` only if added):**

- `CLIENT_URL` — likely already used for CORS/socket origin

Do not commit `.env`.

---

## 13. Risks & mitigations

| Risk | Mitigation |
|------|------------|
| Touching listing/auth code | Use existing listing GET; whitelist files |
| Socket CORS/proxy | Align origin with Vite URL; test locally |
| `requester` vs `user` bug | Phase A fix first |
| Duplicate conversations per offer | Unique index on `offer` |
| PR conflicts on `app.ts` | Small additive `app.use` block at end of Dev 4 routes |

---

## 14. Handoff for implementer session

1. Read this document and skim Figma folder `docs/figma_imgs/`
2. Create branch `feature/communication`
3. Execute Phases A → G in order
4. Do not expand scope without product owner approval
5. Deliver PR link + short demo notes (two test accounts)

**Reference extracts:** `docs/UniSwap_Project_Documentation_extracted.txt` — FR-12, FR-13, Dev 4 weekly plan (W2–W7).

---

*Document version: 1.0 — Dev 4 implementation handoff*