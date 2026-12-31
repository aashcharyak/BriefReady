import React from 'react';
import { FilePlus2, ClipboardCheck, FolderClock, ChevronDown } from 'lucide-react';
import { getAvatarColorClass } from './AuthModal';

export function BriefReadyLogo({ size = 'md' }) {
  const box = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';

  return (
    <div
      className={`${box} bg-white border border-[#11182c]/10 flex items-center justify-center overflow-hidden shadow-[0_6px_16px_-8px_rgba(17,24,44,0.28)] shrink-0`}
    >
      <img
        src="/briefready-mark.png"
        alt="BriefReady logo"
        className="w-full h-full object-contain p-0.5"
      />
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
    <header className="sticky top-0 z-40 glass-header">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('paste')}
          className="flex items-center gap-2 text-left group cursor-pointer"
        >
          <BriefReadyLogo />
          <div>
            <span className="type-body font-semibold text-[#11182c] block leading-tight">
              BriefReady
            </span>
            <span className="type-meta text-[#8490a6] hidden sm:block leading-tight">
              Clarity workspace
            </span>
          </div>
        </button>

        {/* Desktop Pill Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-2 p-2 rounded-2xl glass-pill"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`h-8 px-4 rounded-xl type-meta font-medium flex items-center gap-2 cursor-pointer transition-all ${
                  active
                    ? 'bg-[#11182c] text-white shadow-[0_6px_16px_-6px_rgba(17,24,44,0.45)]'
                    : 'text-[#5a6478] hover:text-[#11182c] hover:bg-white/80'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? 'text-[#a8b7fa]' : 'text-[#8490a6]'}`}
                />
                <span>{item.label}</span>
                {item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`tabular type-meta font-semibold px-2 rounded-md ${
                      active
                        ? 'bg-white/15 text-white'
                        : 'bg-[#eef0ff] text-[#3f55d1]'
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
          className="h-10 flex items-center gap-2 pl-2 pr-4 rounded-full glass-pill hover:bg-white/90 type-meta text-[#11182c] cursor-pointer"
        >
          {user ? (
            <>
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center type-meta font-semibold ${avatarStyle.bg} ${avatarStyle.text}`}
              >
                {initials}
              </span>
              <div className="text-left hidden sm:block leading-tight">
                <span className="font-semibold text-[#11182c] block max-w-[120px] truncate">
                  {user.name}
                </span>
              </div>
              <ChevronDown className="w-4 h-4 text-[#8490a6]" />
            </>
          ) : (
            <span className="px-2 type-body font-medium text-[#11182c]">Sign in</span>
          )}
        </button>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden flex items-center border-t border-white/70 bg-white/50 px-4 py-2 gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex-1 h-10 text-center type-meta font-medium rounded-xl flex items-center justify-center gap-2 cursor-pointer ${
                active
                  ? 'bg-[#11182c] text-white shadow-[0_6px_16px_-6px_rgba(17,24,44,0.35)]'
                  : 'text-[#5a6478]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.shortLabel}</span>
              {item.badge && (
                <span className="tabular font-semibold opacity-80">{item.badge}</span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
