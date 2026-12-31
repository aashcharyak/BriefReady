import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import { BriefReadyLogo } from './Navbar';

export default function DashboardLayout({
  activeTab,
  onNavigate,
  readinessPct,
  hasAnalysis,
  user,
  onOpenAuth,
  children,
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen relative z-10">
      <Sidebar
        activeTab={activeTab}
        onNavigate={onNavigate}
        readinessPct={readinessPct}
        hasAnalysis={hasAnalysis}
        user={user}
        onOpenAuth={onOpenAuth}
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact mobile/tablet top bar */}
        <header className="lg:hidden sticky top-0 z-30 glass-header h-16 px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="w-10 h-10 rounded-xl glass-pill flex items-center justify-center text-[#11182c] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('paste')}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <BriefReadyLogo size="sm" />
              <span className="type-body font-semibold text-[#11182c]">BriefReady</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAuth}
            className="h-8 px-4 rounded-full glass-pill type-meta font-semibold text-[#11182c] cursor-pointer"
          >
            {user ? user.name : 'Sign in'}
          </button>
        </header>

        <div className="flex-1 flex flex-col">{children}</div>
      </div>
    </div>
  );
}
