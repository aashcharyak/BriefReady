import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  RefreshCw,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  HelpCircle,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BriefReadyLogo } from './Navbar';
import ProfilePanel from './ProfilePanel';

export const AVATAR_COLORS = [
  { id: 'teal', bg: 'bg-[#5269e8]', text: 'text-white' },
  { id: 'slate', bg: 'bg-[#172344]', text: 'text-white' },
  { id: 'blue', bg: 'bg-[#398466]', text: 'text-white' },
  { id: 'amber', bg: 'bg-[#7960b6]', text: 'text-white' },
  { id: 'rose', bg: 'bg-[#b44c62]', text: 'text-white' },
];

export function getAvatarColorClass(colorId) {
  return AVATAR_COLORS.find((c) => c.id === colorId) || AVATAR_COLORS[0];
}

export default function AuthModal({
  isOpen,
  onClose,
  user,
  onAuthSuccess,
  onUpdateProfile,
  onSignOut,
}) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!supabase) {
      setError('Supabase credentials are not configured in .env.');
      return;
    }

    setSubmitting(true);

    if (mode === 'signup') {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { name: name.trim() } },
      });
      setSubmitting(false);
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      if (data?.user) {
        onAuthSuccess({
          id: data.user.id,
          name: name.trim(),
          email: data.user.email,
          role: '',
          studio: '',
          avatarColor: 'teal',
          isGuest: false,
        });
      }
    } else {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      setSubmitting(false);
      if (signInError) {
        setError(signInError.message);
        return;
      }
      if (data?.user) {
        const meta = data.user.user_metadata || {};
        onAuthSuccess({
          id: data.user.id,
          name: meta.name || data.user.email.split('@')[0],
          email: data.user.email,
          role: meta.role || '',
          studio: meta.studio || '',
          avatarColor: meta.avatarColor || 'teal',
          phone: meta.phone || '',
          website: meta.website || '',
          signature: meta.signature || '',
          isGuest: false,
        });
      }
    }

    setName('');
    setEmail('');
    setPassword('');
    onClose();
  };

  const handleGuest = () => {
    onAuthSuccess({
      id: 'guest_session',
      name: 'Guest',
      email: 'guest@briefready.local',
      role: 'Freelancer',
      studio: '',
      avatarColor: 'teal',
      isGuest: true,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11182c]/45 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full ${
          user ? 'max-w-lg p-6 sm:p-8' : 'max-w-3xl overflow-hidden'
        } max-h-[90vh] overflow-y-auto rounded-[1.5rem] bg-white/88 backdrop-blur-2xl border border-white/90 shadow-[0_1px_0_rgba(255,255,255,0.95)_inset,0_32px_80px_-20px_rgba(17,24,44,0.38)] text-[#11182c] animate-modalIn`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-xl flex items-center justify-center text-[#8490a6] hover:text-[#11182c] hover:bg-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {user ? (
          <div className="relative z-10">
            <ProfilePanel
              user={user}
              onUpdateProfile={onUpdateProfile}
              onSignOut={onSignOut}
              onClose={onClose}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* LEFT PANEL — Obsidian Glass Showcase */}
            <div className="hidden md:flex md:col-span-5 glass-dark rounded-none rounded-l-[1.5rem] border-0 border-r border-white/10 p-8 flex-col justify-between">
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-8">
                  <BriefReadyLogo size="sm" />
                  <span className="type-body font-semibold text-white">BriefReady</span>
                </div>

                <h2 className="type-title text-white leading-tight mb-2">
                  No proof,
                  <br />
                  no confirmed.
                </h2>
                <p className="type-meta text-white/65">
                  Every requirement stays tied to the exact words your client wrote.
                </p>
              </div>

              {/* Mini floating proof preview */}
              <div className="relative z-10 my-8 space-y-2 float-slow">
                <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md space-y-2">
                  <div className="flex items-center justify-between gap-2 type-meta">
                    <span className="text-white/90 font-medium truncate">&ldquo;menu page&rdquo;</span>
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Confirmed
                    </span>
                  </div>
                  <div className="h-px bg-white/10" />
                  <div className="flex items-center justify-between gap-2 type-meta">
                    <span className="text-white/90 font-medium truncate">&ldquo;quickly&rdquo;</span>
                    <span className="inline-flex items-center gap-1 text-violet-300 font-semibold shrink-0">
                      <HelpCircle className="w-4 h-4" />
                      Unclear
                    </span>
                  </div>
                  <div className="h-px bg-white/10" />
                  <div className="flex items-center justify-between gap-2 type-meta">
                    <span className="text-white/60 italic truncate">Budget</span>
                    <span className="inline-flex items-center gap-1 text-amber-300 font-semibold shrink-0">
                      <AlertCircle className="w-4 h-4" />
                      Missing
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex items-center gap-2 type-meta text-white/60">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Private to your account &middot; delete anytime</span>
              </div>
            </div>

            {/* RIGHT PANEL — Clean Auth Form */}
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
              <div className="flex md:hidden items-center gap-2 mb-6">
                <BriefReadyLogo size="sm" />
                <span className="type-body font-semibold text-[#11182c]">BriefReady</span>
              </div>

              <div className="mb-6 pr-8">
                <h2 className="type-title text-[#11182c]">
                  {mode === 'signin' ? 'Welcome back' : 'Create your account'}
                </h2>
                <p className="type-meta text-[#5a6478] mt-1">
                  {mode === 'signin'
                    ? 'Sign in to reopen saved briefs and tracked replies.'
                    : 'Save client briefs securely and sync across devices.'}
                </p>
              </div>

              {/* Sliding Segmented Toggle */}
              <div className="relative grid grid-cols-2 p-1 rounded-xl glass-inset mb-6">
                <div
                  aria-hidden="true"
                  className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-[#11182c] shadow-[0_6px_16px_-6px_rgba(17,24,44,0.45)] transition-transform duration-300 ease-out ${
                    mode === 'signup' ? 'translate-x-full' : 'translate-x-0'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError('');
                  }}
                  className={`relative z-10 h-8 rounded-lg type-meta font-semibold cursor-pointer transition-colors ${
                    mode === 'signin' ? 'text-white' : 'text-[#5a6478] hover:text-[#11182c]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className={`relative z-10 h-8 rounded-lg type-meta font-semibold cursor-pointer transition-colors ${
                    mode === 'signup' ? 'text-white' : 'text-[#5a6478] hover:text-[#11182c]'
                  }`}
                >
                  Sign up
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div className="animate-fadeIn">
                    <label
                      htmlFor="auth-name"
                      className="block type-meta font-semibold text-[#11182c] mb-2"
                    >
                      Full name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#8490a6] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        autoComplete="name"
                        className="br-input w-full h-12 pl-12 pr-4"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block type-meta font-semibold text-[#11182c] mb-2"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#8490a6] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@studio.com"
                      autoComplete="email"
                      className="br-input w-full h-12 pl-12 pr-4"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block type-meta font-semibold text-[#11182c] mb-2"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8490a6] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      className="br-input w-full h-12 pl-12 pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8490a6] hover:text-[#11182c] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-4 rounded-xl bg-[#fdf2f4]/90 border border-[#f0cdd5] text-[#b44c62] type-meta flex items-center gap-2 animate-fadeIn"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="br-btn-primary w-full h-12 type-body font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Authenticating…</span>
                    </>
                  ) : (
                    <>
                      <span>{mode === 'signin' ? 'Sign in' : 'Create account'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#11182c]/10" />
                </div>
                <div className="relative flex justify-center type-meta">
                  <span className="bg-white/90 px-4 text-[#8490a6] uppercase tracking-wider">
                    or
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGuest}
                className="br-btn-secondary w-full h-10 px-4 type-meta font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Continue as guest</span>
                <ArrowRight className="w-4 h-4 text-[#5269e8]" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
