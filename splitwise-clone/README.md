# 💰 SplitEase — Full-Featured Expense Management App

> A production-ready Splitwise-like application built with MERN stack, real-time features, and a polished UI.

![Tech Stack](https://img.shields.io/badge/Stack-MERN-6366f1)
![License](https://img.shields.io/badge/License-MIT-green)

---

## ✨ Features

### Core
- 🔐 **Auth System** — JWT + refresh tokens, bcrypt, forgot password flow
- 👥 **Group Management** — Create, join, leave, delete groups with roles (admin/member)
- 💸 **Expense Tracking** — Equal, unequal, percentage, or exact splits
- 🧮 **Smart Settlements** — Debt simplification algorithm minimizes total transactions
- 💬 **Real-time Chat** — Typing indicators, online presence, message history
- 📊 **Analytics Dashboard** — Recharts-powered monthly trends + category breakdown
- 👋 **Friend System** — Send/accept/reject friend requests

### Technical
- ⚡ Real-time with Socket.io
- 🔒 Helmet, rate limiting, mongo sanitize
- 🖼️ Cloudinary image uploads
- 📧 Email via Nodemailer (password reset)
- 🌙 Dark/Light mode
- 📱 Fully responsive

---

## 🏗️ Project Structure

```
splitease/
├── server/                    # Express + Node.js backend
│   ├── controllers/           # Business logic
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── groupController.js
│   │   ├── expenseController.js
│   │   ├── settlementController.js
│   │   ├── messageController.js
│   │   └── friendController.js
│   ├── models/                # Mongoose schemas
│   │   ├── User.js
│   │   ├── Group.js
│   │   ├── Expense.js
│   │   ├── Settlement.js
│   │   └── Message.js
│   ├── routes/                # Express routes
│   ├── middleware/            # Auth, error handling, validation
│   ├── config/                # Cloudinary, Socket.io setup
│   ├── utils/                 # Balance calculator, email, seed
│   └── server.js
│
└── client/                    # React + Vite frontend
    └── src/
        ├── components/
        │   ├── layout/        # AppLayout with sidebar
        │   ├── expense/       # AddExpenseModal, ExpenseList
        │   ├── group/         # CreateGroupModal, BalanceSummary, GroupSettings
        │   └── chat/          # GroupChat with real-time
        ├── pages/             # Route-level components
        ├── store/             # Zustand stores (auth + app)
        ├── services/          # Axios API + Socket.io service
        └── hooks/             # useSocket hook
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### 1. Clone & Install

```bash
git clone https://github.com/yourname/splitease.git
cd splitease
npm run install:all
```

### 2. Configure Environment

```bash
# Server
cd server
cp .env.example .env
# Edit .env with your values

# Client  
cd ../client
cp .env.example .env
```

### 3. Seed Database (Optional)

```bash
cd server
npm run seed
```

Creates 4 test users + 2 groups with sample expenses:
- `alice@splitease.dev` / `password123`
- `bob@splitease.dev` / `password123`
- `charlie@splitease.dev` / `password123`
- `diana@splitease.dev` / `password123`

### 4. Start Development

```bash
# From root (starts both client + server)
npm run dev

# Or separately:
cd server && npm run dev    # http://localhost:5000
cd client && npm run dev    # http://localhost:5173
```

---

## 📡 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/forgot-password` | Send reset email |
| PUT | `/api/auth/reset-password/:token` | Reset password |

### Groups
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/groups` | Get user's groups |
| POST | `/api/groups` | Create group |
| GET | `/api/groups/:id` | Get group details |
| PUT | `/api/groups/:id` | Update group (admin) |
| DELETE | `/api/groups/:id` | Delete group (creator) |
| POST | `/api/groups/:id/members` | Add members |
| DELETE | `/api/groups/:id/members/:userId` | Remove member |
| POST | `/api/groups/:id/leave` | Leave group |
| GET | `/api/groups/:id/analytics` | Group analytics |

### Expenses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/expenses/group/:id` | Group expenses |
| GET | `/api/expenses/group/:id/balances` | Group balances |
| GET | `/api/expenses/my-balances` | User's total balances |
| POST | `/api/expenses` | Add expense |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |

### Settlements
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/settlements` | Record settlement |
| GET | `/api/settlements/my` | User's settlements |
| GET | `/api/settlements/group/:id` | Group settlements |
| GET | `/api/settlements/group/:id/suggestions` | Smart suggestions |

### Friends
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/friends` | Get friends |
| GET | `/api/friends/requests` | Pending requests |
| POST | `/api/friends/request/:userId` | Send request |
| PUT | `/api/friends/accept/:userId` | Accept request |
| PUT | `/api/friends/reject/:userId` | Reject request |
| DELETE | `/api/friends/:userId` | Remove friend |

---

## 🔌 Socket.io Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `group:join` | `groupId` | Join group room |
| `group:leave` | `groupId` | Leave group room |
| `typing:start` | `{ groupId }` | User started typing |
| `typing:stop` | `{ groupId }` | User stopped typing |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `message:new` | Message object | New chat message |
| `expense:new` | Expense object | New expense added |
| `expense:updated` | Expense object | Expense updated |
| `expense:deleted` | `{ id }` | Expense deleted |
| `settlement:new` | Settlement object | Settlement recorded |
| `settlement:received` | Settlement object | You received a settlement |
| `typing:start` | `{ userId, userName, groupId }` | Someone is typing |
| `typing:stop` | `{ userId, groupId }` | Stopped typing |
| `user:online` | `{ userId }` | User went online |
| `user:offline` | `{ userId }` | User went offline |
| `friend:request` | `{ from }` | Friend request received |
| `group:new` | Group object | Added to new group |

---

## 🧮 Balance Algorithm

The debt simplification uses a greedy algorithm:

1. Calculate net balance for each user (positive = owed, negative = owes)
2. Separate into creditors and debtors
3. Greedily match debtors with creditors to minimize transactions
4. Result: optimal number of payments to settle all debts

```
Example:
  Alice paid $90 (others owe her $60)
  Bob paid $30 (owes $30)  
  Charlie paid $0 (owes $60)

  Simple: Charlie → Alice $60, Bob → Alice $30
  (vs naive 3+ transactions)
```

---

## 🚀 Deployment

### Backend (Railway/Render)
1. Set all environment variables
2. `NODE_ENV=production`
3. Update `MONGO_URI` to your Atlas URI
4. Update `CLIENT_URL` to your frontend domain

### Frontend (Vercel/Netlify)
1. `npm run build` in `/client`
2. Deploy the `dist` folder
3. Set `VITE_API_URL` to your backend URL

---

## 🔒 Security Features

- ✅ JWT with short-lived access tokens (15m) + refresh tokens (7d)
- ✅ bcrypt password hashing (12 rounds)
- ✅ Helmet security headers
- ✅ Rate limiting (100 req/15min general, 10/15min for auth)
- ✅ MongoDB query sanitization
- ✅ Input validation (express-validator)
- ✅ CORS configured per-domain
- ✅ HTTP-only cookies for refresh tokens

---

## 📦 Tech Stack

**Backend**: Node.js, Express, MongoDB/Mongoose, Socket.io, JWT, bcryptjs, Multer (local disk storage)  
**Frontend**: React 18, Vite, Tailwind CSS, Framer Motion, Zustand, React Hook Form, Recharts, Socket.io-client  
**Tools**: concurrently, nodemon, express-rate-limit, helmet

---

*Built as a production-grade application. Not a college project.*
