<div align="center">

# 🎓 UniSwap — Campus Peer-to-Peer Marketplace

**A full-stack university student marketplace powered by AI-assisted listing creation, smart filtering, and campus-safe exchange workflows.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://uniswap-eight-gray.vercel.app)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Gemini AI](https://img.shields.io/badge/Google-Gemini_AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)

</div>

---

## 📖 Overview

**UniSwap** is a dedicated peer-to-peer marketplace built specifically for university students to buy, sell, and exchange academic essentials—such as textbooks, engineering tools, calculators, lab coats, and electronics—within a trusted campus community.

Instead of filling out tedious forms manually, sellers simply upload product photos and let **Google Gemini Vision AI** automatically detect the item, generate a structured title and description, suggest a fair price in EGP, and classify the listing into the right category.

🌐 **Live Application:** [https://uniswap-eight-gray.vercel.app](https://uniswap-eight-gray.vercel.app)

---

## ✨ Key Features

### 🤖 AI-Powered Listing Creation ("Photos First — AI Writes the Rest")
* **Automated Product Recognition:** Upload up to 4 item photos; Gemini AI analyzes visual details (book editions, brands, condition) and auto-fills the title, description, brand, category, and estimated price.
* **Live Preview:** Real-time card preview showing how the listing will appear to buyers before publishing.
* **Flexible Listing Types:** Supports **For Sale**, **Exchange**, or **Sale / Exchange** options alongside preferred campus meeting spots and contact channels (In-app chat, Phone, WhatsApp).

### 🔍 Smart Marketplace Discovery & Filtering
* **Multi-Criteria Filtering:** Filter listings by category, condition (`New`, `Used`), listing type, price range (EGP), faculty, and department.
* **Dynamic Sorting & Search:** Search across titles, descriptions, and brands, and sort results by newest arrivals or price.
* **Wishlist & Favorites:** Save items to a personal favorites list with real-time counter synchronization.

### 💬 Campus-Safe Interaction & Offers
* **Item Requests Board:** Students can post requests for specific books or tools they are looking for so other students can respond.
* **Offers & Negotiations:** Integrated offer system and conversation threads between buyers and sellers to coordinate safe on-campus handoffs.
* **Bilingual Support (AR / EN):** Full localization supporting both English and Arabic interfaces.

### 🛡️ Trust, Moderation & Admin Dashboard
* **Student Profile & Verification:** Dedicated user dashboards to manage active listings, mark items as sold, edit profiles, and track seller ratings.
* **Admin & Reporting System:** Built-in reporting workflows and admin moderation tools to review listings and keep the marketplace safe.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, React Router, Axios, CSS Modules / Custom Styling, i18n (`ar` / `en`) |
| **Backend** | Node.js, Express.js, TypeScript, JWT Authentication, Multer |
| **Database** | MongoDB Atlas, Mongoose ODM |
| **AI Integration** | Google GenAI SDK (`@google/genai`) — Gemini Vision Multimodal Analysis |
| **Deployment** | Vercel (Monorepo Serverless Functions + Static Vite Build) |

---

## 🏗️ Project Architecture

```text
UniSwap/
├── client/                     # React + Vite TypeScript Frontend
│   ├── src/
│   │   ├── components/         # Reusable UI cards, navbar, modals, filters
│   │   ├── context/            # AuthContext & global state providers
│   │   ├── locales/            # Arabic (ar.json) & English (en.json) translations
│   │   ├── pages/              # Home, Browse, Add/Edit Item, Product Details, Profile, Requests
│   │   ├── routes/             # Protected & public route guards
│   │   └── services/           # Axios API clients
│   └── package.json
│
├── server/                     # Express + TypeScript Backend
│   ├── src/
│   │   ├── config/             # Database & environment configuration
│   │   ├── controllers/        # Business logic (AI, Listings, Auth, Offers, Admin)
│   │   ├── middlewares/        # Auth guards, error handling, 404 handler
│   │   ├── models/             # Mongoose schemas (User, Listing, Category, Offer, Request)
│   │   ├── routes/             # RESTful API endpoints (/api/*, /listings, /favorites)
│   │   ├── services/           # Gemini AI image analysis service with retry logic
│   │   ├── app.ts              # Express app setup & route mounting
│   │   └── server.ts           # Entry point & serverless export
│   ├── tsconfig.json
│   └── package.json
│
└── vercel.json                 # Vercel monorepo routing & build configuration
