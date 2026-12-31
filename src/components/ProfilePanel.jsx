import React, { useState } from 'react';
import { Check, Download, LogOut, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getSavedBriefs } from '../lib/api';
import { getAvatarColorClass, AVATAR_COLORS } from './AuthModal';

const field = 'br-input mt-1 w-full px-3.5 py-2 text-[13.5px] bg-white';

export default function ProfilePanel({ user, onUpdateProfile, onSignOut, onClose }) {
  const [tab, setTab] = useState('Profile');
  const [form, setForm] = useState({
    name: user.name || '',
    role: user.role || '',
    studio: user.studio || '',
    phone: user.phone || '',
    website: user.website || '',
    signature: user.signature || '',
    avatarColor: user.avatarColor || 'teal',
  });
  const [password, setPassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setNote(null);
  };

  const run = async (action, success) => {
    setBusy(true);
    setNote(null);
    try {
      if (!supabase) throw new Error('Supabase is not configured.');
      await action();
      setNote({ ok: true, text: success });
    } catch (err) {
      setNote({ ok: false, text: err.message || 'That did not work. Try again.' });
    } finally {
      setBusy(false);
    }
  };
  const check = ({ error }) => {
    if (error) throw error;
  };

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setNote({ ok: false, text: 'Enter a display name.' });
    run(async () => {
      check(await supabase.auth.updateUser({ data: form }));
      onUpdateProfile({ ...user, ...form, name: form.name.trim() });
    }, 'Profile changes saved.');
  };

  const changePassword = (e) => {
    e.preventDefault();
    if (password.length < 6) return setNote({ ok: false, text: 'Use at least 6 characters.' });
    run(async () => {
      check(await supabase.auth.updateUser({ password }));
      setPassword('');
    }, 'Password updated.');
  };

  const exportBriefs = () =>
    run(async () => {
      const briefs = await getSavedBriefs(user.id);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(briefs, null, 2)], { type: 'application/json' })
      );
      Object.assign(document.createElement('a'), {
        href: url,
        download: 'briefready-briefs.json',
      }).click();
      URL.revokeObjectURL(url);
    }, 'Download started.');

  const deleteAll = () =>
    run(async () => {
      check(await supabase.from('briefs').delete().eq('user_id', user.id));
      setConfirmDelete(false);
    }, 'All saved briefs deleted.');

  const signOut = async (scope = 'local') => {
    if (busy) return;
    setBusy(true);
    try {
      await onSignOut(scope);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const input = (key, label, props) => (
    <label className="block text-[12.5px] font-medium text-[#172344]">
      {label}
      <input className={field} value={form[key]} onChange={set(key)} {...props} />
    </label>
  );
  const avatar = getAvatarColorClass(form.avatarColor);
  const initials = (form.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div>
      <div className="flex items-center gap-3.5 mb-5 pr-8">
        <span
          className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display font-semibold text-[15px] shadow-xs shrink-0 ${avatar.bg} ${avatar.text}`}
        >
          {initials}
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-[18px] font-semibold text-[#172344] truncate">
            {form.name}
          </h2>
          <p className="text-[12.5px] text-[#667085] truncate">{user.email}</p>
        </div>
      </div>

      {user.isGuest ? (
        <div className="rounded-2xl bg-white border border-[#e5e7ef] p-5 space-y-4">
          <p className="text-[13.5px] text-[#667085] leading-relaxed">
            Guest briefs are not synced to Supabase. Leave the guest session to sign in or create
            an account.
          </p>
          <button
            type="button"
            className="br-btn-primary px-4 py-2.5 text-[13px] font-semibold cursor-pointer"
            onClick={onSignOut}
          >
            Sign in or create account
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-1 p-1 rounded-xl bg-[#f4f5fa] border border-[#e5e7ef] mb-5">
            {['Profile', 'Security', 'Your data'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                  setNote(null);
                }}
                className={`flex-1 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer transition-all ${
                  tab === t
                    ? 'bg-white text-[#172344] shadow-2xs'
                    : 'text-[#667085] hover:text-[#172344]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === 'Profile' && (
            <form onSubmit={save} className="space-y-3.5">
              {input('name', 'Display name')}
              <div className="grid sm:grid-cols-2 gap-3">
                {input('role', 'Role', { list: 'roles', placeholder: 'e.g. Designer' })}
                {input('studio', 'Studio or team', { placeholder: 'e.g. Studio North' })}
                {input('phone', 'Phone', { type: 'tel', placeholder: '+91 …' })}
                {input('website', 'Website', { placeholder: 'yourstudio.com' })}
              </div>
              <datalist id="roles">
                {['Freelancer', 'Designer', 'Developer', 'Project manager', 'Agency owner'].map(
                  (r) => (
                    <option key={r} value={r} />
                  )
                )}
              </datalist>
              <label className="block text-[12.5px] font-medium text-[#172344]">
                Sign-off for client questions
                <textarea
                  rows={2}
                  className={field}
                  value={form.signature}
                  onChange={set('signature')}
                  placeholder="Your name and studio"
                />
              </label>
              <div className="flex items-center gap-2.5 text-[12.5px] font-medium text-[#172344] pt-1">
                <span>Avatar tone</span>
                <div className="flex items-center gap-2">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-label={c.id}
                      aria-pressed={form.avatarColor === c.id}
                      onClick={() => setForm({ ...form, avatarColor: c.id })}
                      className={`w-6 h-6 rounded-full cursor-pointer flex items-center justify-center ${c.bg} ${
                        form.avatarColor === c.id ? 'ring-2 ring-offset-2 ring-[#5269e8]' : ''
                      }`}
                    >
                      {form.avatarColor === c.id && <Check className="w-3 h-3 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="br-btn-primary px-5 py-2.5 text-[13px] font-semibold disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Saving…' : 'Save changes'}
              </button>
            </form>
          )}

          {tab === 'Security' && (
            <form onSubmit={changePassword} className="space-y-4">
              <label className="block text-[12.5px] font-medium text-[#172344]">
                New password
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  className={field}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="br-btn-primary px-4 py-2 text-[13px] font-semibold disabled:opacity-60 cursor-pointer"
                >
                  Change password
                </button>
                <button
                  type="button"
                  className="br-btn-secondary px-4 py-2 text-[13px] font-medium cursor-pointer"
                  onClick={() => signOut('global')}
                >
                  Sign out on all devices
                </button>
              </div>
            </form>
          )}

          {tab === 'Your data' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white border border-[#e5e7ef] p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13.5px] font-medium text-[#172344]">Export saved briefs</p>
                  <p className="text-[12px] text-[#667085]">Download all your briefs as JSON.</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  className="br-btn-secondary px-3.5 py-2 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  onClick={exportBriefs}
                >
                  <Download className="w-3.5 h-3.5 text-[#5269e8]" />
                  <span>Export</span>
                </button>
              </div>

              <div className="rounded-2xl bg-[#fdf2f4]/70 border border-[#f0cdd5] p-4">
                <p className="text-[13.5px] font-medium text-[#8c3448] mb-1">Delete all briefs</p>
                <p className="text-[12px] text-[#667085] mb-3">
                  This permanently removes every saved brief from your account.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => (confirmDelete ? deleteAll() : setConfirmDelete(true))}
                  className="px-3.5 py-2 rounded-xl border border-[#e5a8b7] bg-white hover:bg-[#fdf2f4] text-[#b44c62] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{confirmDelete ? 'Confirm delete all' : 'Delete all briefs'}</span>
                </button>
              </div>
            </div>
          )}

          {note && (
            <p
              role="status"
              className={`mt-4 text-[13px] font-medium px-3 py-2 rounded-xl border ${
                note.ok
                  ? 'bg-[#e3f2eb] border-[#cfe7dc] text-[#398466]'
                  : 'bg-[#fdf2f4] border-[#f0cdd5] text-[#b44c62]'
              }`}
            >
              {note.text}
            </p>
          )}

          <button
            type="button"
            className="mt-5 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[#e5e7ef] bg-white hover:bg-[#fdf2f4] hover:border-[#f0cdd5] hover:text-[#b44c62] text-[#667085] text-[13px] font-medium cursor-pointer"
            onClick={() => signOut()}
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </>
      )}
    </div>
  );
}
