'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  Donation,
  DonationRequest,
  RequestStatusEntry,
  ApprovalRecord,
  Chat,
  Message,
  Notification,
  Report,
  Wishlist,
  LiveLocation,
  UserProfile,
  UserRole,
} from '../types';
import { ecoShareBackend, NewDonationPayload } from '../services/firebase';
import { useAuth } from './AuthContext';
import { LatLng } from '../services/maps';

interface DataContextType {
  donations: Donation[];
  requests: DonationRequest[];
  requestStatusLogs: RequestStatusEntry[];
  approvals: ApprovalRecord[];
  chats: Chat[];
  notifications: Notification[];
  savedDonationIds: string[];
  wishlists: Wishlist[];
  reports: Report[];
  allUsers: UserProfile[];
  loadingData: boolean;
  userCoordinates: LatLng;
  searchHistory: string[];
  recordSearchQuery: (q: string) => void;
  compressImage: (file: File) => Promise<string>;
  addDonation: (donationData: NewDonationPayload) => Promise<Donation>;
  verifyDonation: (donationId: string, verified: boolean) => Promise<void>;
  deleteDonation: (donationId: string) => Promise<void>;
  createRequest: (donationId: string, note?: string) => Promise<DonationRequest>;
  handleRequestDecision: (
    requestId: string,
    status: 'accepted' | 'rejected',
    pickupInstructions?: string
  ) => Promise<DonationRequest>;
  completeRequest: (requestId: string) => Promise<DonationRequest>;
  subscribeToChatMessages: (chatId: string, cb: (msgs: Message[]) => void) => () => void;
  sendMessage: (chatId: string, content: string, type?: 'text' | 'image') => Promise<Message>;
  markMessagesRead: (chatId: string) => Promise<void>;
  setTypingStatus: (chatId: string, isTyping: boolean) => Promise<void>;
  subscribeToLiveLocation: (requestId: string, cb: (locs: LiveLocation[]) => void) => () => void;
  updateLiveLocation: (requestId: string, lat: number, lng: number) => Promise<void>;
  toggleSaveDonation: (donationId: string) => Promise<boolean>;
  createWishlist: (name: string, category: string, notes: string) => Promise<Wishlist>;
  toggleWishlistDonation: (wishlistId: string, donationId: string) => Promise<void>;
  deleteWishlist: (wishlistId: string) => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  submitReport: (targetId: string, targetType: 'user' | 'donation', reason: string) => Promise<void>;
  resolveReport: (reportId: string) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
  toggleUserVerified: (uid: string, verified: boolean) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

// India default coordinates used only until browser geolocation resolves
const DEFAULT_COORDS: LatLng = { lat: 12.9716, lng: 77.5946 };

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [requestStatusLogs, setRequestStatusLogs] = useState<RequestStatusEntry[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [savedDonationIds, setSavedDonationIds] = useState<string[]>([]);
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [userCoordinates, setUserCoordinates] = useState<LatLng>(DEFAULT_COORDS);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserCoordinates({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {},
        { timeout: 5000 }
      );
    }
  }, []);

  useEffect(() => {
    setLoadingData(true);
    const unsubs = [
      ecoShareBackend.subscribeToDonations(setDonations),
      ecoShareBackend.subscribeToRequests(currentUser, setRequests),
      ecoShareBackend.subscribeToRequestStatus(setRequestStatusLogs),
      ecoShareBackend.subscribeToApprovals(currentUser, setApprovals),
      ecoShareBackend.subscribeToChats(currentUser, setChats),
      ecoShareBackend.subscribeToNotifications(currentUser, setNotifications),
      ecoShareBackend.subscribeToSavedDonations(currentUser, setSavedDonationIds),
      ecoShareBackend.subscribeToWishlists(currentUser, setWishlists),
      ecoShareBackend.subscribeToReports(currentUser, setReports),
      ecoShareBackend.subscribeToUsers(currentUser, setAllUsers),
    ];
    setLoadingData(false);

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [currentUser]);

  const recordSearchQuery = useCallback((q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 2) return;
    setSearchHistory((prev) =>
      [trimmed, ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 10)
    );
  }, []);

  const compressImage = useCallback((file: File) => {
    return ecoShareBackend.compressImage(file);
  }, []);

  const addDonation = useCallback(
    (donationData: NewDonationPayload) => ecoShareBackend.addDonation(donationData),
    []
  );

  const verifyDonation = useCallback(
    (donationId: string, verified: boolean) => ecoShareBackend.verifyDonation(donationId, verified),
    []
  );

  const deleteDonation = useCallback(
    (donationId: string) => ecoShareBackend.deleteDonation(donationId),
    []
  );

  const createRequest = useCallback(
    (donationId: string, note?: string) => ecoShareBackend.createRequest(donationId, note),
    []
  );

  const handleRequestDecision = useCallback(
    (requestId: string, status: 'accepted' | 'rejected', pickupInstructions?: string) =>
      ecoShareBackend.handleRequestDecision(requestId, status, pickupInstructions),
    []
  );

  const completeRequest = useCallback(
    (requestId: string) => ecoShareBackend.completeRequest(requestId),
    []
  );

  const subscribeToChatMessages = useCallback(
    (chatId: string, cb: (msgs: Message[]) => void) => ecoShareBackend.subscribeToMessages(chatId, cb),
    []
  );

  const sendMessage = useCallback(
    (chatId: string, content: string, type: 'text' | 'image' = 'text') =>
      ecoShareBackend.sendMessage(chatId, content, type),
    []
  );

  const markMessagesRead = useCallback(
    (chatId: string) => ecoShareBackend.markMessagesRead(chatId),
    []
  );

  const setTypingStatus = useCallback(
    (chatId: string, isTyping: boolean) => ecoShareBackend.setTypingStatus(chatId, isTyping),
    []
  );

  const subscribeToLiveLocation = useCallback(
    (requestId: string, cb: (locs: LiveLocation[]) => void) =>
      ecoShareBackend.subscribeToLiveLocation(requestId, cb),
    []
  );

  const updateLiveLocation = useCallback(
    (requestId: string, lat: number, lng: number) =>
      ecoShareBackend.updateLiveLocation(requestId, lat, lng),
    []
  );

  const toggleSaveDonation = useCallback(
    (donationId: string) => ecoShareBackend.toggleSaveDonation(donationId),
    []
  );

  const createWishlist = useCallback(
    (name: string, category: string, notes: string) =>
      ecoShareBackend.createWishlist(name, category, notes),
    []
  );

  const toggleWishlistDonation = useCallback(
    (wishlistId: string, donationId: string) =>
      ecoShareBackend.toggleWishlistDonation(wishlistId, donationId),
    []
  );

  const deleteWishlist = useCallback(
    (wishlistId: string) => ecoShareBackend.deleteWishlist(wishlistId),
    []
  );

  const markNotificationsRead = useCallback(() => ecoShareBackend.markNotificationsRead(), []);

  const submitReport = useCallback(
    (targetId: string, targetType: 'user' | 'donation', reason: string) =>
      ecoShareBackend.submitReport(targetId, targetType, reason),
    []
  );

  const resolveReport = useCallback(
    (reportId: string) => ecoShareBackend.resolveReport(reportId),
    []
  );

  const updateUserRole = useCallback(
    (uid: string, role: UserRole) => ecoShareBackend.updateUserRole(uid, role),
    []
  );

  const toggleUserVerified = useCallback(
    (uid: string, verified: boolean) => ecoShareBackend.toggleUserVerified(uid, verified),
    []
  );

  return (
    <DataContext.Provider
      value={{
        donations,
        requests,
        requestStatusLogs,
        approvals,
        chats,
        notifications,
        savedDonationIds,
        wishlists,
        reports,
        allUsers,
        loadingData,
        userCoordinates,
        searchHistory,
        recordSearchQuery,
        compressImage,
        addDonation,
        verifyDonation,
        deleteDonation,
        createRequest,
        handleRequestDecision,
        completeRequest,
        subscribeToChatMessages,
        sendMessage,
        markMessagesRead,
        setTypingStatus,
        subscribeToLiveLocation,
        updateLiveLocation,
        toggleSaveDonation,
        createWishlist,
        toggleWishlistDonation,
        deleteWishlist,
        markNotificationsRead,
        submitReport,
        resolveReport,
        updateUserRole,
        toggleUserVerified,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
