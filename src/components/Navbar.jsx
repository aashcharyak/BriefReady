import React from 'react';
import { FilePlus2, ClipboardCheck, FolderClock, ChevronDown } from 'lucide-react';
import { getAvatarColorClass } from './AuthModal';

export function BriefReadyLogo({ size = 'md' }) {
  const box = size === 'sm' ? 'w-7 h-7 rounded-[9px]' : 'w-9 h-9 rounded-[11px]';
  const icon = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <div
      className={`${box} bg-gradient-to-br from-[#4055ce] via-[#5269e8] to-[#8ea0f5] text-white flex items-center justify-center shadow-[0_6px_16px_-6px_rgba(82,105,232,0.6),inset_0_1px_0_rgba(255,255,255,0.3)] shrink-0`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={icon}
        aria-hidden="true"
      >
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
        <path d="M14 3v5h5" />
        <path d="m9 15 2 2 4-4" />
      </svg>
    </div>
  );
}

export default function Navbar({
  activeTab,
  onNavigate,
  readinessPct,
  hasAnalysis,
  user,
  onOpenAuth,
}) {
  const navItems = [
    { id: 'paste', label: 'New request', shortLabel: 'New', icon: FilePlus2 },
    {
      id: 'review',
      label: 'Review brief',
      shortLabel: 'Review',
      icon: ClipboardCheck,
      badge: hasAnalysis && readinessPct !== null ? `${readinessPct}%` : null,
    },
    { id: 'history', label: 'Saved briefs', shortLabel: 'Saved', icon: FolderClock },
  ];

  const avatarStyle = getAvatarColorClass(user?.avatarColor);
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <header className="sticky top-0 z-40 bg-[#f8f7f4]/78 backdrop-blur-xl border-b border-[#e5e7ef]/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('paste')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <BriefReadyLogo />
          <div className="leading-tight">
            <span className="font-display font-semibold text-[15px] tracking-[-0.02em] text-[#172344] block">
              BriefReady
            </span>
            <span className="text-[11px] text-[#98a2b3] hidden sm:block leading-none mt-0.5">
              Clarity workspace
            </span>
          </div>
        </button>

        {/* Desktop Pill Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-1 p-1 rounded-2xl bg-white/75 border border-[#e5e7ef] shadow-[0_1px_2px_rgba(23,35,68,0.03)]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3.5 py-1.5 rounded-xl text-[13px] font-medium flex items-center gap-2 cursor-pointer transition-all ${
                  active
                    ? 'bg-[#eef0ff] text-[#4055ce] shadow-[inset_0_0_0_1px_rgba(82,105,232,0.16)]'
                    : 'text-[#667085] hover:text-[#172344] hover:bg-[#f4f5fa]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${active ? 'text-[#5269e8]' : 'text-[#98a2b3]'}`}
                />
                <span>{item.label}</span>
                {item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`tabular text-[11px] font-semibold px-1.5 py-0.5 rounded-md leading-none ${
                      active
                        ? 'bg-white text-[#4055ce] border border-[#dce1fb]'
                        : 'bg-[#f4f5fa] text-[#667085]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Profile / Sign In */}
        <button
          type="button"
          onClick={onOpenAuth}
          className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border border-[#e5e7ef] hover:border-[#cfd5e8] bg-white/90 hover:bg-white text-[13px] text-[#172344] shadow-[0_1px_3px_rgba(23,35,68,0.04)] cursor-pointer"
        >
          {user ? (
            <>
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold shadow-2xs ${avatarStyle.bg} ${avatarStyle.text}`}
              >
                {initials}
              </span>
              <div className="text-left leading-tight hidden sm:block">
                <span className="font-medium text-[#172344] block max-w-[115px] truncate text-[12.5px]">
                  {user.name}
                </span>
                {user.role && (
                  <span className="text-[11px] text-[#98a2b3] block max-w-[115px] truncate">
                    {user.role}
                  </span>
                )}
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#98a2b3]" />
            </>
          ) : (
            <span className="px-2.5 py-0.5 text-[13px] font-medium text-[#172344]">Sign in</span>
          )}
        </button>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden flex items-center border-t border-[#e5e7ef]/80 bg-[#f8f7f4]/90 px-3 py-1.5 gap-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex-1 py-2 text-center text-[12px] font-medium rounded-xl flex items-center justify-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-[#eef0ff] text-[#4055ce] shadow-[inset_0_0_0_1px_rgba(82,105,232,0.14)]'
                  : 'text-[#667085]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.shortLabel}</span>
              {item.badge && (
                <span className="tabular text-[10px] font-semibold opacity-80">{item.badge}</span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
