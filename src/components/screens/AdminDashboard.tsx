'use client';

import React, { useMemo, useState } from 'react';
import { useData } from '../../context/DataContext';
import { getAIInsights } from '../../services/ai';
import { UserRole } from '../../types';
import GlassCard from '../ui/GlassCard';
import {
  ShieldAlert,
  Sparkles,
  Check,
  Trash2,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface AdminDashboardProps {
  initialSection?: 'overview' | 'analytics';
}

export default function AdminDashboard({ initialSection = 'overview' }: AdminDashboardProps) {
  const {
    donations,
    requests,
    reports,
    allUsers,
    verifyDonation,
    deleteDonation,
    resolveReport,
    updateUserRole,
    toggleUserVerified,
  } = useData();

  const [section, setSection] = useState<'overview' | 'moderation' | 'users' | 'analytics'>(
    initialSection === 'analytics' ? 'analytics' : 'overview'
  );

  const insights = useMemo(() => {
    return getAIInsights(donations, requests, allUsers.length);
  }, [donations, requests, allUsers.length]);

  const activeReports = useMemo(() => {
    return reports.filter((r) => r.status === 'pending');
  }, [reports]);

  const pendingRequests = useMemo(() => {
    return requests.filter((r) => r.status === 'pending');
  }, [requests]);

  const categoryEntries = Object.entries(insights.categoriesBreakdown);
  const maxCount = Math.max(1, ...categoryEntries.map(([, c]) => c));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight flex items-center space-x-2">
            <ShieldAlert className="w-6 h-6 text-rose-500" />
            <span>
              {section === 'analytics'
                ? 'Live Impact & Analytics'
                : 'Admin & NGO Operations'}
            </span>
          </h1>
          <p className="text-xs text-neutral-500 font-semibold mt-1">
            Real-time metrics computed directly from Cloud Firestore documents
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-neutral-100 dark:bg-neutral-900 p-1 rounded-xl border border-neutral-200/40 dark:border-neutral-800 self-start">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'moderation', label: `Moderation (${donations.length})` },
            { id: 'users', label: `Users (${allUsers.length})` },
            { id: 'analytics', label: 'Analytics' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() =>
                setSection(t.id as 'overview' | 'moderation' | 'users' | 'analytics')
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                section === t.id
                  ? 'bg-emerald-500 text-white shadow'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {(section === 'overview' || section === 'analytics') && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <GlassCard className="p-4 flex flex-col justify-between">
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                Total Users
              </span>
              <span className="text-xl font-black mt-2 text-emerald-500">
                {insights.totalUsers}
              </span>
            </GlassCard>

            <GlassCard className="p-4 flex flex-col justify-between">
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                Total Donations
              </span>
              <span className="text-xl font-black mt-2 text-emerald-500">
                {insights.totalDonations}
              </span>
            </GlassCard>

            <GlassCard className="p-4 flex flex-col justify-between">
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                Pending Approvals
              </span>
              <span className="text-xl font-black mt-2 text-amber-500">
                {pendingRequests.length}
              </span>
            </GlassCard>

            <GlassCard className="p-4 flex flex-col justify-between">
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
                Pending Reports
              </span>
              <span className="text-xl font-black mt-2 text-rose-500">
                {activeReports.length}
              </span>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GlassCard className="p-5 border border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                  Carbon Savings Offset
                </span>
                <h3 className="text-2xl font-black mt-1 text-emerald-700 dark:text-emerald-300">
                  {insights.co2Offset.toFixed(1)} kg CO₂
                </h3>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  Computed from completed Firestore handoffs
                </p>
              </div>
              <TrendingUp className="w-10 h-10 text-emerald-500 opacity-25" />
            </GlassCard>

            <GlassCard className="p-5 border border-yellow-500/20 bg-yellow-500/5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-yellow-600 dark:text-yellow-400 font-bold uppercase tracking-wider">
                  Food Security Impact
                </span>
                <h3 className="text-2xl font-black mt-1 text-yellow-700 dark:text-yellow-300">
                  {insights.mealsSaved} Meals
                </h3>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  Computed from completed Food donations
                </p>
              </div>
              <Sparkles className="w-10 h-10 text-yellow-500 opacity-25 animate-pulse" />
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GlassCard className="p-5 space-y-4">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-emerald-500" />
                <h3 className="text-xs font-black uppercase tracking-wider">
                  Category Breakdown
                </h3>
              </div>

              {categoryEntries.length === 0 ? (
                <p className="text-xs text-neutral-500 py-8 text-center">
                  No donation data yet. Post an item to see live category metrics.
                </p>
              ) : (
                <div className="space-y-3 pt-2">
                  {categoryEntries.map(([category, count]) => {
                    const pct = (count / maxCount) * 100;
                    return (
                      <div key={category} className="space-y-1">
                        <div className="flex justify-between text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                          <span>{category}</span>
                          <span>{count} item(s)</span>
                        </div>
                        <div className="w-full bg-neutral-100 dark:bg-neutral-900 rounded-full h-2">
                          <div
                            className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>

            <GlassCard className="p-5 space-y-4">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <h3 className="text-xs font-black uppercase tracking-wider">
                  Monthly Donation Growth
                </h3>
              </div>

              {insights.monthlyDonations.length === 0 ? (
                <p className="text-xs text-neutral-500 py-8 text-center">
                  No monthly donation history yet.
                </p>
              ) : (
                <div className="h-44 flex items-end justify-between px-2 pt-4">
                  {insights.monthlyDonations.map((m) => {
                    const maxVal = Math.max(
                      1,
                      ...insights.monthlyDonations.map((x) => x.count)
                    );
                    const heightPct = (m.count / maxVal) * 80;
                    return (
                      <div key={m.month} className="flex flex-col items-center flex-1 space-y-2">
                        <span className="text-[9px] text-gray-500 font-bold">{m.count}</span>
                        <div
                          className="w-4 bg-gradient-to-t from-emerald-500/20 to-emerald-500 rounded-t-md hover:to-emerald-400 transition-all duration-300"
                          style={{ height: `${heightPct}px` }}
                        />
                        <span className="text-[9px] text-gray-500 font-bold uppercase">
                          {m.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>
          </div>
        </>
      )}

      {section === 'overview' && (
        <GlassCard className="p-5">
          <h3 className="text-xs font-black uppercase tracking-wider mb-4 flex items-center space-x-1.5 text-rose-500">
            <AlertTriangle className="w-4 h-4" />
            <span>Reports Management</span>
          </h3>

          {activeReports.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              No active reports requiring moderation.
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/50 dark:divide-neutral-850">
              {activeReports.map((report) => (
                <div key={report.id} className="py-4 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-extrabold text-neutral-900 dark:text-white">
                      Flagged {report.targetType}: &ldquo;{report.targetId}&rdquo;
                    </div>
                    <div className="text-[10px] text-gray-400 font-semibold mt-1">
                      Reason: {report.reason}
                    </div>
                    <div className="text-[9px] text-gray-500 mt-0.5">
                      Reported by {report.reporterName} on{' '}
                      {new Date(report.createdAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <button
                    onClick={() => resolveReport(report.id)}
                    className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-500 rounded-xl font-bold flex items-center space-x-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Resolve</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {section === 'moderation' && (
        <GlassCard className="p-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-gray-400">
            Verify &amp; Moderate Donations
          </h3>
          {donations.length === 0 ? (
            <p className="text-xs text-gray-500 py-6 text-center">No donations yet.</p>
          ) : (
            <div className="divide-y divide-neutral-200/40 dark:divide-neutral-800/40">
              {donations.map((d) => (
                <div
                  key={d.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-extrabold flex items-center space-x-2">
                      <span>{d.title}</span>
                      {d.verified && (
                        <span className="text-[9px] bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold">
                          Verified
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-gray-500">
                      {d.category} • By {d.donorName} • Status: {d.status}
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => verifyDonation(d.id, !d.verified)}
                      className={`px-3 py-1.5 rounded-xl font-bold flex items-center space-x-1 ${
                        d.verified
                          ? 'bg-neutral-100 dark:bg-neutral-800 text-gray-500'
                          : 'bg-emerald-500/10 text-emerald-500'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{d.verified ? 'Unverify' : 'Verify'}</span>
                    </button>
                    <button
                      onClick={() => deleteDonation(d.id)}
                      className="p-2 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500/20"
                      title="Remove listing"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {section === 'users' && (
        <GlassCard className="p-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 flex items-center space-x-1.5">
            <Users className="w-4 h-4 text-emerald-500" />
            <span>User Management</span>
          </h3>
          {allUsers.length === 0 ? (
            <p className="text-xs text-gray-500 py-4 text-center">No users loaded.</p>
          ) : (
            <div className="divide-y divide-neutral-200/40 dark:divide-neutral-800/40">
              {allUsers.map((u) => (
                <div
                  key={u.uid}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-extrabold">
                      {u.name}{' '}
                      {u.verified && (
                        <span className="text-[9px] text-emerald-500 ml-1">✓ Verified</span>
                      )}
                    </div>
                    <div className="text-[10px] text-gray-500">{u.email || u.phone}</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={u.role}
                      onChange={(e) => updateUserRole(u.uid, e.target.value as UserRole)}
                      className="bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-2.5 py-1.5 text-[11px] font-bold"
                    >
                      <option value="receiver">Receiver</option>
                      <option value="donor">Donor</option>
                      <option value="ngo">NGO</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      onClick={() => toggleUserVerified(u.uid, !u.verified)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 text-[11px] font-bold"
                    >
                      {u.verified ? 'Unverify' : 'Verify'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
}
