<div align="center">

<img src="https://img.shields.io/badge/AniCare-🐾-orange?style=for-the-badge" alt="AniCare" />

# 🐾 AniCare — Smart Pet Care Made Simple

**AI-powered pet care platform with personalised recommendations, training videos, a product shop, and a social reel feed — all in one place.**

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express)](https://expressjs.com)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3-38BDF8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![Zustand](https://img.shields.io/badge/Zustand-state-brown?style=flat-square)](https://zustand-demo.pmnd.rs)
[![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4-412991?style=flat-square&logo=openai)](https://openai.com)

[✨ Live Demo](https://ani-caree.onrender.com) · [🐛 Report Bug](../../issues) · [💡 Request Feature](../../issues)

</div>

---

## 📸 Preview

> *A modern pet care web app built for Indian pet owners — from AI chat to pet reels.*

```
🏠 Hero  →  🐶 Pet Profile  →  🧠 AI Recommendations  →  🛍️ Shop
→  🎬 Training Videos  →  🎥 Pet Reels  →  💬 AI Chatbot
```

---

## ✨ Features

### 🐶 Pet Profile
Create a detailed profile for your pet — name, breed, age, size. The entire app personalises itself around your pet once the profile is submitted.

### 🧠 AI-Powered Care Recommendations
After creating a profile, the backend calls OpenAI GPT-4 to generate personalised care tips across three categories:
- 🥩 **Nutrition** — breed and age-specific diet advice
- ✂️ **Grooming** — coat type and grooming frequency
- ❤️ **Health** — common breed health concerns and vet advice

### 🛍️ Product Shop with Cart
Browse 8+ curated pet products across Food & Treats, Toys, Health, and Grooming. Filter by category. Add to cart — the slide-in **cart drawer** lets you adjust quantities, remove items, and see your subtotal. Cart state persists via Zustand + localStorage.

### 🎬 Training Videos & Tutorials (Breed-Aware)
Training video section that **automatically updates** when a pet profile is created. Each breed has its own curated set of 4 YouTube tutorial videos. Click "Watch Now" to play them in an **in-app modal** — no tab switching. Covers 9 breeds + a default set:

| Breed | Breed | Breed |
|---|---|---|
| Labrador | Golden Retriever | German Shepherd |
| Beagle | Poodle | Husky |
| Bulldog | Shih Tzu | Persian Cat |

### 🎥 Pet Reels — Social Video Feed
An Instagram Reels-style vertical feed where pet owners can **upload and watch short pet videos**.
- Auto-play videos as they scroll into view (IntersectionObserver)
- Like any reel with a ❤️ button
- Upload your own reel with a caption and your name
- Videos stored server-side via Multer

### 💬 AI Pet Chatbot
A full-featured chat UI powered by OpenAI — ask anything about your pet's health, diet, training, or behaviour. The bot is aware of your pet's profile for contextual answers. Features typing indicator, message timestamps, and suggested starter questions.

### 🏢 Company Showcase
Highlights partner brands and trusted companies in the pet care industry.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite |
| **Styling** | Tailwind CSS, shadcn/ui |
| **State** | Zustand (cart), React Query (server state) |
| **Backend** | Node.js, Express |
| **AI** | OpenAI GPT-4 (chat + recommendations) |
| **File Uploads** | Multer (multipart, disk storage) |
| **Database** | PostgreSQL via node-postgres or local PGlite |
| **Deployment** | Render.com |

---

## 🚀 Getting Started

### Local development

Use Node.js 24 and npm. Run these commands from the repository root.

```bash
npm ci
npm run dev
```

Open `http://localhost:5000`. Set `PORT` to change the port. Export `OPENAI_API_KEY` on the server for live AI. Without a key or when generation fails, AniCare uses built-in advice.

### Storage and deployment

- Local development uses PGlite (embedded PostgreSQL) and applies the checked-in migrations automatically. Run one server per data directory. Products and training programs are seeded only when their tables are empty.
- Keep the private `.anicare` directory on persistent storage, or set `ANICARE_DATA_DIR` to a private persistent directory outside the client tree. Reel files need this storage even with a hosted database.
- For hosted PostgreSQL, use the provider’s standard PostgreSQL connection URI in `DATABASE_URL`, including required TLS settings. The app expects the public schema. Keep credentials out of Git and chat.
- Before deploying the dashboard, back up the database and test on a separate copy. Review `scripts/prepare-postgres.sql` and run `npm run db:prepare` once against the intended database from the repository root, or execute that SQL file in the provider’s SQL editor. It supports empty databases and the original AniCare schema. It adds missing tables and ownership fields without assigning old records to users. It checks required columns but does not reconcile unrelated schema differences.
- When both Supabase roles `anon` and `authenticated` exist, setup enables row-level security on the eight AniCare tables and revokes direct access from those roles and PUBLIC. Confirm that Render connects as the table owner or a role with BYPASSRLS and the required grants. Browser clients must use the Express API. Review any other integrations using those tables before applying this change.
- The hosted database upgrade is separate from startup. Use `npm ci && npm run build` and `npm start` on Render after preparation. The free web service filesystem is temporary, so move video files to durable storage before relying on reel retention.
- Guest access uses a 30-day HTTP-only cookie. Signed-in users can manage pets and public reels across devices. Older reels without an owner cannot be deleted through the app. Use HTTPS in production for secure cookies.
- Run `npm run build` followed by `npm start` from the project root. Include the migrations folder for embedded deployments.

### Accounts and Google sign-in

Open `/dashboard` to register with an email and a 12–128 character password. Passwords use salted scrypt. Signing out revokes the current 30-day session. Email ownership verification and password recovery are not implemented. Use a test address and a unique password for demos.

On a trusted browser, opt in at sign-in to transfer guest pets and reel ownership to the account. Guest chats are excluded. Adding or editing a pet makes it active for recommendations, training and chat. Deleting a pet removes its care tips. Reels are managed separately.

For Google sign-in, create a **Web application** OAuth client in Google Cloud. Add the exact site origin (scheme, hostname and port, without a path) to **Authorized JavaScript origins**. For local development use `http://localhost:5000`. Set the server environment variable `GOOGLE_CLIENT_ID` to the public client ID and restart. No Google client secret is required. The button stays hidden without a client ID. The server verifies Google ID tokens and keeps Google and password identities separate, even if emails match.

### Verification

Run `npm run check`, `npm test`, and `npm run build`. Tests use a temporary database and local advice regardless of deployment credentials.

---

## 📁 Project Structure

```
ani-caree/
├── client/                     # React frontend
│   └── src/
│       ├── components/
│       │   ├── navigation.tsx          # Navbar + cart drawer
│       │   ├── hero-section.tsx        # Landing hero
│       │   ├── pet-profile-form.tsx    # Pet profile creation
│       │   ├── care-recommendations.tsx # AI care tips
│       │   ├── product-catalog.tsx     # Shop with cart
│       │   ├── training-section.tsx    # Breed-aware video tutorials
│       │   ├── pet-reels.tsx           # Social video feed
│       │   ├── ai-chat.tsx             # AI chatbot UI
│       │   ├── company-showcase.tsx    # Partner brands
│       │   └── footer.tsx
│       ├── hooks/
│       │   ├── use-cart.ts             # Zustand cart store
│       │   └── use-toast.ts
│       └── pages/
│           └── home.tsx
├── server/
│   ├── index.ts                # Express entry point
│   ├── routes.ts               # All API routes
│   ├── storage.ts              # Data persistence layer
│   └── services/
│       └── openai.ts           # GPT-4 integration
├── shared/
│   └── schema.ts               # Shared TypeScript types + Zod schemas
└── .anicare/uploads/                    # Multer file storage (reel videos)
```

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/pet-profiles` | Create pet profile, get AI recommendations |
| `GET` | `/api/pet-profiles` | Fetch current profile + recommendations |
| `POST` | `/api/chat` | Send message to AI chatbot |
| `POST` | `/api/chat-messages` | Save chat history |
| `GET` | `/api/products` | List products (optional `?category=` filter) |
| `GET` | `/api/training-programs` | List training programs |
| `POST` | `/api/reels` | Upload a pet reel (multipart/form-data) |
| `GET` | `/api/reels` | List all reels (newest first) |
| `DELETE` | `/api/reels/:id` | Permanently remove your reel and its video file |
| `GET` | `/uploads/:filename` | Serve uploaded video files |

---

## 🗺️ Roadmap

- [x] Account sign-up, sign-in, logout and personal dashboard
- [x] Persistent PostgreSQL database
- [ ] Cloud video storage (Cloudinary / Firebase Storage)
- [ ] Reel comments and replies
- [ ] Vet appointment booking
- [ ] Push notifications for care reminders
- [ ] Mobile app (React Native)

---

## 🤝 Contributing

Contributions are welcome! Here's how:

```bash
# Fork the repo, then:
git checkout -b feature/your-feature-name
git commit -m "feat: add your feature"
git push origin feature/your-feature-name
# Open a Pull Request
```

Please keep PRs focused — one feature or fix per PR.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with ❤️ for pet lovers everywhere 🐾

**[⬆ Back to top](#-anicare--smart-pet-care-made-simple)**

</div>
