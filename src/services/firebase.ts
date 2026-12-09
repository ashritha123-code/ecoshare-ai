import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged as fbOnAuthStateChanged,
  updateProfile as fbUpdateProfile,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  writeBatch,
  getDocs,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import {
  firebaseAuth,
  firestoreDb,
  registerFCMToken,
} from './firebaseClient';
import { compressImageToBase64 } from '../utils/imageCompression';
import {
  UserProfile,
  UserRole,
  Donation,
  DonationRequest,
  RequestStatusEntry,
  ApprovalRecord,
  Chat,
  Message,
  Notification,
  Wishlist,
  LiveLocation,
  Report,
} from '../types';

export interface NewDonationPayload {
  title: string;
  description: string;
  category: string;
  condition: string;
  location: string;
  imageUrl: string;
  quantity?: string;
  availabilityTime?: string;
  expiryDate?: string;
  contactInfo?: string;
  coordinates?: { lat: number; lng: number };
}

export function formatIndianPhoneNumber(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[\s\-().]/g, '').trim();
  if (!cleaned) return '';
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^0\d{10}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }
  if (/^91\d{10}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (cleaned.startsWith('+')) {
    return cleaned;
  }
  return `+${cleaned}`;
}

function normalizeTimestamp(val: unknown): string {
  if (typeof val === 'string' && val.trim()) {
    return val;
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function mapAuthError(err: unknown): Error {
  const errorObj = err as { code?: string; message?: string } | undefined;
  const code = errorObj?.code || '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return new Error('Invalid email or password. Please check your credentials.');
    case 'auth/user-not-found':
      return new Error('No account found with this email address.');
    case 'auth/invalid-email':
      return new Error('Please enter a valid email address.');
    case 'auth/email-already-in-use':
      return new Error('An account with this email already exists.');
    case 'auth/weak-password':
      return new Error('Password should be at least 6 characters.');
    case 'auth/too-many-requests':
      return new Error('Too many attempts. Please wait a few minutes and try again.');
    case 'auth/network-request-failed':
      return new Error('Network error while connecting to Firebase. Check your internet connection.');
    case 'auth/operation-not-allowed':
      return new Error(
        'This sign-in method (Email/Password or Google) is not enabled in Firebase Console -> Authentication -> Sign-in method.'
      );
    case 'auth/unauthorized-domain':
      return new Error(
        `Domain "${hostname}" is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`
      );
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new Error('Google sign-in popup was closed before completing.');
    case 'auth/popup-blocked':
      return new Error('Google sign-in popup was blocked by your browser. Please allow popups and try again.');
    case 'auth/account-exists-with-different-credential':
      return new Error('An account already exists with this email using a different sign-in method.');
    default:
      return err instanceof Error ? err : new Error('Authentication failed.');
  }
}

class RealFirebaseService {
  private activeUser: UserProfile | null = null;

  get currentUser(): UserProfile | null {
    return this.activeUser;
  }

  private get auth() {
    return firebaseAuth;
  }

  private get db() {
    return firestoreDb;
  }

  onAuthStateChanged(callback: (user: UserProfile | null) => void): () => void {
    return fbOnAuthStateChanged(this.auth, async (fbUser) => {
      if (!fbUser) {
        this.activeUser = null;
        callback(null);
        return;
      }

      try {
        const userRef = doc(this.db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const raw = snap.data() as UserProfile;
          const profile: UserProfile = {
            ...raw,
            createdAt: normalizeTimestamp(raw.createdAt),
          };
          this.activeUser = profile;
          updateDoc(userRef, { online: true }).catch(() => {});
          callback(profile);
        } else {
          const fallbackProfile: UserProfile = {
            uid: fbUser.uid,
            email: fbUser.email || '',
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'EcoShare User',
            phone: fbUser.phoneNumber || '',
            address: '',
            role: 'receiver',
            avatarUrl: fbUser.photoURL || '',
            createdAt: new Date().toISOString(),
            online: true,
          };
          await setDoc(userRef, fallbackProfile);
          this.activeUser = fallbackProfile;
          callback(fallbackProfile);
        }
      } catch (err) {
        console.error('Failed to load Firestore user profile:', err);
        callback(null);
      }
    });
  }

  async login(email: string, password: string): Promise<UserProfile> {
    try {
      const cred = await signInWithEmailAndPassword(this.auth, email, password);
      const userRef = doc(this.db, 'users', cred.user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const raw = snap.data() as UserProfile;
        const profile: UserProfile = {
          ...raw,
          createdAt: normalizeTimestamp(raw.createdAt),
          online: true,
        };
        await updateDoc(userRef, { online: true }).catch(() => {});
        this.activeUser = profile;
        return profile;
      }
      const newProfile: UserProfile = {
        uid: cred.user.uid,
        email: cred.user.email || email,
        name: cred.user.displayName || email.split('@')[0],
        phone: cred.user.phoneNumber || '',
        address: '',
        role: 'receiver',
        avatarUrl: cred.user.photoURL || '',
        createdAt: new Date().toISOString(),
        online: true,
      };
      await setDoc(userRef, newProfile);
      this.activeUser = newProfile;
      return newProfile;
    } catch (err) {
      throw mapAuthError(err);
    }
  }

  async loginWithGoogle(defaultRole: UserRole = 'receiver'): Promise<UserProfile> {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(this.auth, provider);
      const userRef = doc(this.db, 'users', cred.user.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        const raw = snap.data() as UserProfile;
        const profile: UserProfile = {
          ...raw,
          createdAt: normalizeTimestamp(raw.createdAt),
          online: true,
        };
        await updateDoc(userRef, { online: true }).catch(() => {});
        this.activeUser = profile;
        return profile;
      }

      const newProfile: UserProfile = {
        uid: cred.user.uid,
        email: cred.user.email || '',
        name: cred.user.displayName || cred.user.email?.split('@')[0] || 'EcoShare User',
        phone: cred.user.phoneNumber || '',
        address: '',
        role: defaultRole,
        avatarUrl: cred.user.photoURL || '',
        createdAt: new Date().toISOString(),
        online: true,
        verified: defaultRole !== 'ngo',
      };
      await setDoc(userRef, newProfile);
      await setDoc(
        doc(this.db, 'analytics', 'global'),
        { totalUsers: increment(1) },
        { merge: true }
      ).catch(() => {});
      this.activeUser = newProfile;
      return newProfile;
    } catch (err) {
      throw mapAuthError(err);
    }
  }

  async register(
    email: string,
    password: string,
    name: string,
    phone: string,
    address: string,
    role: UserRole
  ): Promise<UserProfile> {
    try {
      const cred = await createUserWithEmailAndPassword(this.auth, email, password);
      await fbUpdateProfile(cred.user, { displayName: name });
      const newUser: UserProfile = {
        uid: cred.user.uid,
        email,
        name,
        phone: phone.trim() ? formatIndianPhoneNumber(phone) : '',
        address,
        role,
        avatarUrl: '',
        createdAt: new Date().toISOString(),
        online: true,
        verified: role !== 'ngo',
      };
      await setDoc(doc(this.db, 'users', cred.user.uid), newUser);
      await setDoc(
        doc(this.db, 'analytics', 'global'),
        { totalUsers: increment(1) },
        { merge: true }
      ).catch(() => {});
      this.activeUser = newUser;
      return newUser;
    } catch (err) {
      throw mapAuthError(err);
    }
  }

  async logout(): Promise<void> {
    if (this.activeUser) {
      await updateDoc(doc(this.db, 'users', this.activeUser.uid), { online: false }).catch(() => {});
    }
    await signOut(this.auth);
    this.activeUser = null;
  }

  async forgotPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(this.auth, email);
    } catch (err) {
      throw mapAuthError(err);
    }
  }

  async updateProfile(name: string, phone: string, address: string, avatarUrl: string): Promise<UserProfile> {
    if (!this.activeUser) throw new Error('Not authenticated');
    const formattedPhone = phone ? formatIndianPhoneNumber(phone) : '';
    const updated: UserProfile = {
      ...this.activeUser,
      name,
      phone: formattedPhone,
      address,
      avatarUrl,
    };
    await updateDoc(doc(this.db, 'users', this.activeUser.uid), {
      name,
      phone: formattedPhone,
      address,
      avatarUrl,
    });
    if (this.auth.currentUser) {
      await fbUpdateProfile(this.auth.currentUser, { displayName: name }).catch(() => {});
    }
    this.activeUser = updated;
    return updated;
  }

  async compressImage(file: File): Promise<string> {
    return compressImageToBase64(file, 600, 0.7);
  }

  subscribeToDonations(cb: (items: Donation[]) => void): () => void {
    const q = query(collection(this.db, 'donations'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const list: Donation[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          const img =
            (typeof data.imageUrl === 'string' && data.imageUrl) ||
            (Array.isArray(data.images) && typeof data.images[0] === 'string' ? data.images[0] : '');
          const loc =
            (typeof data.location === 'string' && data.location) ||
            (typeof data.pickupAddress === 'string' && data.pickupAddress) ||
            '';
          return {
            id: d.id,
            donorId: String(data.donorId || ''),
            donorName: String(data.donorName || 'Community Donor'),
            title: String(data.title || ''),
            description: String(data.description || ''),
            category: String(data.category || 'Other'),
            condition: String(data.condition || 'Good'),
            location: loc,
            pickupAddress: loc,
            imageUrl: img,
            images: img ? [img] : [],
            quantity: typeof data.quantity === 'string' ? data.quantity : undefined,
            coordinates:
              data.coordinates &&
              typeof (data.coordinates as { lat?: number }).lat === 'number' &&
              typeof (data.coordinates as { lng?: number }).lng === 'number'
                ? (data.coordinates as { lat: number; lng: number })
                : undefined,
            availabilityTime:
              typeof data.availabilityTime === 'string' ? data.availabilityTime : undefined,
            expiryDate: typeof data.expiryDate === 'string' ? data.expiryDate : undefined,
            contactInfo: typeof data.contactInfo === 'string' ? data.contactInfo : undefined,
            status: (data.status as Donation['status']) || 'available',
            createdAt: normalizeTimestamp(data.createdAt),
            verified: Boolean(data.verified),
            verifiedBy: typeof data.verifiedBy === 'string' ? data.verifiedBy : undefined,
          };
        });
        cb(list);
      },
      (err) => {
        console.error('Donations listener error:', err);
        cb([]);
      }
    );
  }

  subscribeToRequests(user: UserProfile | null, cb: (items: DonationRequest[]) => void): () => void {
    if (!user) {
      cb([]);
      return () => {};
    }
    if (user.role === 'admin' || user.role === 'ngo') {
      const q = query(collection(this.db, 'requests'), orderBy('createdAt', 'desc'));
      return onSnapshot(q, (snap) => {
        cb(snap.docs.map((d) => ({ ...(d.data() as DonationRequest), id: d.id })));
      });
    }

    const map = new Map<string, DonationRequest>();
    const emit = () => {
      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      cb(merged);
    };

    const unsubDonor = onSnapshot(
      query(collection(this.db, 'requests'), where('donorId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => map.set(d.id, { ...(d.data() as DonationRequest), id: d.id }));
        emit();
      }
    );
    const unsubReceiver = onSnapshot(
      query(collection(this.db, 'requests'), where('receiverId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => map.set(d.id, { ...(d.data() as DonationRequest), id: d.id }));
        emit();
      }
    );

    return () => {
      unsubDonor();
      unsubReceiver();
    };
  }

  subscribeToRequestStatus(cb: (items: RequestStatusEntry[]) => void): () => void {
    const q = query(collection(this.db, 'request_status'), orderBy('timestamp', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        cb(snap.docs.map((d) => ({ ...(d.data() as RequestStatusEntry), id: d.id })));
      },
      () => cb([])
    );
  }

  subscribeToApprovals(user: UserProfile | null, cb: (items: ApprovalRecord[]) => void): () => void {
    if (!user) {
      cb([]);
      return () => {};
    }
    const map = new Map<string, ApprovalRecord>();
    const emit = () => cb(Array.from(map.values()));

    const u1 = onSnapshot(
      query(collection(this.db, 'approvals'), where('donorId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => map.set(d.id, { ...(d.data() as ApprovalRecord), id: d.id }));
        emit();
      }
    );
    const u2 = onSnapshot(
      query(collection(this.db, 'approvals'), where('receiverId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => map.set(d.id, { ...(d.data() as ApprovalRecord), id: d.id }));
        emit();
      }
    );
    return () => {
      u1();
      u2();
    };
  }

  subscribeToChats(user: UserProfile | null, cb: (items: Chat[]) => void): () => void {
    if (!user) {
      cb([]);
      return () => {};
    }
    const map = new Map<string, Chat>();
    const emit = () => {
      const merged = Array.from(map.values()).sort((a, b) => {
        const ta = a.lastMessageTimestamp ? new Date(a.lastMessageTimestamp).getTime() : 0;
        const tb = b.lastMessageTimestamp ? new Date(b.lastMessageTimestamp).getTime() : 0;
        return tb - ta;
      });
      cb(merged);
    };

    const u1 = onSnapshot(
      query(collection(this.db, 'chats'), where('donorId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => map.set(d.id, { ...(d.data() as Chat), id: d.id }));
        emit();
      }
    );
    const u2 = onSnapshot(
      query(collection(this.db, 'chats'), where('receiverId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => map.set(d.id, { ...(d.data() as Chat), id: d.id }));
        emit();
      }
    );
    return () => {
      u1();
      u2();
    };
  }

  subscribeToMessages(chatId: string, cb: (items: Message[]) => void): () => void {
    if (!chatId) {
      cb([]);
      return () => {};
    }
    const q = query(collection(this.db, 'messages'), where('chatId', '==', chatId));
    return onSnapshot(q, (snap) => {
      const msgs = snap.docs
        .map((d) => ({ ...(d.data() as Message), id: d.id }))
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      cb(msgs);
    });
  }

  subscribeToNotifications(user: UserProfile | null, cb: (items: Notification[]) => void): () => void {
    if (!user) {
      cb([]);
      return () => {};
    }
    const map = new Map<string, Notification>();
    const emit = () => {
      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      cb(merged);
    };

    const u1 = onSnapshot(
      query(collection(this.db, 'notifications'), where('userId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => map.set(d.id, { ...(d.data() as Notification), id: d.id }));
        emit();
      }
    );
    const u2 = onSnapshot(
      query(collection(this.db, 'notifications'), where('userId', '==', 'all_receivers')),
      (snap) => {
        snap.docs.forEach((d) => map.set(d.id, { ...(d.data() as Notification), id: d.id }));
        emit();
      }
    );
    return () => {
      u1();
      u2();
    };
  }

  subscribeToSavedDonations(user: UserProfile | null, cb: (ids: string[]) => void): () => void {
    if (!user) {
      cb([]);
      return () => {};
    }
    const q = query(collection(this.db, 'saved_resources'), where('userId', '==', user.uid));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => (d.data() as { donationId: string }).donationId));
    });
  }

  subscribeToWishlists(user: UserProfile | null, cb: (items: Wishlist[]) => void): () => void {
    if (!user) {
      cb([]);
      return () => {};
    }
    const q = query(collection(this.db, 'wishlists'), where('userId', '==', user.uid));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => ({ ...(d.data() as Wishlist), id: d.id })));
    });
  }

  subscribeToLiveLocation(requestId: string, cb: (locations: LiveLocation[]) => void): () => void {
    if (!requestId) {
      cb([]);
      return () => {};
    }
    const q = query(collection(this.db, 'live_locations'), where('requestId', '==', requestId));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => d.data() as LiveLocation));
    });
  }

  subscribeToReports(user: UserProfile | null, cb: (items: Report[]) => void): () => void {
    if (!user || (user.role !== 'admin' && user.role !== 'ngo')) {
      cb([]);
      return () => {};
    }
    const q = query(collection(this.db, 'reports'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Report), id: d.id }))),
      () => cb([])
    );
  }

  subscribeToUsers(user: UserProfile | null, cb: (items: UserProfile[]) => void): () => void {
    if (!user || (user.role !== 'admin' && user.role !== 'ngo')) {
      cb([]);
      return () => {};
    }
    const q = query(collection(this.db, 'users'));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => d.data() as UserProfile)),
      () => cb([])
    );
  }

  private async pushNotification(
    userId: string,
    title: string,
    body: string,
    type: Notification['type']
  ) {
    await addDoc(collection(this.db, 'notifications'), {
      userId,
      title,
      body,
      type,
      read: false,
      createdAt: new Date().toISOString(),
    });
  }

  async addDonation(donationData: NewDonationPayload): Promise<Donation> {
    if (!this.activeUser) throw new Error('Must be logged in to create a donation.');

    const cleanImageUrl = donationData.imageUrl || '';
    const firestorePayload = {
      title: donationData.title,
      description: donationData.description,
      category: donationData.category,
      condition: donationData.condition,
      location: donationData.location,
      pickupAddress: donationData.location,
      imageUrl: cleanImageUrl,
      images: cleanImageUrl ? [cleanImageUrl] : [],
      status: 'available' as const,
      donorId: this.activeUser.uid,
      donorName: this.activeUser.name,
      verified: false,
      createdAt: serverTimestamp(),
      ...(donationData.quantity ? { quantity: donationData.quantity } : {}),
      ...(donationData.availabilityTime ? { availabilityTime: donationData.availabilityTime } : {}),
      ...(donationData.expiryDate ? { expiryDate: donationData.expiryDate } : {}),
      ...(donationData.contactInfo ? { contactInfo: donationData.contactInfo } : {}),
      ...(donationData.coordinates ? { coordinates: donationData.coordinates } : {}),
    };

    const docRef = await addDoc(collection(this.db, 'donations'), firestorePayload);
    await setDoc(
      doc(this.db, 'analytics', 'global'),
      { totalDonations: increment(1) },
      { merge: true }
    ).catch(() => {});

    await this.pushNotification(
      'all_receivers',
      'New Donation Available',
      `"${donationData.title}" was just posted in ${donationData.category}!`,
      'expiry_alert'
    );

    return {
      ...firestorePayload,
      id: docRef.id,
      createdAt: new Date().toISOString(),
    };
  }

  async verifyDonation(donationId: string, verified: boolean): Promise<void> {
    if (!this.activeUser) throw new Error('Not authenticated');
    await updateDoc(doc(this.db, 'donations', donationId), {
      verified,
      verifiedBy: this.activeUser.uid,
    });
  }

  async deleteDonation(donationId: string): Promise<void> {
    await deleteDoc(doc(this.db, 'donations', donationId));
  }

  async updateDonationStatus(donationId: string, status: Donation['status']): Promise<void> {
    await updateDoc(doc(this.db, 'donations', donationId), { status });
  }

  async createRequest(donationId: string, note?: string): Promise<DonationRequest> {
    if (!this.activeUser) throw new Error('Must be logged in to request a donation.');
    const donSnap = await getDoc(doc(this.db, 'donations', donationId));
    if (!donSnap.exists()) throw new Error('Donation not found');
    const donation = donSnap.data() as Donation;

    if (donation.donorId === this.activeUser.uid) {
      throw new Error('You cannot request your own listing.');
    }

    const existingQ = query(
      collection(this.db, 'requests'),
      where('donationId', '==', donationId),
      where('receiverId', '==', this.activeUser.uid)
    );
    const existingSnap = await getDocs(existingQ);
    if (existingSnap.docs.some((d) => (d.data() as DonationRequest).status !== 'rejected')) {
      throw new Error('You have already requested this resource.');
    }

    const now = new Date().toISOString();
    const reqPayload: Omit<DonationRequest, 'id'> = {
      donationId,
      donationTitle: donation.title,
      donorId: donation.donorId,
      donorName: donation.donorName,
      receiverId: this.activeUser.uid,
      receiverName: this.activeUser.name,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      ...(note ? { note } : {}),
    };

    const reqRef = await addDoc(collection(this.db, 'requests'), reqPayload);
    await addDoc(collection(this.db, 'request_status'), {
      requestId: reqRef.id,
      status: 'pending',
      changedBy: this.activeUser.uid,
      note: note || 'Request created',
      timestamp: now,
    });

    await this.updateDonationStatus(donationId, 'requested');
    await setDoc(
      doc(this.db, 'analytics', 'global'),
      { totalRequests: increment(1) },
      { merge: true }
    ).catch(() => {});

    await this.pushNotification(
      donation.donorId,
      'New Resource Request',
      `"${this.activeUser.name}" requested your "${donation.title}".`,
      'request_sent'
    );

    return { ...reqPayload, id: reqRef.id };
  }

  async handleRequestDecision(
    requestId: string,
    status: 'accepted' | 'rejected',
    pickupInstructions?: string
  ): Promise<DonationRequest> {
    if (!this.activeUser) throw new Error('Not authenticated');
    const reqRef = doc(this.db, 'requests', requestId);
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists()) throw new Error('Request not found');
    const current = reqSnap.data() as DonationRequest;
    const now = new Date().toISOString();

    const updatePayload: Partial<DonationRequest> = {
      status,
      updatedAt: now,
      ...(pickupInstructions ? { pickupInstructions } : {}),
    };
    await updateDoc(reqRef, updatePayload);

    await addDoc(collection(this.db, 'request_status'), {
      requestId,
      status,
      changedBy: this.activeUser.uid,
      note: pickupInstructions || `Decision: ${status}`,
      timestamp: now,
    });

    await addDoc(collection(this.db, 'approvals'), {
      requestId,
      donationId: current.donationId,
      donorId: current.donorId,
      receiverId: current.receiverId,
      decision: status,
      pickupInstructions: pickupInstructions || '',
      decidedAt: now,
    });

    if (status === 'accepted') {
      await this.updateDonationStatus(current.donationId, 'requested');
      const chatPayload: Omit<Chat, 'id'> = {
        requestId,
        donationId: current.donationId,
        donationTitle: current.donationTitle,
        donorId: current.donorId,
        donorName: current.donorName,
        receiverId: current.receiverId,
        receiverName: current.receiverName,
        lastMessage: 'Chat unlocked. Coordinate pickup here!',
        lastMessageTimestamp: now,
      };
      const chatRef = await addDoc(collection(this.db, 'chats'), chatPayload);
      await addDoc(collection(this.db, 'messages'), {
        chatId: chatRef.id,
        senderId: 'system',
        content:
          'Your request has been approved! Chat is now unlocked. You can now view live location and contact details.',
        type: 'text',
        timestamp: now,
        read: false,
      });

      await this.pushNotification(
        current.receiverId,
        'Request Accepted!',
        `Your request for "${current.donationTitle}" was approved! Chat & live map are now unlocked.`,
        'request_accepted'
      );
    } else {
      await this.updateDonationStatus(current.donationId, 'available');
      await this.pushNotification(
        current.receiverId,
        'Request Declined',
        `Your request for "${current.donationTitle}" was declined.`,
        'request_rejected'
      );
    }

    return { ...current, ...updatePayload, id: requestId };
  }

  async completeRequest(requestId: string): Promise<DonationRequest> {
    if (!this.activeUser) throw new Error('Not authenticated');
    const reqRef = doc(this.db, 'requests', requestId);
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists()) throw new Error('Request not found');
    const current = reqSnap.data() as DonationRequest;
    const now = new Date().toISOString();

    await updateDoc(reqRef, { status: 'completed', updatedAt: now });
    await addDoc(collection(this.db, 'request_status'), {
      requestId,
      status: 'completed',
      changedBy: this.activeUser.uid,
      note: 'Pickup completed',
      timestamp: now,
    });
    await this.updateDonationStatus(current.donationId, 'completed');
    await setDoc(
      doc(this.db, 'analytics', 'global'),
      { mealsSaved: increment(4), co2Offset: increment(7.5) },
      { merge: true }
    ).catch(() => {});

    await this.pushNotification(
      current.donorId,
      'Donation Completed',
      `You successfully redistributed "${current.donationTitle}" to ${current.receiverName}!`,
      'pickup_update'
    );
    await this.pushNotification(
      current.receiverId,
      'Donation Completed',
      `You successfully collected "${current.donationTitle}".`,
      'pickup_update'
    );

    return { ...current, status: 'completed', updatedAt: now, id: requestId };
  }

  async sendMessage(chatId: string, content: string, type: 'text' | 'image' = 'text'): Promise<Message> {
    if (!this.activeUser) throw new Error('Not authenticated');
    const now = new Date().toISOString();
    const msgPayload: Omit<Message, 'id'> = {
      chatId,
      senderId: this.activeUser.uid,
      content,
      type,
      timestamp: now,
      read: false,
    };

    const msgRef = await addDoc(collection(this.db, 'messages'), msgPayload);
    const chatRef = doc(this.db, 'chats', chatId);
    const chatSnap = await getDoc(chatRef);
    await updateDoc(chatRef, {
      lastMessage: type === 'image' ? 'Sent an image' : content,
      lastMessageTimestamp: now,
    });

    if (chatSnap.exists()) {
      const chat = chatSnap.data() as Chat;
      const recipientId = chat.donorId === this.activeUser.uid ? chat.receiverId : chat.donorId;
      await this.pushNotification(
        recipientId,
        `New Message from ${this.activeUser.name}`,
        type === 'image' ? 'Shared a photo' : content.slice(0, 60),
        'new_message'
      );
    }

    return { ...msgPayload, id: msgRef.id };
  }

  async markMessagesRead(chatId: string): Promise<void> {
    if (!this.activeUser || !chatId) return;
    const q = query(collection(this.db, 'messages'), where('chatId', '==', chatId));
    const snap = await getDocs(q);
    const batch = writeBatch(this.db);
    let hasUpdates = false;
    snap.docs.forEach((d) => {
      const msg = d.data() as Message;
      if (!msg.read && msg.senderId !== this.activeUser?.uid) {
        batch.update(d.ref, { read: true });
        hasUpdates = true;
      }
    });
    if (hasUpdates) await batch.commit();
  }

  async setTypingStatus(chatId: string, isTyping: boolean): Promise<void> {
    if (!this.activeUser || !chatId) return;
    const chatRef = doc(this.db, 'chats', chatId);
    const snap = await getDoc(chatRef);
    if (!snap.exists()) return;
    const currentList = (snap.data() as Chat).typingUserIds || [];
    const nextList = isTyping
      ? Array.from(new Set([...currentList, this.activeUser.uid]))
      : currentList.filter((id) => id !== this.activeUser?.uid);
    await updateDoc(chatRef, { typingUserIds: nextList }).catch(() => {});
  }

  async updateLiveLocation(requestId: string, lat: number, lng: number): Promise<void> {
    if (!this.activeUser) return;
    const loc: LiveLocation = {
      userId: this.activeUser.uid,
      userName: this.activeUser.name,
      requestId,
      role: this.activeUser.role,
      lat,
      lng,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(this.db, 'live_locations', `${requestId}_${this.activeUser.uid}`), loc);
  }

  async toggleSaveDonation(donationId: string): Promise<boolean> {
    if (!this.activeUser) throw new Error('Not authenticated');
    const docId = `${this.activeUser.uid}_${donationId}`;
    const savedRef = doc(this.db, 'saved_resources', docId);
    const snap = await getDoc(savedRef);
    if (snap.exists()) {
      await deleteDoc(savedRef);
      return false;
    }
    await setDoc(savedRef, {
      userId: this.activeUser.uid,
      donationId,
      savedAt: new Date().toISOString(),
    });
    return true;
  }

  async createWishlist(name: string, category: string, notes: string): Promise<Wishlist> {
    if (!this.activeUser) throw new Error('Not authenticated');
    const payload: Omit<Wishlist, 'id'> = {
      userId: this.activeUser.uid,
      name,
      category,
      notes,
      donationIds: [],
      createdAt: new Date().toISOString(),
    };
    const refDoc = await addDoc(collection(this.db, 'wishlists'), payload);
    return { ...payload, id: refDoc.id };
  }

  async toggleWishlistDonation(wishlistId: string, donationId: string): Promise<void> {
    const wRef = doc(this.db, 'wishlists', wishlistId);
    const snap = await getDoc(wRef);
    if (!snap.exists()) return;
    const current = (snap.data() as Wishlist).donationIds || [];
    const next = current.includes(donationId)
      ? current.filter((id) => id !== donationId)
      : [...current, donationId];
    await updateDoc(wRef, { donationIds: next });
  }

  async deleteWishlist(wishlistId: string): Promise<void> {
    await deleteDoc(doc(this.db, 'wishlists', wishlistId));
  }

  async markNotificationsRead(): Promise<void> {
    if (!this.activeUser) return;
    const q = query(collection(this.db, 'notifications'), where('userId', '==', this.activeUser.uid));
    const snap = await getDocs(q);
    const batch = writeBatch(this.db);
    let dirty = false;
    snap.docs.forEach((d) => {
      if (!(d.data() as Notification).read) {
        batch.update(d.ref, { read: true });
        dirty = true;
      }
    });
    if (dirty) await batch.commit();
  }

  async submitReport(targetId: string, targetType: 'user' | 'donation', reason: string): Promise<void> {
    if (!this.activeUser) throw new Error('Not authenticated');
    await addDoc(collection(this.db, 'reports'), {
      reporterId: this.activeUser.uid,
      reporterName: this.activeUser.name,
      targetId,
      targetType,
      reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
  }

  async resolveReport(reportId: string): Promise<void> {
    await updateDoc(doc(this.db, 'reports', reportId), { status: 'resolved' });
  }

  async updateUserRole(uid: string, role: UserRole): Promise<void> {
    await updateDoc(doc(this.db, 'users', uid), { role });
  }

  async toggleUserVerified(uid: string, verified: boolean): Promise<void> {
    await updateDoc(doc(this.db, 'users', uid), { verified });
  }

  async enablePushNotifications(): Promise<string | null> {
    if (!this.activeUser) return null;
    const token = await registerFCMToken(async (payload) => {
      if (this.activeUser && payload.title) {
        await this.pushNotification(
          this.activeUser.uid,
          payload.title,
          payload.body || '',
          'pickup_update'
        ).catch(() => {});
      }
    });
    if (token) {
      await updateDoc(doc(this.db, 'users', this.activeUser.uid), { fcmToken: token }).catch(
        () => {}
      );
    }
    return token;
  }
}

export const ecoShareBackend = new RealFirebaseService();
