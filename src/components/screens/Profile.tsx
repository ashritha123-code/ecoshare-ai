'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import GlassCard from '../ui/GlassCard';
import UserAvatar from '../ui/UserAvatar';
import {
  Mail,
  Phone,
  MapPin,
  Edit3,
  Save,
  LogOut,
  CheckCircle,
  Award,
  Upload,
} from 'lucide-react';

interface ProfileProps {
  onBackToDashboard: () => void;
  onSelectResource?: (id: string) => void;
  onSelectChat?: (chatId: string) => void;
}

export default function Profile({
  onSelectResource,
  onSelectChat,
}: ProfileProps) {
  const { currentUser, updateProfile, logout } = useAuth();
  const { donations, requests, savedDonationIds, chats, compressImage } = useData();

  const [isEditing, setIsEditing] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<
    'overview' | 'donations' | 'requests' | 'saved' | 'chats'
  >('overview');

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setPhone(currentUser.phone);
      setAddress(currentUser.address);
      setAvatarUrl(currentUser.avatarUrl);
    }
  }, [currentUser]);

  const myDonations = useMemo(
    () => (currentUser ? donations.filter((d) => d.donorId === currentUser.uid) : []),
    [donations, currentUser]
  );

  const myRequests = useMemo(
    () => (currentUser ? requests.filter((r) => r.receiverId === currentUser.uid) : []),
    [requests, currentUser]
  );

  const mySaved = useMemo(
    () => donations.filter((d) => savedDonationIds.includes(d.id)),
    [donations, savedDonationIds]
  );

  const profileStats = useMemo(() => {
    if (!currentUser) return { donationsCount: 0, requestsCount: 0, completedCount: 0 };
    const completedCount =
      currentUser.role === 'donor'
        ? myDonations.filter((d) => d.status === 'completed').length
        : myRequests.filter((r) => r.status === 'completed').length;

    return {
      donationsCount: myDonations.length,
      requestsCount: myRequests.length,
      completedCount,
    };
  }, [myDonations, myRequests, currentUser]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const base64 = await compressImage(file);
      setAvatarUrl(base64);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateProfile(name, phone, address, avatarUrl);
      setToast('Profile updated successfully!');
      setTimeout(() => setToast(null), 3000);
      setIsEditing(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2 px-4 py-3 bg-emerald-500/90 text-white rounded-2xl shadow-xl text-xs font-bold font-sans">
          <CheckCircle className="w-5 h-5" />
          <span>{toast}</span>
        </div>
      )}

      <GlassCard className="p-6 border border-neutral-200/50 dark:border-emerald-500/10">
        {!isEditing ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left space-y-4 sm:space-y-0 sm:space-x-6 pb-6 border-b border-neutral-200/50 dark:border-neutral-850">
              <UserAvatar
                src={currentUser?.avatarUrl}
                name={currentUser?.name}
                className="w-24 h-24 text-2xl"
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                  <div>
                    <h2 className="text-xl font-black text-neutral-900 dark:text-white">
                      {currentUser?.name}
                    </h2>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full inline-block mt-1 border bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                      {currentUser?.role} account
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 self-center sm:self-auto">
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center space-x-1 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-3 py-1.5 rounded-xl text-xs font-bold transition-all"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Profile</span>
                    </button>
                    <button
                      onClick={() => logout()}
                      className="flex items-center space-x-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 px-3 py-1.5 rounded-xl text-xs font-bold transition-all"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex space-x-2 overflow-x-auto pb-1">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'donations', label: `Donations (${myDonations.length})` },
                { id: 'requests', label: `Requests (${myRequests.length})` },
                { id: 'saved', label: `Saved (${mySaved.length})` },
                { id: 'chats', label: `Chats (${chats.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() =>
                    setActiveSubTab(
                      t.id as 'overview' | 'donations' | 'requests' | 'saved' | 'chats'
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    activeSubTab === t.id
                      ? 'bg-emerald-500 text-white'
                      : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-500'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeSubTab === 'overview' && (
              <>
                {profileStats.completedCount > 0 && (
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center space-x-3 text-emerald-600 dark:text-emerald-400">
                    <Award className="w-6 h-6 animate-bounce" />
                    <div>
                      <h4 className="text-xs font-black">Zero-Waste Champion</h4>
                      <p className="text-[10px] opacity-80 mt-0.5">
                        Successfully redistributed/rescued {profileStats.completedCount} item(s)!
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-4 pt-2">
                  <div className="flex items-start space-x-3 text-xs">
                    <Mail className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase">
                        Email Address
                      </span>
                      <div className="font-bold mt-0.5">{currentUser?.email || 'Not set'}</div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 text-xs">
                    <Phone className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase">
                        Phone Number
                      </span>
                      <div className="font-bold mt-0.5">{currentUser?.phone || 'Not set'}</div>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 text-xs">
                    <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[9px] text-gray-400 font-bold uppercase">
                        Primary Location Address
                      </span>
                      <div className="font-bold mt-0.5">{currentUser?.address || 'Not set'}</div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-neutral-200/50 dark:border-neutral-850 pt-6">
                  <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 mb-4">
                    Sharing Performance
                  </h3>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200/10 rounded-2xl">
                      <div className="text-[9px] text-gray-500 uppercase font-semibold">
                        Total Listed
                      </div>
                      <div className="text-lg font-black text-emerald-500 mt-1">
                        {profileStats.donationsCount}
                      </div>
                    </div>
                    <div className="p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200/10 rounded-2xl">
                      <div className="text-[9px] text-gray-500 uppercase font-semibold">
                        Total Requests
                      </div>
                      <div className="text-lg font-black text-blue-500 mt-1">
                        {profileStats.requestsCount}
                      </div>
                    </div>
                    <div className="p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200/10 rounded-2xl">
                      <div className="text-[9px] text-gray-500 uppercase font-semibold">
                        Rescues
                      </div>
                      <div className="text-lg font-black text-amber-500 mt-1">
                        {profileStats.completedCount}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeSubTab === 'donations' && (
              <div className="space-y-2">
                {myDonations.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">
                    You have not listed any items yet.
                  </p>
                ) : (
                  myDonations.map((d) => (
                    <div
                      key={d.id}
                      onClick={() => onSelectResource?.(d.id)}
                      className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 flex justify-between items-center cursor-pointer hover:bg-emerald-500/5"
                    >
                      <div>
                        <div className="text-xs font-bold">{d.title}</div>
                        <div className="text-[10px] text-gray-500">
                          {d.category} • {d.condition}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                        {d.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeSubTab === 'requests' && (
              <div className="space-y-2">
                {myRequests.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">No requests sent yet.</p>
                ) : (
                  myRequests.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 flex justify-between items-center"
                    >
                      <div>
                        <div className="text-xs font-bold">{r.donationTitle}</div>
                        <div className="text-[10px] text-gray-500">Donor: {r.donorName}</div>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500">
                        {r.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeSubTab === 'saved' && (
              <div className="space-y-2">
                {mySaved.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">No saved items yet.</p>
                ) : (
                  mySaved.map((d) => (
                    <div
                      key={d.id}
                      onClick={() => onSelectResource?.(d.id)}
                      className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 flex justify-between items-center cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-bold">{d.title}</div>
                        <div className="text-[10px] text-gray-500">{d.category}</div>
                      </div>
                      <span className="text-[10px] text-emerald-500 font-bold">View →</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeSubTab === 'chats' && (
              <div className="space-y-2">
                {chats.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">No active chat threads.</p>
                ) : (
                  chats.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => onSelectChat?.(c.id)}
                      className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 flex justify-between items-center cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-bold">{c.donationTitle}</div>
                        <div className="text-[10px] text-gray-500 truncate max-w-[260px]">
                          {c.lastMessage}
                        </div>
                      </div>
                      <span className="text-[10px] text-emerald-500 font-bold">Open →</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="flex items-center justify-between pb-6 border-b border-neutral-200/50 dark:border-neutral-850 mb-6">
              <h2 className="text-lg font-black">Edit Profile Information</h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-xs font-bold text-neutral-400 hover:text-emerald-500"
              >
                Cancel
              </button>
            </div>

            <div className="flex items-center space-x-4">
              <UserAvatar src={avatarUrl} name={name} className="w-16 h-16" />
              <label className="px-3 py-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-bold cursor-pointer flex items-center space-x-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingAvatar ? 'Compressing...' : 'Upload Avatar Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3 text-xs focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Phone Number (+91 auto)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3 text-xs focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Default Location Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Indiranagar, Bengaluru"
                className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3 text-xs focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || uploadingAvatar}
              className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-xs flex items-center justify-center space-x-2 transition-all mt-6 shadow-lg shadow-emerald-500/10"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Saving Updates...' : 'Save Profile Changes'}</span>
            </button>
          </form>
        )}
      </GlassCard>
    </div>
  );
}
