# Testing Guide – EcoShare AI

This guide describes how to test all core workflows in either **Local Demo Mode** (no `.env.local` required) or **Live Firebase Mode**.

---

## 1. Automated Build & Type Verification

Run the following commands from `C:\Users\pooji\.gemini\antigravity\scratch\ecoshare-ai`:

```bash
npx tsc --noEmit
npm run build
```

---

## 2. End-to-End Functional Test Checklist

### A. Authentication & Role Selection
1. Launch `npm run dev` and open `http://localhost:3000`.
2. Verify Splash transitions to Onboarding, and Onboarding transitions to Login.
3. Click **Register here**, enter details, select a role (**Receiver**, **Donor**, or **NGO**) on the Role Selection step, and verify OTP.
4. Confirm you land on the role-appropriate Dashboard.

### B. Donation Creation & AI Category Prediction
1. Sign in as a Donor (`donor@ecoshare.com` in Demo Mode, or your Firebase Donor account).
2. Navigate to **Donate**, type `"Fresh organic apples"` into the Title field.
3. Verify the **AI Predicted Category: Food** banner appears and clicking **Apply** selects `Food`.
4. Upload an image file (stored in Firebase Storage when connected) and submit.

### C. Approval-Based Privacy Lock Workflow
1. Sign in as a Receiver (`receiver@ecoshare.com`).
2. Open any available resource details page.
3. Verify **Donor Location & Contact** remain masked behind **Privacy Protection Active**.
4. Click **Send Pickup Request**.
5. Open **Chats** and verify the pending request shows the **Waiting for Donor Approval** locked screen.
6. Sign in as the Donor, go to **Requests -> Incoming Requests**, enter optional Pickup Instructions, and click **Accept & Unlock**.
7. Switch back to the Receiver:
   - Verify notification arrives (`Request Accepted!`).
   - Verify **Chats** automatically unlocks real-time messaging and image sharing.
   - Verify **Resource Details** and **Request Status** reveal the donor's address, phone number, pickup instructions, and **Live Pickup Map**.

### D. Live Map & Pickup Tracking
1. From an accepted request, click **Live Pickup Map**.
2. Click **Share My Live GPS** to write live coordinates to `live_locations`.
3. As the Donor, click **Mark Pickup as Completed** and verify status changes to `completed` and analytics metrics update.

### E. Favorites, Wishlists, & Admin Moderation
1. Bookmark a resource and create a Wishlist under **Saved**.
2. Report a listing from Resource Details.
3. Sign in as Admin (`admin@ecoshare.com`) or NGO, open **Admin & NGO Panel**, verify/moderate donations, manage user roles, and resolve reports.
