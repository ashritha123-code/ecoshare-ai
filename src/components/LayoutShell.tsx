'use client';

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  Home,
  PlusCircle,
  MessageSquare,
  Heart,
  User,
  Bell,
  Sun,
  Moon,
  LogOut,
  ShieldAlert,
  Sparkles,
  Menu,
  X,
  Landmark,
  BarChart3,
  Settings as SettingsIcon,
} from 'lucide-react';
import GlassCard from './ui/GlassCard';
import UserAvatar from './ui/UserAvatar';

interface LayoutShellProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  openNotifications: () => void;
  unreadNotificationsCount: number;
}

export default function LayoutShell({
  children,
  activeTab,
  setActiveTab,
  openNotifications,
  unreadNotificationsCount,
}: LayoutShellProps) {
  const { currentUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'donor':
        return 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20';
      case 'receiver':
        return 'bg-blue-500/10 text-blue-500 border border-blue-500/20';
      case 'ngo':
        return 'bg-amber-500/10 text-amber-500 border border-amber-500/20';
      case 'admin':
        return 'bg-rose-500/10 text-rose-500 border border-rose-500/20';
      default:
        return 'bg-gray-500/10 text-gray-500';
    }
  };

  // Every logged-in user can browse AND post/donate items
  const navItems = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'add-resource', label: '+ Post / Donate', icon: PlusCircle },
    { id: 'requests', label: 'Requests', icon: Landmark },
    { id: 'chats', label: 'Chats', icon: MessageSquare },
    { id: 'saved', label: 'Saved', icon: Heart },
    { id: 'notifications', label: 'Alerts', icon: Bell },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-darkBg text-neutral-900 dark:text-neutral-50 transition-colors duration-300 font-sans pb-24 md:pb-0">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-white/70 dark:bg-darkBg/70 border-b border-neutral-200/50 dark:border-emerald-950/20 px-4 py-3 md:px-8 flex items-center justify-between">
        <div
          className="flex items-center space-x-2 cursor-pointer"
          onClick={() => setActiveTab('dashboard')}
        >
          <div className="p-2 bg-emerald-500 rounded-xl text-white shadow-lg shadow-emerald-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="text-lg font-black tracking-tight text-emerald-600 dark:text-emerald-400">
            EcoShare <span className="text-neutral-900 dark:text-white">AI</span>
          </span>
        </div>

        <div className="flex items-center space-x-3">
          {currentUser && (
            <button
              onClick={() => setActiveTab('add-resource')}
              className="hidden sm:flex items-center space-x-1.5 bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Post / Donate Item</span>
            </button>
          )}

          {currentUser && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider hidden sm:inline-block ${getRoleColor(
                currentUser.role
              )}`}
            >
              {currentUser.role}
            </span>
          )}

          <button
            onClick={toggleTheme}
            className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors text-neutral-600 dark:text-neutral-300"
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {currentUser && (
            <button
              onClick={openNotifications}
              className="p-2 bg-neutral-100 dark:bg-neutral-800 rounded-xl hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors text-neutral-600 dark:text-neutral-300 relative"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-[9px] font-bold text-white rounded-full flex items-center justify-center animate-pulse">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          )}

          {currentUser && (
            <div className="flex items-center space-x-2 pl-2 border-l border-neutral-200 dark:border-neutral-800">
              <div onClick={() => setActiveTab('profile')} className="cursor-pointer">
                <UserAvatar
                  src={currentUser.avatarUrl}
                  name={currentUser.name}
                  className="w-8 h-8"
                />
              </div>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="md:hidden p-2 text-neutral-600 dark:text-neutral-300"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="max-w-7xl mx-auto flex">
        {/* Desktop Sidebar */}
        {currentUser && (
          <aside className="hidden md:flex flex-col w-64 h-[calc(100vh-65px)] sticky top-[65px] p-6 border-r border-neutral-200/50 dark:border-emerald-950/20 space-y-5 overflow-y-auto">
            <div className="flex items-center space-x-3 bg-neutral-100 dark:bg-neutral-900/50 p-3 rounded-2xl border border-neutral-200/10">
              <UserAvatar
                src={currentUser.avatarUrl}
                name={currentUser.name}
                className="w-10 h-10"
              />
              <div className="truncate">
                <div className="text-sm font-bold truncate">{currentUser.name}</div>
                <div className="text-[10px] text-gray-500 capitalize">{currentUser.role} Account</div>
              </div>
            </div>

            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isSelected =
                  activeTab === item.id ||
                  (item.id === 'requests' &&
                    ['incoming-requests', 'sent-requests', 'request-status'].includes(activeTab));
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`
                      w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all
                      ${
                        isSelected
                          ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/15'
                          : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900/50 hover:text-neutral-900 dark:hover:text-white'
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {(currentUser.role === 'admin' || currentUser.role === 'ngo') && (
                <button
                  onClick={() => setActiveTab('admin-dashboard')}
                  className={`
                    w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all mt-3
                    ${
                      activeTab === 'admin-dashboard'
                        ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/15'
                        : 'text-rose-500/80 hover:bg-rose-500/10'
                    }
                  `}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Admin &amp; NGO Panel</span>
                </button>
              )}
            </nav>

            <button
              onClick={() => logout()}
              className="flex items-center space-x-3 px-4 py-2.5 text-neutral-500 hover:text-rose-500 hover:bg-rose-500/5 rounded-xl text-xs font-bold transition-all w-full mt-auto"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </aside>
        )}

        <main className="flex-1 p-4 md:p-8 overflow-y-auto">{children}</main>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && currentUser && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm md:hidden flex justify-end">
          <GlassCard className="w-80 h-full rounded-none flex flex-col p-6 border-l border-white/10 dark:border-black/40 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <span className="font-bold text-sm">Navigation</span>
              <button
                onClick={() => setMenuOpen(false)}
                className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMenuOpen(false);
                    }}
                    className={`
                      w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all
                      ${
                        isSelected
                          ? 'bg-emerald-500 text-white'
                          : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-850'
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {(currentUser.role === 'admin' || currentUser.role === 'ngo') && (
                <button
                  onClick={() => {
                    setActiveTab('admin-dashboard');
                    setMenuOpen(false);
                  }}
                  className={`
                    w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-bold transition-all mt-3
                    ${
                      activeTab === 'admin-dashboard'
                        ? 'bg-rose-500 text-white'
                        : 'text-rose-500/80 hover:bg-rose-500/10'
                    }
                  `}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Admin &amp; NGO Panel</span>
                </button>
              )}
            </nav>

            <button
              onClick={() => {
                logout();
                setMenuOpen(false);
              }}
              className="flex items-center space-x-3 px-4 py-3 text-rose-500 hover:bg-rose-500/5 rounded-xl text-sm font-bold transition-all w-full mt-auto"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </GlassCard>
        </div>
      )}

      {/* Bottom Mobile Tab Navigation */}
      {currentUser && (
        <nav className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-white/80 dark:bg-darkBg/80 backdrop-blur-lg border-t border-neutral-200/50 dark:border-emerald-950/20 px-4 py-2 flex justify-between items-center">
          {navItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`
                  flex flex-col items-center justify-center p-2 rounded-xl transition-all
                  ${
                    isSelected
                      ? 'text-emerald-500 scale-105'
                      : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[9px] mt-1 font-bold">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
