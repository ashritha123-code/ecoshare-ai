# EcoShare AI – Smart Resource Sharing & Food Redistribution Platform

EcoShare AI is a production-ready, AI-powered community resource sharing and food redistribution platform designed to reduce waste, encourage sustainability, and safely connect donors, receivers, NGOs, and administrators.

---

## Key Features

- **Full Authentication & Onboarding:** Splash, Onboarding, Login, Register, Role Selection, OTP Verification, and Forgot Password backed by Firebase Auth.
- **Role-Based Dashboards:** Dedicated workflows for **Donors**, **Receivers**, **NGOs**, and **Admins**.
- **Approval-Based Privacy Lock:** Donor contact info, exact pickup address, chat messaging, and live GPS tracking stay locked until the donor approves a request.
- **Real-Time Communication & Tracking:** Cloud Firestore `onSnapshot` listeners for donations, requests, status timelines, chats, read receipts, typing indicators, notifications, and live GPS coordinates (`live_locations`).
- **Google Maps + Interactive Map Fallback:** Uses Google Maps JavaScript API when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is provided, falling back cleanly to an interactive SVG route map.
- **AI Modules:** Smart Category Predictor, Personalized Recommendation Engine, Resource Matching Engine, and AI Insights Analytics Dashboard.
- **Favorites & Wishlists:** Bookmark donations and organize community wishlists.

---

## Technology Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons
- **Backend:** Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Cloud Messaging (FCM), Google Maps JS API (with local simulator fallback when `.env.local` is omitted)

---

## Firestore Collections

- `users`
- `donations`
- `requests`
- `request_status`
- `approvals`
- `chats`
- `messages`
- `notifications`
- `saved_resources`
- `wishlists`
- `live_locations`
- `reports`
- `analytics`

---

## Local Demo Mode Accounts

When running without `.env.local` (Demo Mode):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Receiver** | `receiver@ecoshare.com` | Any text |
| **Donor** | `donor@ecoshare.com` | Any text |
| **NGO** | `ngo@ecoshare.com` | Any text |
| **Admin** | `admin@ecoshare.com` | Any text |

---

## Documentation

- [setup.md](setup.md) – Local installation and step-by-step Firebase connection guide
- [deployment.md](deployment.md) – Production deployment to Vercel & Firebase
- [testing.md](testing.md) – Verification and end-to-end testing guide
- [firestore.rules](firestore.rules) & [storage.rules](storage.rules) – Deployable Firebase security rules
