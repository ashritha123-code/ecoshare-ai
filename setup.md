# Installation & Firebase Connection Guide – EcoShare AI

This guide walks you through running EcoShare AI locally and connecting it to your own **Firebase** project (Authentication, Cloud Firestore, Storage, and Cloud Messaging) + **Google Maps**.

---

## 1. Prerequisites

- **Node.js** v18+ and **npm**
- **Firebase CLI** (`npm install -g firebase-tools` — already detected on your system)
- A Google / Firebase account at [https://console.firebase.google.com](https://console.firebase.google.com)

---

## 2. Install Dependencies

```bash
cd ecoshare-ai
npm install
```

---

## 3. Connect EcoShare AI to Your Firebase Project

### Step A: Create a Firebase Project & Web App
1. Open [Firebase Console](https://console.firebase.google.com) and click **Create a project** (e.g., `ecoshare-ai`).
2. In your new project:
   - **Authentication**: Go to **Build -> Authentication -> Get Started** and enable **Email/Password** sign-in.
   - **Cloud Firestore**: Go to **Build -> Firestore Database -> Create database** (choose production or test mode and your nearest region).
   - **Firebase Storage**: Go to **Build -> Storage -> Get Started** to enable file uploads for donation photos, chat images, and avatars.
   - **Web App Config**: Click the **Gear icon -> Project settings -> Your apps -> Add app -> Web (`</>`)**, register `ecoshare-web`, and copy the `firebaseConfig` values.
   - **Cloud Messaging (Optional for Web Push)**: In **Project settings -> Cloud Messaging -> Web Push certificates**, generate a key pair to get your **VAPID key**.

### Step B: Configure `.env.local`
Copy `.env.local.example` to `.env.local` inside `C:\Users\pooji\.gemini\antigravity\scratch\ecoshare-ai`:

```ini
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdef
NEXT_PUBLIC_FIREBASE_VAPID_KEY=your_vapid_key_optional
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_key_optional
```

### Step C: Deploy Security Rules & Indexes via Firebase CLI
From the `ecoshare-ai` directory:

```bash
firebase login
firebase use --add
firebase deploy --only firestore:rules,firestore:indexes,storage
```

This deploys:
- [firestore.rules](firestore.rules)
- [firestore.indexes.json](firestore.indexes.json)
- [storage.rules](storage.rules)

---

## 4. Run Locally & Seed Initial Data

```bash
npm run dev
```

1. Open [http://localhost:3000](http://localhost:3000).
2. Register a new account (or open **Settings** via the bottom-right gear button to verify **Firebase Connection Status** shows `Live: <your-project-id>`).
3. In **Settings**, click **Seed Sample Donations** to populate sample listings into Cloud Firestore so you can test immediately.

> [!NOTE]
> Without `.env.local`, EcoShare AI runs in **Local Demo Mode** (`localStorage` simulation) so you can still explore all 24 screens and workflows offline.
