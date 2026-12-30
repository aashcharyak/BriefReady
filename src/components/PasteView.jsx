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
  Shield,
  Sparkles,
  X,
} from 'lucide-react';

const SAMPLE_REQUESTS = [
  {
    id: 'redesign',
    label: 'Vague Website Redesign',
    text: `Hey! We need a modern, super clean website redesign for our consulting firm ASAP. Right now it feels dated. We probably need a few pages (Home, About, Services, Contact) and maybe a client portal with custom login and billing. Keep the budget cheap since we're a small team, and we want it live very soon—ideally before our conference. Make it look similar to Stripe or Linear. Let's start fast!`,
  },
  {
    id: 'mvp',
    label: 'Rushed Mobile MVP',
    text: `Hi team, looking to build a nice mobile app MVP for local dog walkers. Needs real-time GPS tracking, in-app chat, and automated payouts. Timeline is flexible, though our investors want a working beta ASAP. We haven't finalized the logo or copy yet, so just use something clean for now. Budget is tight, hoping to keep it reasonable.`,
  },
  {
    id: 'brand',
    label: 'Ambiguous Brand Refresh',
    text: `We want a fresh brand identity and a simple landing page for our coastal coffee roastery "Tide & Bean". It should feel premium yet cozy, with a few social templates. Launch is soon, maybe next month? Not sure on exact deliverables yet, let's keep it flexible and affordable.`,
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
    <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-11 pb-16">
      {/* Compact Hero */}
      <header className="grid lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-10 items-center mb-8 animate-stagger-1">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5269e8] mb-3.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Your Clarity Workspace</span>
          </p>

          <h1
            className="font-extrabold leading-[0.98] tracking-[-0.035em] text-[#172344] text-[40px] sm:text-[56px] lg:text-[68px]"
            style={{ fontFamily: "'Bricolage Grotesque', 'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            Every client has their own{' '}
            <span className="text-[#4055ce] block sm:inline">
              &ldquo;jaise jiski soch&rdquo;.
            </span>
          </h1>

          <p className="mt-4 text-[15px] sm:text-[16px] text-[#667085] leading-relaxed max-w-xl">
            Turn scattered conversations into a brief you can both agree on, before you quote.{' '}
            <span className="text-[#98a2b3]">From client chaos to clarity.</span>
          </p>

          {/* Status Explanation Pills */}
          <div className="mt-6 flex flex-wrap gap-2.5">
            {STATUS_LEGEND.map(({ label, hint, Icon, surface, fg, border }) => (
              <div
                key={label}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border ${surface} ${border} ${fg} text-[12.5px]`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="font-semibold">{label}</span>
                <span className="opacity-75">&mdash; {hint}.</span>
              </div>
            ))}
          </div>
        </div>

        <FloatingBriefIllustration />
      </header>

      {/* Main Client Request Card */}
      <section className="br-card br-card-focus animate-stagger-2 overflow-visible">
        <div className="p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <label
                htmlFor="client-request-input"
                className="font-display text-[17px] font-semibold text-[#172344] block"
              >
                Paste a client request
              </label>
              <p className="text-[13px] text-[#667085] mt-0.5">
                Email threads, WhatsApp chats, or rough discovery call notes — we verify every
                claim.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-center">
              {/* Sample Request Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setSamplesOpen((o) => !o)}
                  className="br-btn-secondary px-3 py-1.5 text-[12.5px] font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#5269e8]" />
                  <span>Try a sample</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#98a2b3] transition-transform duration-200 ${
                      samplesOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {samplesOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white/98 backdrop-blur-md border border-[#e5e7ef] shadow-[0_18px_40px_-14px_rgba(23,35,68,0.18)] p-1.5 z-30 animate-modalIn">
                    {SAMPLE_REQUESTS.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => {
                          onChangeText(sample.text);
                          onClearError();
                          setSamplesOpen(false);
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#eef0ff] transition-colors cursor-pointer group"
                      >
                        <p className="text-[13px] font-medium text-[#172344] group-hover:text-[#4055ce]">
                          {sample.label}
                        </p>
                        <p className="text-[11.5px] text-[#98a2b3] line-clamp-1 mt-0.5">
                          {sample.text}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Character counter */}
              <span
                className={`tabular text-[12px] font-medium px-2.5 py-1 rounded-lg border transition-colors ${
                  overLimit
                    ? 'bg-[#fdf2f4] border-[#f0cdd5] text-[#b44c62]'
                    : justPasted
                    ? 'bg-[#eef0ff] border-[#ccd3fc] text-[#4055ce]'
                    : 'bg-[#f4f5fa] border-[#e5e7ef] text-[#667085]'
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
              className="br-input w-full min-h-44 max-h-[28rem] [field-sizing:content] resize-y p-4 sm:p-5 text-[15px] leading-relaxed placeholder:text-[#98a2b3]"
            />
            {justPasted && (
              <span className="absolute bottom-3 right-3 text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#eef0ff] text-[#4055ce] border border-[#dce1fb] animate-fadeIn">
                Pasted
              </span>
            )}
          </div>

          {pasteError && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-xl bg-[#fdf2f4] border border-[#f0cdd5] text-[#b44c62] text-[13px] flex items-start gap-2.5 animate-fadeIn"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{pasteError}</span>
            </div>
          )}

          {isAnalyzing && <AnalysisLoadingState />}
        </div>

        {/* Action Bar */}
        <div className="px-5 sm:px-7 py-4 bg-[#f4f5fa]/65 border-t border-[#e5e7ef] rounded-b-[1.25rem] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-[#667085]">
            <p className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#5269e8] shrink-0" />
              <span>
                Remove passwords, API keys and sensitive financial information before pasting.
              </span>
            </p>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#eef0ff] border border-[#dce1fb] text-[11px] font-medium text-[#4055ce]">
              <Sparkles className="w-3 h-3" />
              Powered by Gemini Flash
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            {requestText && !isAnalyzing && (
              <button
                type="button"
                onClick={() => {
                  onChangeText('');
                  onClearError();
                }}
                className="px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-[#667085] hover:text-[#172344] hover:bg-white/80 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={onAnalyse}
              className={`br-btn-primary px-6 py-2.5 text-[14px] font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                !isReady && !isAnalyzing && requestText.length > 0 ? 'opacity-80' : ''
              }`}
            >
              <span>{isAnalyzing ? 'Analysing…' : 'Analyse request'}</span>
              {!isAnalyzing && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </section>

      {/* Cancel! Cancel! Cancel! Strip */}
      <div className="mt-8 py-5 px-5 sm:px-6 border-y border-[#e5e7ef] flex flex-wrap items-center justify-between gap-4 animate-stagger-3">
        <div className="flex flex-wrap items-center gap-3" aria-label="Cancel! Cancel! Cancel!">
          {['-rotate-3', 'rotate-2', '-rotate-1'].map((tilt, idx) => (
            <span
              key={idx}
              className={`inline-block font-display text-[17px] sm:text-[19px] font-bold tracking-tight text-[#b44c62] bg-[#fdf2f4] border-2 border-[#e5a8b7] rounded-lg px-3.5 py-1 shadow-[0_6px_16px_-10px_rgba(180,76,98,0.4)] select-none transition-transform duration-200 hover:scale-105 ${tilt}`}
            >
              Cancel!
            </span>
          ))}
        </div>
        <p className="font-display text-[15px] sm:text-[16px] font-semibold text-[#172344] max-w-xs leading-snug">
          Don&rsquo;t let a misunderstood brief end your project like this.
        </p>
      </div>

      {/* Secondary Section: Pick up where you left off (Real data only) */}
      <section className="mt-12 animate-stagger-3">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-[20px] font-semibold text-[#172344]">
              Pick up where you left off
            </h2>
            <p className="text-[13px] text-[#667085] mt-0.5">
              {canViewHistory
                ? 'Your most recent saved briefs from Supabase.'
                : 'Sign in to automatically save and reopen client briefs.'}
            </p>
          </div>
          {canViewHistory && recentBriefs.length > 0 && (
            <button
              type="button"
              onClick={onNavigateHistory}
              className="text-[13px] font-medium text-[#5269e8] hover:text-[#4055ce] flex items-center gap-1 cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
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
                  className="br-card br-card-hover text-left p-5 flex flex-col cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#e3f2eb] text-[#398466]">
                      <CheckCircle2 className="w-3 h-3" />
                      {confirmed}/{items.length || 0} confirmed
                    </span>
                    <span className="text-[11px] text-[#98a2b3] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {updatedAt}
                    </span>
                  </div>
                  <h3 className="font-display text-[15px] font-semibold text-[#172344] truncate">
                    {brief.title || 'Untitled brief'}
                  </h3>
                  <p className="text-[12.5px] text-[#667085] mt-1 line-clamp-2 leading-relaxed">
                    {brief.raw_request || brief.analysis_json?.originalText || ''}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="br-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#eef0ff] border border-[#dce1fb] text-[#5269e8] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-[15px] font-semibold text-[#172344]">
                  {canViewHistory ? 'No saved briefs yet' : 'Keep every brief in one workspace'}
                </h3>
                <p className="text-[13px] text-[#667085] mt-0.5 max-w-md leading-relaxed">
                  {canViewHistory
                    ? 'Once you analyse a client request above, it will appear here so you can return to it anytime.'
                    : 'Create an account or sign in to save analysed briefs, track client replies, and pick up where you left off.'}
                </p>
              </div>
            </div>
            {!canViewHistory && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="br-btn-secondary px-4 py-2.5 text-[13px] font-medium shrink-0 cursor-pointer"
              >
                Sign in to save briefs
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
