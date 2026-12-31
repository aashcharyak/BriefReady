import React from 'react';
import {
  FilePlus2,
  ClipboardCheck,
  FolderClock,
  LogIn,
  X,
  ShieldCheck,
} from 'lucide-react';
import { BriefReadyLogo } from './Navbar';
import { getAvatarColorClass } from './AuthModal';

export default function Sidebar({
  activeTab,
  onNavigate,
  readinessPct,
  hasAnalysis,
  user,
  onOpenAuth,
  isOpen = false,
  onClose,
}) {
  const navItems = [
    { id: 'paste', label: 'New request', icon: FilePlus2 },
    {
      id: 'review',
      label: 'Review brief',
      icon: ClipboardCheck,
      badge: hasAnalysis && readinessPct !== null ? `${readinessPct}%` : null,
    },
    { id: 'history', label: 'Saved briefs', icon: FolderClock },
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

  const handleSelect = (tabId) => {
    onNavigate(tabId);
    if (onClose) onClose();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-6 select-none">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 mb-8">
          <button
            type="button"
            onClick={() => handleSelect('paste')}
            className="flex items-center gap-2 text-left cursor-pointer"
          >
            <BriefReadyLogo />
            <div>
              <span className="type-body font-semibold text-[#11182c] block leading-tight">
                BriefReady
              </span>
              <span className="type-meta text-[#8490a6] block leading-tight">
                Clarity workspace
              </span>
            </div>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="lg:hidden w-8 h-8 rounded-xl flex items-center justify-center text-[#5a6478] hover:text-[#11182c] hover:bg-white/80 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Section */}
        <p className="type-meta font-semibold uppercase tracking-[0.12em] text-[#8490a6] px-4 mb-2">
          Workspace
        </p>

        <nav aria-label="Sidebar navigation" className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full h-12 px-4 rounded-2xl type-body font-medium flex items-center justify-between gap-2 cursor-pointer transition-all ${
                  active
                    ? 'bg-[#11182c] text-white shadow-[0_10px_24px_-10px_rgba(17,24,44,0.5)]'
                    : 'text-[#5a6478] hover:text-[#11182c] hover:bg-white/70'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#a8b7fa]' : 'text-[#8490a6]'}`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`tabular type-meta font-semibold px-2 rounded-md shrink-0 ${
                      active ? 'bg-white/15 text-white' : 'bg-[#eef0ff] text-[#3f55d1]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Rule Card + Account */}
      <div className="space-y-4">
        <div className="p-4 glass-dark rounded-2xl">
          <div className="relative z-10 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-1" />
            <div>
              <p className="type-meta font-semibold text-white">No proof, no confirmed.</p>
              <p className="type-meta text-white/65 mt-1">
                Every confirmed item stays tied to a verbatim quote.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onOpenAuth();
            if (onClose) onClose();
          }}
          className="w-full p-2 rounded-2xl glass-pill hover:bg-white/90 flex items-center gap-2 cursor-pointer"
        >
          {user ? (
            <>
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center type-meta font-semibold shrink-0 ${avatarStyle.bg} ${avatarStyle.text}`}
              >
                {initials}
              </span>
              <div className="text-left min-w-0 flex-1 leading-tight">
                <span className="type-body font-semibold text-[#11182c] block truncate">
                  {user.name}
                </span>
                <span className="type-meta text-[#8490a6] block truncate">
                  {user.role || user.email}
                </span>
              </div>
            </>
          ) : (
            <div className="w-full h-8 px-2 flex items-center justify-center gap-2 type-body font-semibold text-[#11182c]">
              <LogIn className="w-4 h-4 text-[#5269e8]" />
              <span>Sign in</span>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Frosted Glass Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen z-30 bg-white/55 backdrop-blur-2xl border-r border-white/80 shadow-[4px_0_32px_-20px_rgba(17,24,44,0.16)]">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-[#11182c]/40 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && onClose) onClose();
          }}
        >
          <aside className="w-72 max-w-[85vw] h-full bg-[#f3f5fa]/95 backdrop-blur-2xl border-r border-white/90 shadow-[16px_0_48px_-16px_rgba(17,24,44,0.3)] animate-fadeIn">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
