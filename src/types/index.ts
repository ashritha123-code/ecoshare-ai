export type UserRole = 'donor' | 'receiver' | 'admin' | 'ngo';
export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'completed';
export type DonationStatus = 'available' | 'requested' | 'completed' | 'expired';
export type NotificationType =
  | 'request_sent'
  | 'request_accepted'
  | 'request_rejected'
  | 'new_message'
  | 'pickup_update'
  | 'expiry_alert';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  phone: string;
  address: string;
  role: UserRole;
  avatarUrl: string;
  createdAt: string;
  fcmToken?: string;
  online?: boolean;
  verified?: boolean;
  disabled?: boolean;
}

export interface Donation {
  id: string;
  donorId: string;
  donorName: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  location: string;
  imageUrl: string;
  images?: string[];
  quantity?: string;
  pickupAddress?: string;
  coordinates?: { lat: number; lng: number };
  availabilityTime?: string;
  expiryDate?: string;
  contactInfo?: string;
  status: DonationStatus;
  createdAt: string;
  verified?: boolean;
  verifiedBy?: string;
}

export interface DonationRequest {
  id: string;
  donationId: string;
  donationTitle: string;
  donorId: string;
  donorName: string;
  receiverId: string;
  receiverName: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  pickupInstructions?: string;
  note?: string;
}

export interface RequestStatusEntry {
  id: string;
  requestId: string;
  status: RequestStatus;
  changedBy: string;
  note?: string;
  timestamp: string;
}

export interface ApprovalRecord {
  id: string;
  requestId: string;
  donationId: string;
  donorId: string;
  receiverId: string;
  decision: 'accepted' | 'rejected';
  pickupInstructions?: string;
  decidedAt: string;
}

export interface Chat {
  id: string;
  requestId: string;
  donationId: string;
  donationTitle: string;
  donorId: string;
  donorName: string;
  receiverId: string;
  receiverName: string;
  lastMessage?: string;
  lastMessageTimestamp?: string;
  typingUserIds?: string[];
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image';
  timestamp: string;
  read: boolean;
}

export interface LiveLocation {
  userId: string;
  userName: string;
  requestId?: string;
  role?: UserRole;
  lat: number;
  lng: number;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
}

export interface SavedResource {
  userId: string;
  donationId: string;
  savedAt: string;
}

export interface Wishlist {
  id: string;
  userId: string;
  name: string;
  category: string;
  notes: string;
  donationIds: string[];
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  targetId: string;
  targetType: 'user' | 'donation';
  reason: string;
  status: 'pending' | 'resolved';
  createdAt: string;
}

export interface AnalyticsData {
  totalUsers: number;
  totalDonations: number;
  totalRequests: number;
  mealsSaved: number;
  co2Offset: number; // in kg
  categoriesBreakdown: { [category: string]: number };
  monthlyDonations: { month: string; count: number }[];
}
