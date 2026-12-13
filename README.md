### 🏆 **Contest Tracker**
A **MERN-based web app** to track **upcoming, live and past coding contests** from **LeetCode, Codeforces, and CodeChef**, with YouTube solution videos for past contests.

**Live:** https://contesttrackerapp.vercel.app

[Contest Tracker Preview](https://drive.google.com/file/d/1-qM4tJJw2JdTx35BBxZwdH8eMOhLSF4y/view?usp=drive_link)

---

## 🚀 **Features**
✅ **Upcoming, Live & Past Contests** – Contests from LeetCode, Codeforces, and CodeChef, with a Live badge and "starts in / ends in" times.
✅ **Today's Contests** – Everything starting or still running today.
✅ **Bookmark Contests** – Save contests for later (stored in your browser).
✅ **YouTube Solutions** – Solution videos are matched to past contests automatically every 6 hours; users can also submit a YouTube link for contests without one.
✅ **12 Months of History** – Past contests from the last year, filterable by platform.
✅ **Dark Mode** – Light, dark, or follow the system theme.
✅ **Resilient API** – Keeps serving contests from memory if MongoDB is unavailable.

---

## 🛠️ **Tech Stack**
- **Frontend**: React, Vite, TailwindCSS, React Router
- **Backend**: Node.js, Express.js, MongoDB (Mongoose), node-cron
- **API Integration**: Codeforces API, LeetCode GraphQL, CodeChef API, YouTube Data API
- **Testing**: Jest + Supertest (backend), Vitest + Testing Library (frontend), Selenium
- **Deployment**: Render (backend), Vercel (frontend)

---

## 🚀 Installation & Setup

### Backend Setup
```sh
cd backend
cp .env.example .env   # then fill in the values below
npm install
npm run dev
```

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `YOUTUBE_API_KEY` | YouTube Data API key, used to match solution videos |
| `PORT` | Port to listen on (default `5000`) |
| `SERVER_URL` | Public URL of the backend, pinged every 14 minutes to keep the free Render instance awake |

### Frontend Setup
```sh
cd frontend
npm install
npm run dev
```

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL including `/api` (defaults to the hosted backend). Use `http://localhost:5000/api` for local development. |

### Running the App
Start the backend, then the frontend. By default:
```
Frontend: http://localhost:5173
Backend:  http://localhost:5000
```

### Tests
```sh
cd backend && npm test    # API, fetchers, solution matching
cd frontend && npm test   # components and helpers
```

## 🔌 API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/contests?platform=&past=` | List contests (`past=true` for finished, `past=false` for upcoming and live) |
| GET | `/api/contests/today` | Contests starting today (server time) |
| GET | `/api/contests/fetch` | Refresh contests from the platforms (at most once every 10 minutes) |
| POST | `/api/contests/solution/:id` | Add a YouTube solution link to a contest that doesn't have one |
| GET | `/api/health` | Health check, including database status |

## 📂 Folder Structure
```
contest-tracker/
│-- frontend/    # React frontend (Vite + TailwindCSS)
│-- backend/     # Node.js + Express backend with MongoDB
│-- README.md    # Project documentation
```

🔥 **Happy Coding! 🚀**
