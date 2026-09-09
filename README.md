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

## 🚀 Getting Started

### Prerequisites
* Node.js (v18 or higher)
* PostgreSQL database with `pgvector` extension enabled

### 1. Clone the repository
```bash
git clone https://github.com/thepriyanshucodes/Brainly.git
cd Brainly