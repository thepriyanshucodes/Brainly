# 🧠 Brainly — Personal Second Brain & Knowledge Management Dashboard

Brainly is a high-performance full-stack web application built to collect, organize, and search all your digital resources—YouTube videos, Twitter/X posts, Instagram media, documents, and web links—in one unified dashboard.

---

## ⚡ Key Features

* **Multi-Format Content Curation:** Save YouTube videos (with custom video facade previews), tweets, Instagram posts, and documents with platform-tailored cards.
* **Hybrid Vector & Keyword Search:** Search across saved items using PostgreSQL `pgvector` semantic similarity combined with `ILIKE` keyword boosting.
* **Privacy & Sharing Controls:** Toggle items between `Public` and `Private` states with instant UI state synchronization.
* **Tagging System:** Categorize links with custom tags and filter saved resources dynamically.

---

## 🛠️ Tech Stack

**Frontend**
* React 19 + TypeScript
* Vite (with Babel React Compiler & Rolldown optimization)
* Tailwind CSS
* Framer Motion & Lucide Icons
* React Router v7

**Backend & Database**
* Node.js & Express
* PostgreSQL with `pgvector` extension
* Cookie-based Session Authentication

---

### Prerequisites
* Node.js (v18 or higher)
* PostgreSQL database with `pgvector` extension enabled

---

## 🔑 Environment Variables

Create a `.env` file inside the `backend` directory with the following keys:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/brainly_db
GEMINI_API_KEY=your_gemini_api_key_here
JWT_SECRET=your_jwt_secret_here
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_email_app_password

---

## 🚀 Getting Started


### 1. Clone the repository
```bash
git clone https://github.com/thepriyanshucodes/Brainly.git
cd Brainly

Start Backend

cd backend
npm install
npm run dev

Start Frontend

cd /frontend
npm install
npm run dev

🌐 Live Deployment
The production app is live at: https://brainly-snowy.vercel.app
