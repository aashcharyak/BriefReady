import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  HelpCircle,
  LogIn,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';

const SAMPLE_REQUESTS = [
  {
    id: 'bakery',
    label: 'Bakery Website (PDF Sample)',
    text: `Build a modern website for my bakery quickly. It should have a menu page and maybe a contact page. We want it to look clean and inviting, and keep the budget affordable.`,
  },
  {
    id: 'redesign',
    label: 'Consulting Website Redesign',
    text: `Hey! We need a modern, super clean website redesign for our consulting firm ASAP. Right now it feels dated. We probably need a few pages (Home, About, Services, Contact) and maybe a client portal with custom login and billing. Keep the budget cheap since we're a small team, and we want it live very soon—ideally before our conference. Make it look similar to Stripe or Linear. Let's start fast!`,
  },
  {
    id: 'cafe',
    label: 'One-Page vs. Multi-Page Conflict',
    text: `We want a simple one-page site for our coastal coffee roastery "Tide & Bean", with separate menu and contact pages. It should feel premium yet cozy. Launch is soon, maybe next month? Not sure on photos yet, let's keep it flexible and affordable.`,
  },
];

const LOADING_MESSAGES = [
  'Reading your client’s message…',
  'Identifying project requirements…',
  'Checking what is confirmed…',
  'Finding missing information…',
  'Preparing your brief…',
];

const STATUS_LEGEND = [
  {
    label: 'Confirmed',
    hint: 'they said it',
    Icon: CheckCircle2,
    surface: 'bg-[#e3f2eb]',
    fg: 'text-[#398466]',
    border: 'border-[#cfe7dc]',
  },
  {
    label: 'Unclear',
    hint: 'ask again',
    Icon: HelpCircle,
    surface: 'bg-[#f0e9fc]',
    fg: 'text-[#7960b6]',
    border: 'border-[#e0d4f7]',
  },
  {
    label: 'Missing',
    hint: 'nobody said it',
    Icon: AlertCircle,
    surface: 'bg-[#fff0df]',
    fg: 'text-[#b77a35]',
    border: 'border-[#f5dfc1]',
  },
];

function FloatingBriefIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden lg:flex items-center justify-center w-full h-[270px] select-none"
    >
      {/* Orbital rings SVG */}
      <svg
        viewBox="0 0 360 270"
        className="absolute inset-0 w-full h-full pointer-events-none"
        fill="none"
      >
        <defs>
          <radialGradient id="brGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a8b7fa" stopOpacity="0.32" />
            <stop offset="65%" stopColor="#e7dff6" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#f8f7f4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="185" cy="135" r="128" fill="url(#brGlow)" />
        <ellipse
          cx="185"
          cy="135"
          rx="145"
          ry="74"
          stroke="#c5cef7"
          strokeWidth="1"
          strokeDasharray="4 6"
          transform="rotate(-14 185 135)"
        />
        <ellipse
          cx="185"
          cy="135"
          rx="118"
          ry="104"
          stroke="#dcd5f4"
          strokeWidth="1"
          strokeDasharray="3 7"
          className="orbit-spin"
        />
      </svg>

      {/* Delicate sparkle accents */}
      <Sparkles className="sparkle-pulse w-3.5 h-3.5 text-[#5269e8] absolute top-6 right-12" />
      <span
        className="sparkle-pulse w-1.5 h-1.5 rounded-full bg-[#a8b7fa] absolute bottom-10 left-10"
        style={{ animationDelay: '1.4s' }}
      />
      <span
        className="sparkle-pulse w-2 h-2 rounded-full bg-[#d3c7f5] absolute top-14 left-12"
        style={{ animationDelay: '2.4s' }}
      />

      {/* Sheet 3 — Missing (back) */}
      <div className="float-fast absolute top-5 right-6 w-52 rounded-2xl bg-white/88 backdrop-blur-md border border-[#e5e7ef] p-3.5 shadow-[0_14px_34px_-16px_rgba(82,105,232,0.22)] rotate-[4deg]">
        <div className="flex items-center justify-between mb-2.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fff0df] text-[#b77a35] text-[11px] font-medium">
            <AlertCircle className="w-3 h-3" />
            Missing
          </span>
          <span className="text-[10px] text-[#98a2b3] font-medium">Budget</span>
        </div>
        <div className="h-2 w-4/5 rounded-full bg-[#f4f5fa] mb-1.5" />
        <div className="h-2 w-2/3 rounded-full bg-[#fff0df]/90" />
      </div>

      {/* Sheet 2 — Unclear (middle) */}
      <div className="float-mid absolute bottom-5 right-10 w-56 rounded-2xl bg-white/92 backdrop-blur-md border border-[#e5e7ef] p-3.5 shadow-[0_18px_40px_-16px_rgba(121,96,182,0.2)] -rotate-[3deg]">
        <div className="flex items-center justify-between mb-2.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f0e9fc] text-[#7960b6] text-[11px] font-medium">
            <HelpCircle className="w-3 h-3" />
            Unclear
          </span>
          <span className="text-[10px] text-[#98a2b3] font-medium">Timeline</span>
        </div>
        <p className="text-[11.5px] text-[#667085] leading-snug italic">
          &ldquo;Need this live ASAP&rdquo;
        </p>
        <div className="mt-2 h-1.5 w-3/5 rounded-full bg-[#f0e9fc]" />
      </div>

      {/* Sheet 1 — Confirmed (front) */}
      <div className="float-slow relative z-10 w-60 -translate-x-8 rounded-2xl bg-white border border-[#dce1f5] p-4 shadow-[0_22px_50px_-18px_rgba(82,105,232,0.3)] -rotate-[1.5deg]">
        <div className="flex items-center justify-between mb-2.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e3f2eb] text-[#398466] text-[11px] font-semibold">
            <CheckCircle2 className="w-3 h-3" />
            Confirmed
          </span>
          <span className="text-[10px] text-[#98a2b3] font-medium">Scope</span>
        </div>
        <p className="text-[12.5px] font-medium text-[#172344] leading-snug">
          5-page website redesign
        </p>
        <div className="mt-2.5 pt-2.5 border-t border-[#f0f2f8] flex items-center gap-1.5 text-[11px] text-[#667085]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#398466]" />
          <span className="truncate">&ldquo;Home, About, Services…&rdquo;</span>
        </div>
      </div>
    </div>
  );
}

function AnalysisLoadingState() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((s) => (s + 1) % LOADING_MESSAGES.length);
    }, 1700);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-5 rounded-2xl bg-[#f4f5fa]/85 border border-[#e0e4f8] p-5 space-y-4 animate-fadeIn"
    >
      <div className="flex items-center gap-4">
        {/* Animated mini layered document */}
        <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-dashed border-[#a8b7fa] orbit-spin" />
          <div className="relative w-7 h-8 rounded-md bg-white border border-[#cfd6f8] shadow-xs flex flex-col justify-center gap-1 px-1.5">
            <span className="h-1 w-full rounded-full bg-[#5269e8]/70" />
            <span className="h-1 w-3/4 rounded-full bg-[#a8b7fa]" />
            <span className="h-1 w-4/5 rounded-full bg-[#e3f2eb]" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-medium text-[#172344] transition-opacity duration-300">
            {LOADING_MESSAGES[step]}
          </p>
          <p className="text-[12px] text-[#667085] mt-0.5">
            Verifying claims against verbatim client quotes
          </p>
        </div>
      </div>

      {/* Indeterminate progress track */}
      <div className="h-1.5 w-full rounded-full bg-[#e4e8fc] overflow-hidden">
        <div className="indeterminate-bar h-full w-1/3 rounded-full bg-gradient-to-r from-[#5269e8] to-[#a8b7fa]" />
      </div>

      {/* Subtle skeleton preview cards */}
      <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="rounded-xl bg-white/80 border border-[#e5e7ef] p-3 space-y-2"
          >
            <div className="skeleton h-2.5 w-14 rounded-full" />
            <div className="skeleton h-2 w-full rounded-full" />
            <div className="skeleton h-2 w-2/3 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PasteView({
  requestText,
  onChangeText,
  pasteError,
  onClearError,
  isAnalyzing,
  onAnalyse,
  recentBriefs = [],
  canViewHistory = false,
  onOpenBrief,
  onNavigateHistory,
  onOpenAuth,
}) {
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [justPasted, setJustPasted] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setSamplesOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handlePaste = () => {
    setJustPasted(true);
    setTimeout(() => setJustPasted(false), 1600);
  };

  const overLimit = requestText.length > 10000;
  const isReady = requestText.trim().length >= 20 && !overLimit;

  return (
    <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16">
      {/* Top-right Sign in action on main page */}
      {!canViewHistory && (
        <div className="flex justify-end mb-6 animate-stagger-1">
          <button
            type="button"
            onClick={onOpenAuth}
            className="h-12 px-6 rounded-full bg-[#11182c] hover:bg-[#1b2542] text-white type-body font-semibold inline-flex items-center gap-2 shadow-[0_12px_28px_-10px_rgba(17,24,44,0.52)] border border-white/10 cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#a8b7fa]" />
            <span>Sign in</span>
          </button>
        </div>
      )}

      {/* Hero */}
      <header className="grid lg:grid-cols-[1.15fr_0.85fr] gap-8 items-center mb-8 animate-stagger-1">
        <div>
          <p className="inline-flex items-center gap-2 type-meta font-semibold uppercase tracking-[0.12em] text-[#5269e8] mb-4">
            <Sparkles className="w-4 h-4" />
            <span>Your Clarity Workspace</span>
          </p>

          <h1
            className="font-extrabold leading-[0.98] tracking-[-0.035em] text-[#11182c] text-[40px] sm:text-[56px] lg:text-[68px]"
            style={{ fontFamily: "'Bricolage Grotesque', 'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            Every client has their own{' '}
            <span className="text-[#5269e8] block sm:inline">
              &ldquo;jaise jiski soch&rdquo;.
            </span>
          </h1>

          <p className="mt-4 type-body text-[#5a6478] max-w-xl">
            Turn scattered conversations into a brief you can both agree on, before you quote.{' '}
            <span className="text-[#8490a6]">No proof, no confirmed.</span>
          </p>

          {/* Status Explanation Pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            {STATUS_LEGEND.map(({ label, hint, Icon, surface, fg, border }) => (
              <div
                key={label}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border backdrop-blur-md ${surface} ${border} ${fg} type-meta`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="font-semibold">{label}</span>
                <span className="opacity-80">&mdash; {hint}</span>
              </div>
            ))}
          </div>
        </div>

        <FloatingBriefIllustration />
      </header>

      {/* Main Client Request Card — Layered Glass */}
      <section className="br-card br-card-focus animate-stagger-2 overflow-visible">
        <div className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <label
                htmlFor="client-request-input"
                className="type-title text-[#11182c] block"
              >
                Paste a client request
              </label>
              <p className="type-meta text-[#5a6478] mt-1">
                Email threads, WhatsApp chats, or discovery call notes &mdash; we verify every claim.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              {/* Sample Request Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setSamplesOpen((o) => !o)}
                  className="br-btn-secondary h-8 px-4 type-meta font-medium flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#5269e8]" />
                  <span>Try a sample</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8490a6] transition-transform duration-200 ${
                      samplesOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {samplesOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white/92 backdrop-blur-xl border border-white/90 shadow-[0_20px_48px_-16px_rgba(17,24,44,0.2)] p-2 z-30 animate-modalIn">
                    {SAMPLE_REQUESTS.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => {
                          onChangeText(sample.text);
                          onClearError();
                          setSamplesOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 rounded-xl hover:bg-[#eef0ff] transition-colors cursor-pointer group"
                      >
                        <p className="type-body font-medium text-[#11182c] group-hover:text-[#3f55d1]">
                          {sample.label}
                        </p>
                        <p className="type-meta text-[#8490a6] line-clamp-1">
                          {sample.text}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Character counter */}
              <span
                className={`tabular type-meta font-medium h-8 px-4 inline-flex items-center rounded-xl border transition-colors ${
                  overLimit
                    ? 'bg-[#fdf2f4] border-[#f0cdd5] text-[#b44c62]'
                    : justPasted
                    ? 'bg-[#eef0ff] border-[#ccd3fc] text-[#3f55d1]'
                    : 'glass-inset text-[#5a6478]'
                }`}
              >
                {requestText.length.toLocaleString()} / 10,000
              </span>
            </div>
          </div>

          <div className="relative">
            <textarea
              id="client-request-input"
              rows={7}
              value={requestText}
              onPaste={handlePaste}
              onChange={(e) => {
                onChangeText(e.target.value);
                if (pasteError) onClearError();
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isAnalyzing) onAnalyse();
              }}
              placeholder="Paste a client's email, WhatsApp conversation or discovery call notes..."
              className="br-input w-full min-h-48 max-h-[28rem] [field-sizing:content] resize-y p-4 type-body placeholder:text-[#8490a6]"
            />
            {justPasted && (
              <span className="absolute bottom-4 right-4 type-meta font-medium px-2 py-1 rounded-lg bg-[#11182c] text-white animate-fadeIn">
                Pasted
              </span>
            )}
          </div>

          {pasteError && (
            <div
              role="alert"
              className="mt-4 p-4 rounded-2xl bg-[#fdf2f4]/90 border border-[#f0cdd5] text-[#b44c62] type-meta flex items-start gap-2 animate-fadeIn"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{pasteError}</span>
            </div>
          )}

          {isAnalyzing && <AnalysisLoadingState />}
        </div>

        {/* Action Bar */}
        <div className="px-6 sm:px-8 py-4 bg-white/40 border-t border-white/70 rounded-b-[1.5rem] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 type-meta text-[#5a6478]">
            <p className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#5269e8] shrink-0" />
              <span>
                Text is sent to Gemini Flash AI for extraction. Remove passwords, API keys, and sensitive financial data first.
              </span>
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {requestText && !isAnalyzing && (
              <button
                type="button"
                onClick={() => {
                  onChangeText('');
                  onClearError();
                }}
                className="h-10 px-4 rounded-xl type-body font-medium text-[#5a6478] hover:text-[#11182c] hover:bg-white/70 flex items-center gap-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Clear</span>
              </button>
            )}

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onAnalyse}
              className={`br-btn-primary h-10 px-6 type-body font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                !isReady && !isAnalyzing && requestText.length > 0 ? 'opacity-80' : ''
              }`}
            >
              <span>{isAnalyzing ? 'Analysing…' : 'Analyse request'}</span>
              {!isAnalyzing && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </section>

      {/* Cancel! Cancel! Cancel! — Dark Glass Contrast Strip */}
      <div className="mt-8 p-6 glass-dark flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-stagger-3">
        <div
          className="relative z-10 flex flex-wrap items-center gap-4"
          aria-label="Repeated project cancellation stamps"
        >
          {['-rotate-3', 'rotate-2', '-rotate-1'].map((tilt, idx) => (
            <span
              key={idx}
              className={`inline-block font-display type-title font-bold tracking-tight text-rose-200 bg-rose-500/20 border-2 border-rose-300/45 rounded-xl px-4 py-2 shadow-[0_8px_24px_-10px_rgba(244,63,94,0.45)] backdrop-blur-md select-none transition-transform duration-200 hover:scale-105 ${tilt}`}
            >
              Cancel!
            </span>
          ))}
        </div>
        <p className="relative z-10 type-body font-medium text-white/90 max-w-xs">
          Don&rsquo;t let a misunderstood brief end your project like this.
        </p>
      </div>

      {/* Secondary Section: Pick up where you left off */}
      <section className="mt-12 animate-stagger-3">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="type-title text-[#11182c]">
              Pick up where you left off
            </h2>
            <p className="type-meta text-[#5a6478] mt-1">
              {canViewHistory
                ? 'Your most recent saved briefs from Supabase.'
                : 'Sign in to automatically save and reopen client briefs.'}
            </p>
          </div>
          {canViewHistory && recentBriefs.length > 0 && (
            <button
              type="button"
              onClick={onNavigateHistory}
              className="type-meta font-semibold text-[#5269e8] hover:text-[#3f55d1] flex items-center gap-2 cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {canViewHistory && recentBriefs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentBriefs.slice(0, 3).map((brief) => {
              const items = brief.analysis_json?.items || brief.analysis_json?.points || [];
              const confirmed = items.filter((i) => i.status === 'Confirmed').length;
              const updatedAt = brief.updated_at
                ? new Date(brief.updated_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })
                : 'Saved';

              return (
                <button
                  key={brief.id}
                  type="button"
                  onClick={() => onOpenBrief(brief)}
                  className="br-card br-card-hover text-left p-6 flex flex-col cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-2 type-meta font-semibold px-2 py-1 rounded-full bg-[#e3f5ec] text-[#1f7a57]">
                      <CheckCircle2 className="w-4 h-4" />
                      {confirmed}/{items.length || 0} confirmed
                    </span>
                    <span className="type-meta text-[#8490a6] flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {updatedAt}
                    </span>
                  </div>
                  <h3 className="type-body font-semibold text-[#11182c] truncate">
                    {brief.title || 'Untitled brief'}
                  </h3>
                  <p className="type-meta text-[#5a6478] mt-2 line-clamp-2">
                    {brief.raw_request || brief.analysis_json?.originalText || ''}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="br-card p-6 flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#eef0ff] border border-[#dce1fb] text-[#5269e8] flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h3 className="type-body font-semibold text-[#11182c]">
                {canViewHistory ? 'No saved briefs yet' : 'Keep every brief in one workspace'}
              </h3>
              <p className="type-meta text-[#5a6478] mt-1 max-w-md">
                {canViewHistory
                  ? 'Once you analyse a client request above, it will appear here so you can return to it anytime.'
                  : 'Create an account or sign in to save analysed briefs, track client replies, and pick up where you left off.'}
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
