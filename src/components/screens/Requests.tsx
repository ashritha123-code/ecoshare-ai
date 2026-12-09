'use client';

import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import GlassCard from '../ui/GlassCard';
import {
  Check,
  X,
  ChevronRight,
  Landmark,
  Calendar,
  MapPin,
  Phone,
  MessageSquare,
  Navigation,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface RequestsProps {
  onSelectChat: (chatId: string) => void;
  onSelectMap: (requestId: string) => void;
  setActiveTab: (tab: string) => void;
}

export default function Requests({ onSelectChat, onSelectMap, setActiveTab }: RequestsProps) {
  const { currentUser } = useAuth();
  const {
    requests,
    requestStatusLogs,
    donations,
    chats,
    handleRequestDecision,
    completeRequest,
  } = useData();

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [subTab, setSubTab] = useState<'incoming' | 'sent'>(
    currentUser?.role === 'donor' ? 'incoming' : 'sent'
  );

  const incomingRequests = useMemo(() => {
    if (!currentUser) return [];
    return requests.filter((r) => r.donorId === currentUser.uid);
  }, [requests, currentUser]);

  const sentRequests = useMemo(() => {
    if (!currentUser) return [];
    return requests.filter((r) => r.receiverId === currentUser.uid);
  }, [requests, currentUser]);

  const displayedRequests = subTab === 'incoming' ? incomingRequests : sentRequests;

  const selectedRequest = useMemo(() => {
    return requests.find((r) => r.id === selectedRequestId);
  }, [requests, selectedRequestId]);

  const selectedDonation = useMemo(() => {
    if (!selectedRequest) return null;
    return donations.find((d) => d.id === selectedRequest.donationId);
  }, [donations, selectedRequest]);

  const selectedLogs = useMemo(() => {
    if (!selectedRequestId) return [];
    return requestStatusLogs.filter((l) => l.requestId === selectedRequestId);
  }, [requestStatusLogs, selectedRequestId]);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20';
      case 'accepted':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
      case 'rejected':
        return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20';
      case 'completed':
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500';
    }
  };

  const handleAccept = async (id: string) => {
    await handleRequestDecision(
      id,
      'accepted',
      pickupInstructions.trim() || 'Ring bell or message upon arrival.'
    );
    setPickupInstructions('');
  };

  const handleReject = async (id: string) => {
    await handleRequestDecision(id, 'rejected');
  };

  const handleComplete = async (id: string) => {
    await completeRequest(id);
  };

  const jumpToChat = (reqId: string) => {
    const chat = chats.find((c) => c.requestId === reqId);
    if (chat) {
      onSelectChat(chat.id);
      setActiveTab('chats');
    }
  };

  const isDonorOfSelected = selectedRequest?.donorId === currentUser?.uid;

  return (
    <div className="space-y-6">
      {/* 1. REQUEST LISTINGS WITH SENT / INCOMING TABS */}
      {!selectedRequestId && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black tracking-tight">Request Management</h1>
              <p className="text-xs text-neutral-500 font-semibold mt-1">
                Track sent requests, approve incoming pickups, and unlock communication
              </p>
            </div>

            <div className="flex bg-neutral-100 dark:bg-neutral-900 p-1 rounded-xl border border-neutral-200/40 dark:border-neutral-800 self-start">
              <button
                onClick={() => setSubTab('sent')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  subTab === 'sent'
                    ? 'bg-emerald-500 text-white shadow'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                Sent Requests ({sentRequests.length})
              </button>
              <button
                onClick={() => setSubTab('incoming')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  subTab === 'incoming'
                    ? 'bg-emerald-500 text-white shadow'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                Incoming Requests ({incomingRequests.length})
              </button>
            </div>
          </div>

          {displayedRequests.length === 0 ? (
            <GlassCard className="p-8 text-center text-neutral-500 text-xs">
              No {subTab} requests to display yet.
            </GlassCard>
          ) : (
            <div className="space-y-3">
              {displayedRequests.map((req) => (
                <GlassCard
                  key={req.id}
                  hoverable
                  onClick={() => setSelectedRequestId(req.id)}
                  className="p-5 flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center space-x-4 min-w-0">
                    <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-2xl">
                      <Landmark className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-extrabold truncate text-neutral-900 dark:text-white">
                        {req.donationTitle}
                      </h3>
                      <div className="flex items-center space-x-2 text-[10px] text-gray-500 mt-1 font-semibold">
                        <span>
                          {subTab === 'incoming'
                            ? `Requested by ${req.receiverName}`
                            : `Offered by ${req.donorName}`}
                        </span>
                        <span>•</span>
                        <span className="flex items-center space-x-0.5">
                          <Calendar className="w-3 h-3 text-neutral-400" />
                          <span>{new Date(req.createdAt).toLocaleDateString()}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${getStatusStyle(
                        req.status
                      )}`}
                    >
                      {req.status}
                    </span>
                    <ChevronRight className="w-4 h-4 text-neutral-400" />
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. REQUEST STATUS DETAILS & TIMELINE VIEW */}
      {selectedRequestId && selectedRequest && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedRequestId(null)}
              className="text-xs font-bold text-neutral-400 hover:text-emerald-500"
            >
              ← Back to Requests
            </button>
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${getStatusStyle(
                selectedRequest.status
              )}`}
            >
              {selectedRequest.status}
            </span>
          </div>

          <GlassCard className="p-6 space-y-4">
            <div>
              <h2 className="text-lg font-black">{selectedRequest.donationTitle}</h2>
              <p className="text-xs text-gray-500 mt-1 font-medium">
                {isDonorOfSelected
                  ? `Request sent by ${selectedRequest.receiverName}`
                  : `Donation by ${selectedRequest.donorName}`}
              </p>
              {selectedRequest.note && (
                <p className="text-xs mt-2 p-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-900">
                  <span className="font-bold">Receiver Note:</span> {selectedRequest.note}
                </p>
              )}
            </div>

            {isDonorOfSelected && selectedRequest.status === 'pending' && (
              <div className="space-y-3 border-t border-neutral-200/50 dark:border-neutral-800/50 pt-4">
                <div>
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    Pickup Instructions (Revealed on approval)
                  </label>
                  <input
                    type="text"
                    value={pickupInstructions}
                    onChange={(e) => setPickupInstructions(e.target.value)}
                    placeholder="e.g. Ring bell at side gate, ask for Sarah..."
                    className="w-full mt-1 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => handleReject(selectedRequest.id)}
                    className="py-3 bg-rose-500/10 hover:bg-rose-500/20 active:scale-95 text-rose-500 border border-rose-500/20 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2"
                  >
                    <X className="w-4 h-4" />
                    <span>Reject Request</span>
                  </button>
                  <button
                    onClick={() => handleAccept(selectedRequest.id)}
                    className="py-3 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/15"
                  >
                    <Check className="w-4 h-4" />
                    <span>Accept & Unlock</span>
                  </button>
                </div>
              </div>
            )}

            {isDonorOfSelected && selectedRequest.status === 'accepted' && (
              <div className="border-t border-neutral-200/50 dark:border-neutral-800/50 pt-4">
                <button
                  onClick={() => handleComplete(selectedRequest.id)}
                  className="w-full py-3.5 bg-blue-500 hover:bg-blue-600 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 shadow-lg shadow-blue-500/15"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Mark Pickup as Completed</span>
                </button>
              </div>
            )}
          </GlassCard>

          {/* Timeline Tracking View */}
          <GlassCard className="p-6">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 mb-6">
              Request Status Timeline
            </h3>
            <div className="relative border-l-2 border-neutral-200 dark:border-emerald-950/40 pl-6 ml-3 space-y-8">
              <div className="relative">
                <div className="absolute -left-[31px] top-0.5 p-1 bg-emerald-500 rounded-full text-white">
                  <Check className="w-2.5 h-2.5" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold">Request Sent</h4>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Submitted on {new Date(selectedRequest.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="relative">
                <div
                  className={`absolute -left-[31px] top-0.5 p-1 rounded-full text-white ${
                    ['accepted', 'completed'].includes(selectedRequest.status)
                      ? 'bg-emerald-500'
                      : selectedRequest.status === 'rejected'
                      ? 'bg-rose-500'
                      : 'bg-neutral-300 dark:bg-neutral-800'
                  }`}
                >
                  {selectedRequest.status === 'rejected' ? (
                    <X className="w-2.5 h-2.5" />
                  ) : ['accepted', 'completed'].includes(selectedRequest.status) ? (
                    <Check className="w-2.5 h-2.5" />
                  ) : (
                    <div className="w-2.5 h-2.5" />
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-extrabold">Donor Approval</h4>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {selectedRequest.status === 'accepted' || selectedRequest.status === 'completed'
                      ? 'Donor accepted and unlocked chat, contact details & live map'
                      : selectedRequest.status === 'rejected'
                      ? 'Request was rejected'
                      : 'Waiting for donor approval'}
                  </p>
                </div>
              </div>

              <div className="relative">
                <div
                  className={`absolute -left-[31px] top-0.5 p-1 rounded-full text-white ${
                    selectedRequest.status === 'accepted'
                      ? 'bg-amber-500'
                      : selectedRequest.status === 'completed'
                      ? 'bg-emerald-500'
                      : 'bg-neutral-300 dark:bg-neutral-800'
                  }`}
                >
                  {selectedRequest.status === 'completed' ? (
                    <Check className="w-2.5 h-2.5" />
                  ) : (
                    <div className="w-2.5 h-2.5" />
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-extrabold">Pickup & Live Tracking</h4>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Real-time chat and live location sharing
                  </p>
                </div>
              </div>

              <div className="relative">
                <div
                  className={`absolute -left-[31px] top-0.5 p-1 rounded-full text-white ${
                    selectedRequest.status === 'completed'
                      ? 'bg-emerald-500'
                      : 'bg-neutral-300 dark:bg-neutral-800'
                  }`}
                >
                  {selectedRequest.status === 'completed' ? (
                    <Check className="w-2.5 h-2.5" />
                  ) : (
                    <div className="w-2.5 h-2.5" />
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-extrabold">Completed</h4>
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    Resource successfully handed over
                  </p>
                </div>
              </div>
            </div>

            {selectedLogs.length > 0 && (
              <div className="mt-6 pt-4 border-t border-neutral-200/40 dark:border-neutral-800/40 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-gray-400">Audit Log</span>
                {selectedLogs.map((log) => (
                  <div key={log.id} className="text-[10px] text-gray-500 flex justify-between">
                    <span>
                      [{log.status.toUpperCase()}] {log.note}
                    </span>
                    <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          {/* LOCKED BANNER BEFORE APPROVAL */}
          {selectedRequest.status === 'pending' && (
            <GlassCard className="p-5 border border-amber-500/20 bg-amber-500/5 flex items-center space-x-3">
              <Lock className="w-5 h-5 text-amber-500 shrink-0" />
              <div className="text-xs text-amber-700 dark:text-amber-300">
                <span className="font-bold">Waiting for Donor Approval:</span> Chat, contact
                information, pickup instructions, and live location sharing remain locked until
                accepted.
              </div>
            </GlassCard>
          )}

          {/* UNLOCKED DETAILS (Accepted / Completed State) */}
          {['accepted', 'completed'].includes(selectedRequest.status) && selectedDonation && (
            <div className="space-y-4">
              <GlassCard className="p-6 border border-emerald-500/20 bg-emerald-500/5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-4">
                  Unlocked Pickup Information
                </h3>

                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[9px] text-gray-400 font-bold uppercase">
                        Pickup Location Address
                      </div>
                      <div className="text-xs font-bold mt-0.5">
                        {selectedDonation.location || selectedDonation.pickupAddress}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <Phone className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[9px] text-gray-400 font-bold uppercase">
                        Contact Information
                      </div>
                      <div className="text-xs font-bold mt-0.5">
                        {selectedDonation.contactInfo || 'Coordinate via unlocked chat'}
                      </div>
                    </div>
                  </div>

                  {selectedRequest.pickupInstructions && (
                    <div className="p-3 rounded-xl bg-white/60 dark:bg-darkCard/60 text-xs">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        Instructions:{' '}
                      </span>
                      {selectedRequest.pickupInstructions}
                    </div>
                  )}
                </div>
              </GlassCard>

              <div className="grid grid-cols-2 gap-4 pb-8">
                <button
                  onClick={() => jumpToChat(selectedRequest.id)}
                  className="py-3 bg-white dark:bg-darkCard hover:bg-neutral-50 dark:hover:bg-neutral-900 border border-neutral-200/50 dark:border-emerald-500/10 rounded-2xl text-xs font-bold flex items-center justify-center space-x-2"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-500" />
                  <span>Open Chat Room</span>
                </button>
                <button
                  onClick={() => onSelectMap(selectedRequest.id)}
                  className="py-3 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white rounded-2xl text-xs font-bold flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/15"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Live Pickup Map</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
