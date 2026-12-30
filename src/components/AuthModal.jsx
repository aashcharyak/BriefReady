import React, { useState } from 'react';
import { X, AlertTriangle, RefreshCw } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#172344]/30 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[1.5rem] bg-[#fbf9f6] border border-[#e5e7ef] shadow-[0_28px_70px_-18px_rgba(23,35,68,0.28)] p-6 sm:p-7 text-[#172344] animate-modalIn">
        {/* Soft decorative glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#e7effc] blur-3xl opacity-70"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-10 p-1.5 rounded-lg text-[#98a2b3] hover:text-[#172344] hover:bg-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10">
          {user ? (
            <ProfilePanel
              user={user}
              onUpdateProfile={onUpdateProfile}
              onSignOut={onSignOut}
              onClose={onClose}
            />
          ) : (
            <>
              <div className="flex items-center gap-2.5 mb-5">
                <BriefReadyLogo size="sm" />
                <span className="font-display font-semibold text-[15px] text-[#172344]">
                  BriefReady
                </span>
              </div>

              <h2 className="font-display text-[22px] font-semibold text-[#172344] mb-1">
                {mode === 'signin' ? 'Welcome back' : 'Create your workspace'}
              </h2>
              <p className="text-[13px] text-[#667085] mb-5">
                Save your briefs and sync client replies across sessions.
              </p>

              <div className="grid grid-cols-2 p-1 rounded-xl bg-[#f4f5fa] border border-[#e5e7ef] mb-5 text-[13px]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError('');
                  }}
                  className={`py-2 rounded-lg font-medium cursor-pointer transition-all ${
                    mode === 'signin'
                      ? 'bg-white text-[#172344] shadow-2xs'
                      : 'text-[#667085] hover:text-[#172344]'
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
                  className={`py-2 rounded-lg font-medium cursor-pointer transition-all ${
                    mode === 'signup'
                      ? 'bg-white text-[#172344] shadow-2xs'
                      : 'text-[#667085] hover:text-[#172344]'
                  }`}
                >
                  Sign up
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-[12.5px] font-medium text-[#172344] mb-1.5">
                      Full name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="br-input w-full px-3.5 py-2.5 text-[13.5px] bg-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[12.5px] font-medium text-[#172344] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@studio.com"
                    className="br-input w-full px-3.5 py-2.5 text-[13.5px] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-[#172344] mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="br-input w-full px-3.5 py-2.5 text-[13.5px] bg-white"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-[#fdf2f4] border border-[#f0cdd5] text-[#b44c62] text-[12.5px] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="br-btn-primary w-full py-2.5 text-[13.5px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Authenticating…</span>
                    </>
                  ) : mode === 'signin' ? (
                    'Sign in'
                  ) : (
                    'Create account'
                  )}
                </button>
              </form>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#e5e7ef]" />
                </div>
                <div className="relative flex justify-center text-[11px]">
                  <span className="bg-[#fbf9f6] px-2.5 text-[#98a2b3] uppercase tracking-wider">
                    or
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGuest}
                className="br-btn-secondary w-full py-2.5 px-4 text-[13px] font-medium cursor-pointer"
              >
                Continue as guest
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
