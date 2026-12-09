'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { LiveLocation } from '../../types';
import { calculateDistance, estimateDuration, formatDistance } from '../../services/maps';
import MapView from '../MapView';
import GlassCard from '../ui/GlassCard';
import UserAvatar from '../ui/UserAvatar';
import {
  Clock,
  MapPin,
  Phone,
  MessageSquare,
  ShieldCheck,
  Lock,
  Radio,
} from 'lucide-react';

interface MapModulesProps {
  requestId: string;
  onBackToRequests: () => void;
  onSelectChat: (chatId: string) => void;
  setActiveTab: (tab: string) => void;
}

export default function MapModules({
  requestId,
  onBackToRequests,
  onSelectChat,
  setActiveTab,
}: MapModulesProps) {
  const { currentUser } = useAuth();
  const {
    requests,
    donations,
    chats,
    userCoordinates,
    subscribeToLiveLocation,
    updateLiveLocation,
  } = useData();

  const [liveLocations, setLiveLocations] = useState<LiveLocation[]>([]);
  const [sharingLive, setSharingLive] = useState(false);

  const activeRequest = useMemo(() => {
    return requests.find((r) => r.id === requestId);
  }, [requests, requestId]);

  const activeDonation = useMemo(() => {
    if (!activeRequest) return null;
    return donations.find((d) => d.id === activeRequest.donationId);
  }, [donations, activeRequest]);

  const isUnlocked =
    activeRequest?.status === 'accepted' || activeRequest?.status === 'completed';

  useEffect(() => {
    if (!requestId || !isUnlocked) return;
    return subscribeToLiveLocation(requestId, setLiveLocations);
  }, [requestId, isUnlocked, subscribeToLiveLocation]);

  useEffect(() => {
    if (!sharingLive || !requestId || !isUnlocked) return;
    if (typeof window === 'undefined' || !('geolocation' in navigator)) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        updateLiveLocation(requestId, pos.coords.latitude, pos.coords.longitude).catch(
          () => {}
        );
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [sharingLive, requestId, isUnlocked, updateLiveLocation]);

  const donorCoords = activeDonation?.coordinates || userCoordinates;
  const receiverLive = liveLocations.find((l) => l.userId !== activeRequest?.donorId);
  const liveCourierLoc = receiverLive
    ? { lat: receiverLive.lat, lng: receiverLive.lng }
    : null;

  const distKm = calculateDistance(donorCoords, liveCourierLoc || userCoordinates);
  const etaText = estimateDuration(distKm);

  const jumpToChat = () => {
    if (!activeRequest) return;
    const chat = chats.find((c) => c.requestId === activeRequest.id);
    if (chat) {
      onSelectChat(chat.id);
      setActiveTab('chats');
    }
  };

  if (!activeRequest || !isUnlocked) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <button
          onClick={onBackToRequests}
          className="text-xs font-bold text-neutral-400 hover:text-emerald-500"
        >
          ← Back to Requests
        </button>
        <GlassCard className="p-8 text-center space-y-3 border border-amber-500/20 bg-amber-500/5">
          <Lock className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-base font-black">Live Location Sharing Locked</h2>
          <p className="text-xs text-neutral-500 max-w-md mx-auto">
            Live GPS tracking and route navigation unlock automatically once the donor approves the
            request.
          </p>
        </GlassCard>
      </div>
    );
  }

  const counterpartyName =
    currentUser?.uid === activeRequest.donorId
      ? activeRequest.receiverName
      : activeRequest.donorName;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToRequests}
          className="text-xs font-bold text-neutral-400 hover:text-emerald-500"
        >
          ← Back to Request Details
        </button>
        <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center space-x-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Approved Pickup Route</span>
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-xl font-black text-neutral-900 dark:text-white">
              Live Pickup Tracking
            </h2>
            <p className="text-xs text-neutral-500 font-semibold mt-1">
              Donation: &ldquo;{activeRequest.donationTitle}&rdquo; • {formatDistance(distKm)} away
            </p>
          </div>
          <button
            onClick={() => {
              const next = !sharingLive;
              setSharingLive(next);
              if (next) {
                updateLiveLocation(requestId, userCoordinates.lat, userCoordinates.lng).catch(
                  () => {}
                );
              }
            }}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
              sharingLive
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border border-neutral-200/50 dark:border-neutral-800'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${sharingLive ? 'animate-pulse' : ''}`} />
            <span>{sharingLive ? 'Sharing Live GPS' : 'Share My Live GPS'}</span>
          </button>
        </div>

        <MapView
          startLoc={donorCoords}
          endLoc={userCoordinates}
          liveCourierLoc={liveCourierLoc}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <GlassCard className="p-4 flex flex-col justify-between">
          <div className="flex items-center space-x-2 text-[10px] text-gray-500 font-bold uppercase tracking-wider">
            <Clock className="w-3.5 h-3.5 text-emerald-500" />
            <span>Estimated ETA</span>
          </div>
          <span className="text-lg font-black mt-2">{etaText}</span>
        </GlassCard>

        <GlassCard className="p-4 flex flex-col justify-between">
          <div className="flex items-center space-x-2 text-[10px] text-gray-500 font-bold uppercase tracking-wider">
            <MapPin className="w-3.5 h-3.5 text-emerald-500" />
            <span>Pickup Address</span>
          </div>
          <span className="text-xs font-bold mt-2 truncate max-w-[220px]">
            {activeDonation?.location || activeDonation?.pickupAddress || 'Approved Address'}
          </span>
        </GlassCard>
      </div>

      <GlassCard className="p-4 flex items-center justify-between border border-emerald-500/10">
        <div className="flex items-center space-x-3">
          <UserAvatar name={counterpartyName} className="w-10 h-10" />
          <div>
            <div className="text-xs font-black">{counterpartyName}</div>
            <div className="text-[10px] text-gray-500 font-semibold mt-0.5">
              {currentUser?.uid === activeRequest.donorId ? 'Approved Receiver' : 'Verified Donor'}
            </div>
          </div>
        </div>

        <div className="flex space-x-2">
          {activeDonation?.contactInfo && (
            <a
              href={`tel:${activeDonation.contactInfo}`}
              className="p-2.5 bg-neutral-100 dark:bg-neutral-850 hover:bg-neutral-200 text-neutral-500 rounded-xl transition-colors shrink-0"
            >
              <Phone className="w-4 h-4" />
            </a>
          )}
          <button
            onClick={jumpToChat}
            className="p-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-md shadow-emerald-500/10 transition-all"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
