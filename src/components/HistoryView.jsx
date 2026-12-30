import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  LogIn,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';

export default function HistoryView({
  canViewHistory,
  user,
  historyLoading,
  historyError,
  historyActionError,
  savedBriefs,
  deletingBriefId,
  onRefresh,
  onSignIn,
  onStartNew,
  onOpenBrief,
  onDeleteBrief,
}) {
  const [query, setQuery] = useState('');

  const filteredBriefs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return savedBriefs;
    return savedBriefs.filter((b) => {
      const title = (b.title || '').toLowerCase();
      const raw = (b.raw_request || b.analysis_json?.originalText || '').toLowerCase();
      return title.includes(q) || raw.includes(q);
    });
  }, [savedBriefs, query]);

  return (
    <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 animate-stagger-1">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5269e8] mb-1.5">
            Workspace archive
          </p>
          <h1 className="font-display text-[30px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[#172344]">
            Saved briefs
          </h1>
          <p className="text-[14px] text-[#667085] mt-1">
            Reopen past client briefs or remove ones you no longer need.
          </p>
        </div>

        {canViewHistory && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={historyLoading}
            className="br-btn-secondary self-start sm:self-auto px-3.5 py-2 text-[13px] font-medium disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#5269e8] ${historyLoading ? 'animate-spin' : ''}`}
            />
            <span>Refresh</span>
          </button>
        )}
      </div>

      {!canViewHistory ? (
        <div className="br-card p-10 sm:p-12 text-center animate-stagger-2">
          <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-[#eef0ff] border border-[#dce1fb] text-[#5269e8] flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="font-display text-[20px] font-semibold text-[#172344] mb-2">
            Sign in to view saved briefs
          </h2>
          <p className="text-[14px] text-[#667085] max-w-md mx-auto mb-6 leading-relaxed">
            {user?.isGuest
              ? 'Guest sessions are temporary and do not sync to the database. Sign in with your account to access saved briefs.'
              : 'Saved briefs are linked to your Supabase account so you can revisit and edit them anytime.'}
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="br-btn-primary px-5 py-2.5 text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5 animate-stagger-2">
          {/* Search Bar */}
          {savedBriefs.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 text-[#98a2b3] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved briefs by title or client message…"
                className="br-input w-full pl-11 pr-4 py-3 text-[14px] placeholder:text-[#98a2b3] bg-white/90"
              />
            </div>
          )}

          {/* Loading Skeletons */}
          {historyLoading && (
            <div role="status" className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="br-card p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="skeleton w-9 h-9 rounded-xl" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-3 w-3/5 rounded-full" />
                      <div className="skeleton h-2 w-1/3 rounded-full" />
                    </div>
                  </div>
                  <div className="skeleton h-2.5 w-full rounded-full" />
                  <div className="skeleton h-2.5 w-4/5 rounded-full" />
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {historyError && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-[#fdf2f4] border border-[#f0cdd5] text-[#b44c62] text-[13px] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <span>{historyError}</span>
              <button
                type="button"
                onClick={onRefresh}
                disabled={historyLoading}
                className="br-btn-secondary self-start sm:self-auto px-3.5 py-1.5 text-[12.5px] font-medium disabled:opacity-60 cursor-pointer"
              >
                Try again
              </button>
            </div>
          )}

          {historyActionError && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-[#fdf2f4] border border-[#f0cdd5] text-[#b44c62] text-[13px]"
            >
              {historyActionError}
            </div>
          )}

          {/* Empty State */}
          {!historyLoading && !historyError && savedBriefs.length === 0 && (
            <div className="br-card p-10 sm:p-12 text-center">
              <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-[#eef0ff] border border-[#dce1fb] text-[#5269e8] flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <h2 className="font-display text-[20px] font-semibold text-[#172344] mb-2">
                No saved briefs yet
              </h2>
              <p className="text-[14px] text-[#667085] mb-6 max-w-sm mx-auto">
                Analyse a client message while signed in and it will automatically appear here.
              </p>
              <button
                type="button"
                onClick={onStartNew}
                className="br-btn-primary px-5 py-2.5 text-[13.5px] font-semibold cursor-pointer"
              >
                Start a new brief
              </button>
            </div>
          )}

          {/* No search matches */}
          {!historyLoading &&
            !historyError &&
            savedBriefs.length > 0 &&
            filteredBriefs.length === 0 && (
              <div className="br-card p-8 text-center">
                <p className="text-[14px] text-[#667085]">
                  No briefs match <strong className="text-[#172344]">&ldquo;{query}&rdquo;</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="mt-3 text-[13px] font-medium text-[#5269e8] hover:underline cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            )}

          {/* Brief Cards */}
          {filteredBriefs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBriefs.map((brief) => {
                const preview = brief.raw_request || brief.analysis_json?.originalText || '';
                const items = brief.analysis_json?.items || brief.analysis_json?.points || [];
                const confirmed = items.filter((i) => i.status === 'Confirmed').length;
                const unclear = items.filter((i) => i.status === 'Unclear').length;
                const missing = items.filter((i) => i.status === 'Missing').length;
                const updatedAt = brief.updated_at
                  ? new Date(brief.updated_at).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Date unavailable';

                return (
                  <article
                    key={brief.id}
                    className="br-card br-card-hover p-5 flex flex-col"
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-9 h-9 rounded-xl bg-[#eef0ff] border border-[#dce1fb] text-[#5269e8] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display font-semibold text-[15px] text-[#172344] truncate">
                          {brief.title || 'Untitled brief'}
                        </h2>
                        <p className="mt-0.5 text-[11.5px] text-[#98a2b3] flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{updatedAt}</span>
                        </p>
                      </div>
                    </div>

                    <p className="text-[13px] text-[#667085] leading-relaxed mb-4 line-clamp-2">
                      {preview || 'No original request text was saved.'}
                    </p>

                    {/* Real Status Chips */}
                    {items.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4 text-[11px] font-medium tabular">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e3f2eb] text-[#398466]">
                          <CheckCircle2 className="w-3 h-3" />
                          {confirmed}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f0e9fc] text-[#7960b6]">
                          <HelpCircle className="w-3 h-3" />
                          {unclear}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fff0df] text-[#b77a35]">
                          <AlertCircle className="w-3 h-3" />
                          {missing}
                        </span>
                      </div>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-[#f0f2f8]">
                      <button
                        type="button"
                        onClick={() => onOpenBrief(brief)}
                        className="br-btn-primary px-3.5 py-1.5 text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Continue editing</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBrief(brief)}
                        disabled={historyLoading || deletingBriefId !== null}
                        aria-label={`Delete ${brief.title || 'saved brief'}`}
                        className="px-2.5 py-1.5 rounded-lg hover:bg-[#fdf2f4] text-[12.5px] font-medium text-[#98a2b3] hover:text-[#b44c62] disabled:opacity-60 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {deletingBriefId === brief.id ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
