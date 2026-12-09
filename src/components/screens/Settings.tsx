'use client';

import React, { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { getFirebaseConfigStatus } from '../../services/firebaseClient';
import GlassCard from '../ui/GlassCard';
import {
  Sun,
  Moon,
  Shield,
  Bell,
  Database,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const { enablePushNotifications } = useAuth();

  const fbStatus = getFirebaseConfigStatus();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleEnablePush = async () => {
    setBusy(true);
    try {
      const token = await enablePushNotifications();
      setStatusMessage(
        token
          ? `Push notifications enabled (token: ${token.slice(0, 18)}...)`
          : 'Notifications permission declined or VAPID key not configured.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight">System Settings</h1>
        <p className="text-xs text-neutral-500 font-semibold mt-1">
          Configure appearance, Firebase Cloud connection, and push notifications
        </p>
      </div>

      {statusMessage && (
        <GlassCard className="p-4 border border-emerald-500/30 bg-emerald-500/10 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {statusMessage}
        </GlassCard>
      )}

      <div className="space-y-4">
        <GlassCard className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 flex items-center space-x-1.5">
              <Database className="w-4 h-4 text-emerald-500" />
              <span>Firebase Connection Status</span>
            </h3>
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase bg-emerald-500/15 text-emerald-500">
              Live: {fbStatus.projectId}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 gap-2 text-[11px]">
            {[
              { label: 'Firebase Auth', ok: fbStatus.services.auth },
              { label: 'Cloud Firestore', ok: fbStatus.services.firestore },
              { label: 'FCM VAPID Key', ok: fbStatus.services.messagingVapid },
              { label: 'Google Maps API', ok: fbStatus.services.googleMaps },
            ].map((svc) => (
              <div
                key={svc.label}
                className="flex items-center space-x-1.5 p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900"
              >
                {svc.ok ? (
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span className="font-semibold truncate">{svc.label}</span>
              </div>
            ))}
          </div>

          <div className="pt-1">
            <button
              onClick={handleEnablePush}
              disabled={busy}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Push Notifications</span>
            </button>
          </div>
        </GlassCard>

        <GlassCard className="p-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-gray-400">
            Display Theme Preferences
          </h3>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 text-xs font-semibold">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-emerald-500" />
              ) : (
                <Sun className="w-4 h-4 text-emerald-500" />
              )}
              <div>
                <div>Light / Dark Mode</div>
                <div className="text-[10px] text-gray-400 font-normal mt-0.5">
                  Switch interface appearance
                </div>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className="px-4 py-1.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-xl text-xs font-bold transition-all"
            >
              Switch to {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </GlassCard>

        <GlassCard className="p-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-gray-400">
            Privacy &amp; Approval Lock Policy
          </h3>

          <div className="flex items-center space-x-3 text-xs font-semibold">
            <Shield className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <div>Protected Contact &amp; Location Sharing</div>
              <p className="text-[10px] text-gray-400 font-normal mt-1 leading-relaxed">
                Donor contact details, chat threads, and live GPS location sharing remain locked
                until the donor explicitly accepts a request.
              </p>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
