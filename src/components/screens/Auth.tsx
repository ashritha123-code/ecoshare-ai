'use client';

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import GlassCard from '../ui/GlassCard';
import {
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  Sparkles,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Database,
} from 'lucide-react';

interface AuthProps {
  initialMode?: 'login' | 'register' | 'forgot' | 'role';
  onAuthSuccess: () => void;
}

export default function Auth({ initialMode = 'login', onAuthSuccess }: AuthProps) {
  const { login, loginWithGoogle, register, forgotPassword } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'role'>(initialMode);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [role, setRole] = useState<'donor' | 'receiver' | 'ngo'>('receiver');

  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const triggerToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setResetMessage(null);

    if (!email.trim() || !password) {
      const msg = 'Please fill in both email and password.';
      setAuthError(msg);
      triggerToast('error', msg);
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      triggerToast('success', 'Logged in successfully!');
      onAuthSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed.';
      setAuthError(msg);
      triggerToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setResetMessage(null);
    setLoading(true);
    try {
      await loginWithGoogle(role);
      triggerToast('success', 'Signed in with Google!');
      onAuthSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
      triggerToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!email.trim() || !password || !name.trim() || !address.trim()) {
      const msg = 'Please fill in Full Name, Email, Address, and Password.';
      setAuthError(msg);
      triggerToast('error', msg);
      return;
    }
    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters.';
      setAuthError(msg);
      triggerToast('error', msg);
      return;
    }
    setMode('role');
  };

  const handleCompleteRegistration = async () => {
    setAuthError(null);
    setLoading(true);
    try {
      await register(email.trim(), name.trim(), phone.trim(), address.trim(), role, password);
      triggerToast('success', 'Account created successfully!');
      onAuthSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      setAuthError(msg);
      triggerToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setResetMessage(null);

    if (!email.trim()) {
      const msg = 'Please enter your email address.';
      setAuthError(msg);
      triggerToast('error', msg);
      return;
    }

    setLoading(true);
    try {
      await forgotPassword(email.trim());
      const successMsg = 'Password reset email sent! Check your inbox or spam folder.';
      setResetMessage(successMsg);
      triggerToast('success', successMsg);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Password reset request failed.';
      setAuthError(msg);
      triggerToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-8 bg-neutral-50 dark:bg-darkBg transition-colors duration-300">
      {toast && (
        <div
          className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2 px-4 py-3 rounded-2xl shadow-xl text-white backdrop-blur-md transition-all max-w-md ${
            toast.type === 'success'
              ? 'bg-emerald-500/90 border border-emerald-400/20'
              : 'bg-rose-500/90 border border-rose-400/20'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span className="text-xs font-bold font-sans">{toast.msg}</span>
        </div>
      )}

      <GlassCard className="w-full max-w-md p-8 border border-neutral-200/50 dark:border-emerald-500/10">
        <div className="flex justify-center mb-4">
          <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold px-3 py-1 rounded-full border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
            <Database className="w-3 h-3" />
            <span>Connected to Firebase (ecoshare-app-353a0)</span>
          </span>
        </div>

        <div className="flex flex-col items-center mb-6">
          <div className="p-3 bg-emerald-500 rounded-2xl text-white shadow-lg shadow-emerald-500/20 mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-neutral-900 dark:text-white">
            {mode === 'login' && 'Welcome Back'}
            {mode === 'register' && 'Join EcoShare AI'}
            {mode === 'role' && 'Select Your Role'}
            {mode === 'forgot' && 'Reset Password'}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 font-semibold text-center">
            {mode === 'login' && 'Sign in with Email/Password or Google to continue'}
            {mode === 'register' && 'Create your sharing account in seconds'}
            {mode === 'role' && 'Choose how you want to participate in EcoShare'}
            {mode === 'forgot' && 'Enter your email to receive a Firebase password reset link'}
          </p>
        </div>

        {/* LOGIN MODE */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            {authError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {authError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl pl-11 pr-4 py-3 text-xs transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl pl-11 pr-4 py-3 text-xs transition-colors"
                />
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError(null);
                    setResetMessage(null);
                    setMode('forgot');
                  }}
                  className="text-[11px] font-bold text-emerald-500 hover:text-emerald-600"
                >
                  Forgot Password?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-xs flex items-center justify-center space-x-2 transition-all mt-2 shadow-lg shadow-emerald-500/10"
            >
              <span>{loading ? 'Signing In...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full py-3 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-900 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 text-xs font-bold transition-colors border border-neutral-200/70 dark:border-neutral-800"
            >
              Continue with Google
            </button>

            <p className="text-center text-xs text-neutral-500 mt-4">
              Do not have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setResetMessage(null);
                  setMode('register');
                }}
                className="font-bold text-emerald-500 hover:text-emerald-600"
              >
                Register here
              </button>
            </p>
          </form>
        )}

        {/* REGISTER MODE */}
        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            {authError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {authError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl pl-9 pr-3 py-2.5 text-[11px] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Phone (Optional)
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl pl-9 pr-3 py-2.5 text-[11px] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ananya@example.com"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl pl-9 pr-3 py-2.5 text-[11px] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Home/NGO Address *
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Indiranagar, Bengaluru"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl pl-9 pr-3 py-2.5 text-[11px] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Password (min. 6 chars) *
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl pl-9 pr-3 py-2.5 text-[11px] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center space-x-2 transition-all mt-4"
            >
              <span>Next: Role Selection</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-neutral-100 dark:bg-neutral-900 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 text-xs font-bold transition-colors border border-neutral-200/70 dark:border-neutral-800"
            >
              Or Continue with Google
            </button>

            <p className="text-center text-xs text-neutral-500 mt-4">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setMode('login');
                }}
                className="font-bold text-emerald-500 hover:text-emerald-600"
              >
                Sign In
              </button>
            </p>
          </form>
        )}

        {/* ROLE SELECTION MODE */}
        {mode === 'role' && (
          <div className="space-y-4">
            {authError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {authError}
              </div>
            )}

            <div className="space-y-2.5">
              {[
                {
                  id: 'receiver',
                  label: 'Receiver',
                  desc: 'Browse nearby food & reusable resources, send pickup requests, and track deliveries.',
                },
                {
                  id: 'donor',
                  label: 'Donor',
                  desc: 'List surplus food or items, review incoming requests, and unlock chat upon approval.',
                },
                {
                  id: 'ngo',
                  label: 'NGO / Community Partner',
                  desc: 'Request bulk donations, verify community listings, and monitor impact metrics.',
                },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id as 'donor' | 'receiver' | 'ngo')}
                  className={`w-full p-4 rounded-2xl border text-left transition-all ${
                    role === item.id
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900/50'
                  }`}
                >
                  <div className="text-xs font-black">{item.label}</div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                    {item.desc}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setMode('register');
                }}
                className="px-4 py-3 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-xs font-bold"
              >
                Back
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleCompleteRegistration}
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center space-x-2"
              >
                <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* FORGOT PASSWORD MODE */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            {resetMessage && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-start space-x-2">
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{resetMessage}</span>
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {authError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl pl-11 pr-4 py-3 text-xs transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl text-xs transition-all mt-4 shadow-lg shadow-emerald-500/10"
            >
              <span>{loading ? 'Sending Reset Email...' : 'Send Password Reset Email'}</span>
            </button>

            <p className="text-center text-xs text-neutral-500 mt-4">
              Go back to{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setResetMessage(null);
                  setMode('login');
                }}
                className="font-bold text-emerald-500 hover:text-emerald-600"
              >
                Sign In
              </button>
            </p>
          </form>
        )}
      </GlassCard>
    </div>
  );
}
