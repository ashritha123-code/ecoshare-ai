'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { predictCategory } from '../../services/ai';
import { calculateDistance, formatDistance } from '../../services/maps';
import GlassCard from '../ui/GlassCard';
import {
  Sparkles,
  Calendar,
  Clock,
  MapPin,
  Phone,
  User,
  Send,
  Bookmark,
  ShieldAlert,
  CheckCircle,
  Upload,
  Flag,
  MessageSquare,
  Navigation,
  ShieldCheck,
  Package,
  Trash2,
} from 'lucide-react';

interface DonationSystemProps {
  viewMode: 'add' | 'details';
  selectedResourceId?: string;
  onBackToDashboard: () => void;
  onOpenChat?: (chatId: string) => void;
  onOpenMap?: (requestId: string) => void;
}

export default function DonationSystem({
  viewMode,
  selectedResourceId,
  onBackToDashboard,
  onOpenChat,
  onOpenMap,
}: DonationSystemProps) {
  const { currentUser } = useAuth();
  const {
    donations,
    chats,
    addDonation,
    createRequest,
    requests,
    savedDonationIds,
    toggleSaveDonation,
    compressImage,
    userCoordinates,
    submitReport,
  } = useData();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Food');
  const [condition, setCondition] = useState('Good');
  const [quantity, setQuantity] = useState('');
  const [location, setLocation] = useState(currentUser?.address || '');
  const [availabilityTime, setAvailabilityTime] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [contactInfo, setContactInfo] = useState(currentUser?.phone || '');
  const [compressedImageUrl, setCompressedImageUrl] = useState('');
  const [imageSizeKb, setImageSizeKb] = useState<number>(0);
  const [compressingImage, setCompressingImage] = useState(false);

  const [requestNote, setRequestNote] = useState('');
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const [aiSuggestedCat, setAiSuggestedCat] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    if (title || description) {
      setAiSuggestedCat(predictCategory(title, description));
    } else {
      setAiSuggestedCat('');
    }
  }, [title, description]);

  const triggerToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCompressingImage(true);
    try {
      const base64Url = await compressImage(file);
      setCompressedImageUrl(base64Url);
      setImageSizeKb(Math.round(base64Url.length / 1024));
      triggerToast('success', 'Image compressed and ready for Firestore.');
    } catch (err: unknown) {
      triggerToast('error', err instanceof Error ? err.message : 'Image compression failed.');
    } finally {
      setCompressingImage(false);
      e.target.value = '';
    }
  };

  const handleAddDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !category || !condition || !location.trim()) {
      triggerToast(
        'error',
        'Please fill in Title, Description, Category, Condition, and Location.'
      );
      return;
    }

    setLoading(true);
    try {
      await addDonation({
        title: title.trim(),
        description: description.trim(),
        category,
        condition,
        location: location.trim(),
        imageUrl: compressedImageUrl || '',
        quantity: quantity.trim() || undefined,
        availabilityTime: availabilityTime.trim() || 'Flexible pickup',
        expiryDate: expiryDate ? new Date(expiryDate).toISOString() : undefined,
        contactInfo: contactInfo.trim() || currentUser?.phone || undefined,
        coordinates: userCoordinates,
      });
      triggerToast('success', 'Item posted to Firestore successfully!');
      setTimeout(() => {
        onBackToDashboard();
      }, 900);
    } catch (err: unknown) {
      triggerToast('error', err instanceof Error ? err.message : 'Failed to post item.');
    } finally {
      setLoading(false);
    }
  };

  const resource = donations.find((d) => d.id === selectedResourceId);
  const distance =
    resource && resource.coordinates
      ? calculateDistance(userCoordinates, resource.coordinates)
      : null;

  const requestInfo = requests.find(
    (r) => r.donationId === selectedResourceId && r.receiverId === currentUser?.uid
  );

  const isOwner = !!resource && resource.donorId === currentUser?.uid;
  const isUnlocked =
    isOwner || requestInfo?.status === 'accepted' || requestInfo?.status === 'completed';

  const unlockedChat = requestInfo
    ? chats.find((c) => c.requestId === requestInfo.id)
    : undefined;

  const handleRequestResource = async () => {
    if (!selectedResourceId) return;
    setLoading(true);
    try {
      await createRequest(selectedResourceId, requestNote.trim() || undefined);
      triggerToast('success', 'Your pickup request has been sent! Waiting for donor approval.');
    } catch (err: unknown) {
      triggerToast('error', err instanceof Error ? err.message : 'Failed to send request.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resource || !reportReason.trim()) return;
    try {
      await submitReport(resource.id, 'donation', reportReason.trim());
      setShowReportForm(false);
      setReportReason('');
      triggerToast('success', 'Report submitted to NGO/Admin moderation.');
    } catch (err: unknown) {
      triggerToast('error', err instanceof Error ? err.message : 'Failed to submit report.');
    }
  };

  const detailImage = resource ? resource.imageUrl || resource.images?.[0] || '' : '';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {toast && (
        <div
          className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2 px-4 py-3 rounded-2xl shadow-xl text-white backdrop-blur-md transition-all ${
            toast.type === 'success' ? 'bg-emerald-500/90' : 'bg-rose-500/90'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <ShieldAlert className="w-5 h-5" />
          )}
          <span className="text-xs font-bold font-sans">{toast.msg}</span>
        </div>
      )}

      {/* + POST / DONATE ITEM FORM */}
      {viewMode === 'add' && (
        <GlassCard className="p-8 border border-neutral-200/50 dark:border-emerald-500/10">
          <div className="flex items-center justify-between pb-6 border-b border-neutral-200/50 dark:border-neutral-800/50 mb-6">
            <div>
              <h2 className="text-xl font-black text-neutral-900 dark:text-white">
                Post / Donate Item
              </h2>
              <p className="text-xs text-neutral-500 font-semibold mt-1">
                Publish a real item directly to Firestore for community sharing
              </p>
            </div>
            <button
              onClick={onBackToDashboard}
              className="text-xs font-bold text-neutral-400 hover:text-emerald-500"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleAddDonation} className="space-y-4">
            {/* Client-Side Canvas Base64 Image Uploader */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Upload Item Photo (Optional, compressed &lt; 200 KB)
              </label>
              <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-emerald-500/30 rounded-2xl bg-emerald-500/5 hover:bg-emerald-500/10 cursor-pointer transition-colors">
                <Upload className="w-5 h-5 text-emerald-500 mb-1" />
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {compressingImage ? 'Compressing image...' : 'Click to select an image'}
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5">
                  Resized client-side (max 600px JPEG) and stored in Firestore
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelect}
                  className="hidden"
                />
              </label>

              {compressedImageUrl && (
                <div className="flex items-center space-x-3 pt-1">
                  <img
                    src={compressedImageUrl}
                    alt="Compressed preview"
                    className="w-20 h-20 rounded-xl object-cover border border-emerald-500/20"
                  />
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      Preview ready ({imageSizeKb} KB)
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCompressedImageUrl('');
                        setImageSizeKb(0);
                      }}
                      className="text-[11px] font-bold text-rose-500 flex items-center space-x-1 hover:underline"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove photo</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fresh home-cooked meals or NCERT Class 10 Books"
                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-xs focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Description *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe contents, quantity, packaging, and pickup notes..."
                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-xs focus:outline-none resize-none"
              />
            </div>

            {aiSuggestedCat && aiSuggestedCat !== category && (
              <div
                onClick={() => setCategory(aiSuggestedCat)}
                className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl cursor-pointer hover:bg-emerald-500/25 transition-all flex items-center justify-between"
              >
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    Suggested Category: <span className="underline">{aiSuggestedCat}</span>
                  </span>
                </div>
                <span className="text-[9px] uppercase font-black bg-emerald-500 text-white px-2 py-0.5 rounded-full">
                  Apply
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-3 text-xs focus:outline-none"
                >
                  <option value="Food">Food</option>
                  <option value="Clothes">Clothes</option>
                  <option value="Books">Books</option>
                  <option value="Medicines">Medicines</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Condition *
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-3 text-xs focus:outline-none"
                >
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Good">Good</option>
                  <option value="Fresh / Unopened">Fresh / Unopened</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Pickup Location *
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Indiranagar, Bengaluru"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Quantity (Optional)
                </label>
                <input
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g. 5 packets, 2 kg, 1 box"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Availability Time
                </label>
                <input
                  type="text"
                  value={availabilityTime}
                  onChange={(e) => setAvailabilityTime(e.target.value)}
                  placeholder="e.g. 6 PM - 9 PM"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Expiry Date (Optional)
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Contact Phone (Masked until approval)
              </label>
              <input
                type="text"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-xs focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || compressingImage}
              className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-xs transition-all mt-4"
            >
              <span>{loading ? 'Posting to Firestore...' : 'Submit Donation'}</span>
            </button>
          </form>
        </GlassCard>
      )}

      {/* RESOURCE DETAILS VIEW */}
      {viewMode === 'details' && resource && (
        <div className="space-y-6">
          <GlassCard className="overflow-hidden border border-neutral-200/50 dark:border-emerald-500/10">
            <div className="relative h-64 w-full bg-emerald-500/5 flex items-center justify-center">
              {detailImage ? (
                <img
                  src={detailImage}
                  alt={resource.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center text-emerald-500/60">
                  <Package className="w-14 h-14 mb-2" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {resource.category}
                  </span>
                </div>
              )}

              <button
                onClick={onBackToDashboard}
                className="absolute top-4 left-4 px-3 py-1.5 bg-black/75 hover:bg-black/90 text-white rounded-xl text-xs font-bold transition-all"
              >
                Back
              </button>

              <div className="absolute top-4 right-4 flex space-x-2">
                <span className="bg-emerald-500 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  {resource.category}
                </span>
                {resource.verified && (
                  <span className="bg-blue-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center space-x-1">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Verified</span>
                  </span>
                )}
                {!isOwner && (
                  <button
                    onClick={() => toggleSaveDonation(resource.id)}
                    className="p-2 bg-black/75 hover:bg-black/90 rounded-full text-white"
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        savedDonationIds.includes(resource.id)
                          ? 'fill-emerald-500 text-emerald-500'
                          : ''
                      }`}
                    />
                  </button>
                )}
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h1 className="text-xl font-black text-neutral-900 dark:text-white">
                    {resource.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-gray-500 font-medium">
                    <User className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Listed by {resource.donorName}</span>
                    {resource.condition && (
                      <>
                        <span>•</span>
                        <span>Condition: {resource.condition}</span>
                      </>
                    )}
                    {resource.quantity && (
                      <>
                        <span>•</span>
                        <span>Qty: {resource.quantity}</span>
                      </>
                    )}
                  </div>
                </div>
                {!isOwner && (
                  <button
                    onClick={() => setShowReportForm(!showReportForm)}
                    className="p-2 rounded-xl text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                    title="Report listing"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                )}
              </div>

              {showReportForm && (
                <form
                  onSubmit={handleSubmitReport}
                  className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-2"
                >
                  <label className="text-[10px] font-bold text-rose-500 uppercase">
                    Report Listing Reason
                  </label>
                  <input
                    type="text"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Describe safety, expiry, or policy issue..."
                    className="w-full bg-white dark:bg-neutral-900 border border-rose-500/20 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  />
                  <div className="flex justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowReportForm(false)}
                      className="text-[11px] font-bold text-gray-400 px-3 py-1"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="text-[11px] font-bold bg-rose-500 text-white px-3 py-1 rounded-lg"
                    >
                      Submit Report
                    </button>
                  </div>
                </form>
              )}

              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
                  Description
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 leading-relaxed">
                  {resource.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-neutral-200/50 dark:border-neutral-800/50 pt-4">
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-emerald-500" />
                  <div>
                    <div className="text-[9px] text-gray-400 font-bold uppercase">
                      {distance !== null ? 'Distance from You' : 'Area'}
                    </div>
                    <div className="text-xs font-bold">
                      {distance !== null ? formatDistance(distance) : resource.location}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-emerald-500" />
                  <div>
                    <div className="text-[9px] text-gray-400 font-bold uppercase">
                      {resource.expiryDate ? 'Expires On' : 'Posted On'}
                    </div>
                    <div className="text-xs font-bold">
                      {resource.expiryDate
                        ? new Date(resource.expiryDate).toLocaleDateString('en-IN')
                        : new Date(resource.createdAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              {resource.availabilityTime && (
                <div className="flex items-center space-x-2 border-t border-neutral-200/50 dark:border-neutral-800/50 pt-4">
                  <Clock className="w-4 h-4 text-emerald-500" />
                  <div>
                    <div className="text-[9px] text-gray-400 font-bold uppercase">Pickup Window</div>
                    <div className="text-xs font-bold">{resource.availabilityTime}</div>
                  </div>
                </div>
              )}
            </div>
          </GlassCard>

          {!isUnlocked ? (
            <>
              <GlassCard className="p-5 border border-amber-500/20 bg-amber-500/5">
                <div className="flex items-start space-x-3">
                  <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-extrabold text-amber-800 dark:text-amber-400">
                      Privacy Protection Active
                    </h4>
                    <p className="text-[11px] text-amber-700/80 dark:text-amber-500/70 mt-1 leading-relaxed">
                      Donor contact info, exact pickup address, chat, and live location sharing stay
                      locked until the donor approves your request.
                    </p>
                  </div>
                </div>
              </GlassCard>

              <GlassCard className="p-6">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400 mb-3">
                  Donor Location &amp; Contact
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3 text-xs">
                    <MapPin className="w-4 h-4 text-neutral-400" />
                    <span className="text-gray-400 font-semibold italic">
                      Exact address locked until donor approval
                    </span>
                  </div>
                  <div className="flex items-center space-x-3 text-xs">
                    <Phone className="w-4 h-4 text-neutral-400" />
                    <span className="text-gray-400 font-semibold italic">
                      Contact phone locked until donor approval
                    </span>
                  </div>
                </div>
              </GlassCard>
            </>
          ) : (
            <GlassCard className="p-6 border border-emerald-500/25 bg-emerald-500/5 space-y-4">
              <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
                <h3 className="text-xs font-black uppercase tracking-wider">
                  Unlocked Pickup &amp; Contact Details
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center space-x-3">
                  <MapPin className="w-4 h-4 text-emerald-500" />
                  <span className="font-bold">
                    {resource.location || resource.pickupAddress}
                  </span>
                </div>
                {resource.contactInfo && (
                  <div className="flex items-center space-x-3">
                    <Phone className="w-4 h-4 text-emerald-500" />
                    <span className="font-bold">{resource.contactInfo}</span>
                  </div>
                )}
                {requestInfo?.pickupInstructions && (
                  <div className="p-3 rounded-xl bg-white/70 dark:bg-darkCard/70 text-[11px]">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      Pickup Instructions:{' '}
                    </span>
                    {requestInfo.pickupInstructions}
                  </div>
                )}
              </div>

              {requestInfo && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {unlockedChat && onOpenChat && (
                    <button
                      onClick={() => onOpenChat(unlockedChat.id)}
                      className="py-2.5 bg-white dark:bg-darkCard border border-emerald-500/20 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
                    >
                      <MessageSquare className="w-4 h-4 text-emerald-500" />
                      <span>Open Chat</span>
                    </button>
                  )}
                  {onOpenMap && (
                    <button
                      onClick={() => onOpenMap(requestInfo.id)}
                      className="py-2.5 bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>Live Location</span>
                    </button>
                  )}
                </div>
              )}
            </GlassCard>
          )}

          {currentUser && !isOwner && (
            <div className="pb-8 space-y-3">
              {requestInfo ? (
                <div
                  className={`w-full text-center py-4 rounded-2xl text-xs font-extrabold flex items-center justify-center space-x-2 border ${
                    requestInfo.status === 'pending'
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-500'
                      : requestInfo.status === 'accepted'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                      : 'bg-rose-500/10 border-rose-500/20 text-rose-500'
                  }`}
                >
                  <span>Request Status: {requestInfo.status.toUpperCase()}</span>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="Optional note for donor (e.g. pickup time estimate)..."
                    className="w-full bg-white dark:bg-darkCard border border-neutral-200/50 dark:border-emerald-500/10 rounded-xl px-4 py-3 text-xs focus:outline-none"
                  />
                  <button
                    onClick={handleRequestResource}
                    disabled={loading}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 disabled:opacity-50 text-white font-bold py-4 rounded-2xl text-sm flex items-center justify-center space-x-2 transition-all shadow-lg shadow-emerald-500/15"
                  >
                    <Send className="w-4 h-4" />
                    <span>{loading ? 'Sending Request...' : 'Send Pickup Request'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
