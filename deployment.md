# Deployment Guide – EcoShare AI

This guide covers options and steps to deploy your EcoShare AI application to cloud hosting platforms.

---

## 1. Production Build Verification

Before deploying, always test compile the Next.js app locally to ensure type check and build target safety:
```bash
npm run build
```

This compiles TypeScript files and bundles optimized server assets inside the `.next/` output folder.

---

## 2. Deploying to Vercel (Recommended)

Vercel is the creator of Next.js and offers seamless deployments:

1. Push your project code to a remote repository (GitHub, GitLab, or Bitbucket).
2. Log in to [Vercel](https://vercel.com) and click **Add New** > **Project**.
3. Import your EcoShare AI repository.
4. Expand the **Environment Variables** section and paste your Firebase configurations:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
   - `NEXT_PUBLIC_FIREBASE_VAPID_KEY` *(optional — for Web Push notifications)*
   - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` *(optional — app falls back to the built-in interactive SVG map when omitted)*
5. Click **Deploy**. Vercel will build the application and provide a live `https://<your-project>.vercel.app` URL.
6. **Authorize your Vercel domain in Firebase Auth**:
   - Open [Firebase Console](https://console.firebase.google.com) -> your project (`ecoshare-app-353a0`) -> **Authentication** -> **Settings** -> **Authorized domains**.
   - Click **Add domain** and add `<your-project>.vercel.app` (and any custom domain you attach). Without this, Google Sign-In popups will fail with `auth/unauthorized-domain`.

---

## 3. Deploying to Firebase Hosting

You can also host the application directly inside Firebase:

1. Install the Firebase CLI:
   ```bash
   npm install -g firebase-tools
   ```
2. Log in to Firebase:
   ```bash
   firebase login
   ```
3. Initialize hosting in the project root:
   ```bash
   firebase init
   ```
   Select **Hosting: Configure files for Firebase Hosting** and map the public directory to `.next` (or export static pages using Next.js static export).
4. Deploy resources and Firestore rules/indexes:
   ```bash
   firebase deploy --only hosting,firestore:rules,firestore:indexes
   ```

---

## 4. Production Security Hardening

- Ensure `.env.local` is never committed to Git (`.gitignore` ignores `.env*.local` and `.next/`).
- Confirm **Email/Password** and **Google** providers are enabled under Firebase Console -> **Authentication** -> **Sign-in method**.
- Ensure `firestore.rules` and `firestore.indexes.json` are deployed on project `ecoshare-app-353a0` so client communication threads and donor/receiver permissions are enforced.
- If you later add `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, restrict its HTTP referrers inside Google Cloud Console to your Vercel production domain.
