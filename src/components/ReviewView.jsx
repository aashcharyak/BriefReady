import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Copy,
  Edit3,
  FileText,
  HelpCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';

export default function ReviewView({
  analysis,
  pendingChange,
  onClearPendingChange,
  onApproveChange,
  approvalLog,
  onSelectQuickAnswer,
  onStageInlineEdit,
  onToggleChecklistItem,
  onTrackReply,
  onNewRequest,
  signature,
  onNotify,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [highlightedTerm, setHighlightedTerm] = useState(null);
  const [showChecklist, setShowChecklist] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyNotice, setReplyNotice] = useState('');
  const [replyError, setReplyError] = useState('');

  const handleCopySummary = () => {
    const lines = [
      'BRIEFREADY SUMMARY',
      '==================',
      ...analysis.items.map(
        (i) =>
          `[${i.status.toUpperCase()}] ${i.category}: ${i.value}${
            i.quote ? ` (Quote: "${i.quote}")` : ''
          }`
      ),
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedBrief(true);
    onNotify?.('Brief summary copied to clipboard.');
    setTimeout(() => setCopiedBrief(false), 2000);
  };

  const copyQuestions = () => {
    const questions = analysis.questions || [];
    if (!questions.length) {
      onNotify?.('No client questions available yet.', 'error');
      return;
    }

    const openIds = new Set(
      analysis.items.filter((i) => i.status !== 'Confirmed').map((i) => i.id)
    );
    const openQuestions = questions.filter((q) => openIds.has(q.targetItemId));
    const toCopy = openQuestions.length > 0 ? openQuestions : questions;

    const lines = toCopy.map((q, n) => `${n + 1}. ${q.question}`);
    if (signature) lines.push('', signature);
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedQuestions(true);
    onNotify?.(`Copied ${toCopy.length} client question${toCopy.length === 1 ? '' : 's'}.`);
    setTimeout(() => setCopiedQuestions(false), 2000);
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setReplyError('');
    setReplyNotice('');
    setReplyLoading(true);
    try {
      const updatedCount = await onTrackReply(replyText.trim());
      if (updatedCount > 0) {
        const msg = `Promoted ${updatedCount} point${updatedCount === 1 ? '' : 's'} to Confirmed with verbatim proof.`;
        setReplyNotice(msg);
        onNotify?.(msg);
        setReplyText('');
      } else {
        setReplyNotice('Reply checked — no new quote-verified confirmations were found.');
      }
    } catch (err) {
      setReplyError(err?.message || 'Could not process client reply.');
    } finally {
      setReplyLoading(false);
    }
  };

  const renderedOriginalMessage = useMemo(() => {
    const { originalText, vagueMatches } = analysis;
    if (!vagueMatches || !vagueMatches.length) return <span>{originalText}</span>;

    const nodes = [];
    let cursor = 0;

    vagueMatches.forEach((m) => {
      if (m.index > cursor) {
        nodes.push(<span key={`txt-${cursor}`}>{originalText.slice(cursor, m.index)}</span>);
      }
      const termLower = m.term.toLowerCase();
      const isSelected = highlightedTerm === termLower;

      nodes.push(
        <button
          key={m.id}
          type="button"
          onMouseEnter={() => setHighlightedTerm(termLower)}
          onMouseLeave={() => setHighlightedTerm(null)}
          onClick={() => setHighlightedTerm(isSelected ? null : termLower)}
          title={m.reason}
          className={`inline-block px-1.5 py-0.5 mx-0.5 rounded-md border text-[12px] cursor-pointer transition-all ${
            isSelected
              ? 'bg-[#e0d4f7] border-[#7960b6] text-[#172344] font-semibold shadow-2xs'
              : 'bg-[#f0e9fc] border-[#d9ccf4] text-[#5e4696] hover:bg-[#e7dcf9]'
          }`}
        >
          {originalText.slice(m.index, m.index + m.length)}
        </button>
      );
      cursor = m.index + m.length;
    });

    if (cursor < originalText.length) {
      nodes.push(<span key="txt-end">{originalText.slice(cursor)}</span>);
    }
    return nodes;
  }, [analysis, highlightedTerm]);

  const filteredItems = useMemo(() => {
    if (statusFilter === 'All') return analysis.items;
    return analysis.items.filter((i) => i.status === statusFilter);
  }, [analysis.items, statusFilter]);

  const statusCounts = useMemo(
    () => ({
      All: analysis.items.length,
      Confirmed: analysis.items.filter((i) => i.status === 'Confirmed').length,
      Unclear: analysis.items.filter((i) => i.status === 'Unclear').length,
      Missing: analysis.items.filter((i) => i.status === 'Missing').length,
    }),
    [analysis.items]
  );

  const readinessPct = statusCounts.All
    ? Math.round((statusCounts.Confirmed / statusCounts.All) * 100)
    : 0;

  const checklistDoneCount = analysis.checklist.filter((c) => c.done).length;

  return (
    <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 animate-stagger-1">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <h1 className="font-display text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[#172344]">
              Review &amp; clarify brief
            </h1>
            {analysis.mode && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                  analysis.mode === 'gemini'
                    ? 'bg-[#eef0ff] text-[#4055ce] border-[#d3daf9]'
                    : 'bg-[#f4f5fa] text-[#667085] border-[#e5e7ef]'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                {analysis.mode === 'gemini' ? 'Gemini Flash' : 'Fallback mode'}
              </span>
            )}
          </div>
          <p className="flex items-center gap-1.5 text-[12.5px] text-[#667085]">
            <Clock className="w-3.5 h-3.5 text-[#98a2b3]" />
            <span>Analysed at {analysis.analyzedAt}</span>
            <span className="text-[#d0d5dd]">&middot;</span>
            <span>No proof, no confirmed.</span>
          </p>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowChecklist((v) => !v)}
            className={`px-3.5 py-2 rounded-xl border text-[13px] font-medium flex items-center gap-1.5 cursor-pointer ${
              showChecklist
                ? 'bg-[#172344] text-white border-[#172344]'
                : 'br-btn-secondary'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span className="tabular">
              Checklist ({checklistDoneCount}/{analysis.checklist.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              document.getElementById('client-questions')?.scrollIntoView({ behavior: 'smooth' })
            }
            className="br-btn-secondary px-3.5 py-2 text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#5269e8]" />
            <span className="tabular">Questions ({analysis.questions?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={copyQuestions}
            className="br-btn-secondary px-3.5 py-2 text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
          >
            {copiedQuestions ? (
              <Check className="w-3.5 h-3.5 text-[#398466]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#5269e8]" />
            )}
            <span>{copiedQuestions ? 'Copied questions' : 'Copy questions'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="br-btn-secondary px-3.5 py-2 text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
          >
            {copiedBrief ? (
              <Check className="w-3.5 h-3.5 text-[#398466]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#5269e8]" />
            )}
            <span>{copiedBrief ? 'Copied brief' : 'Copy brief'}</span>
          </button>

          <button
            type="button"
            onClick={onNewRequest}
            className="br-btn-primary px-4 py-2 text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New request</span>
          </button>
        </div>
      </div>

      {/* Soft Intelligence Progress Summary Card (Replaces harsh yellow box) */}
      <section className="br-card p-5 sm:p-6 mb-6 animate-stagger-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-[36px] font-semibold leading-none text-[#172344] tabular">
              {readinessPct}%
            </span>
            <div>
              <p className="text-[14px] font-semibold text-[#172344]">Brief readiness</p>
              <p className="text-[12.5px] text-[#667085] tabular">
                {statusCounts.Confirmed} of {statusCounts.All} points confirmed with evidence
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e3f2eb] text-[#398466]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="tabular">{statusCounts.Confirmed} Confirmed</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f0e9fc] text-[#7960b6]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="tabular">{statusCounts.Unclear} Unclear</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fff0df] text-[#b77a35]">
              <AlertCircle className="w-3.5 h-3.5" />
              <span className="tabular">{statusCounts.Missing} Missing</span>
            </span>
          </div>
        </div>

        {/* Segmented semantic progress strip */}
        <div className="mt-4 flex gap-1.5">
          {analysis.items.map((item) => {
            const barClass =
              item.status === 'Confirmed'
                ? 'bg-[#398466]'
                : item.status === 'Unclear'
                ? 'bg-[#a48be0]'
                : 'bg-[#f1d5b3]';
            return (
              <span
                key={item.id}
                title={`${item.category}: ${item.status}`}
                className={`h-2 flex-1 rounded-full transition-colors duration-300 ${barClass}`}
              />
            );
          })}
        </div>
      </section>

      {/* Pending User-Approval Banner */}
      {pendingChange && (
        <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-[#172344] text-white shadow-[0_18px_40px_-14px_rgba(23,35,68,0.45)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-modalIn">
          <div className="text-[13px] space-y-1">
            <p className="text-[#a8b7fa] text-[11px] uppercase tracking-wider font-semibold">
              Approval required &middot; {pendingChange.source}
            </p>
            <p className="text-white/90 leading-snug">
              Update <strong className="text-white">{pendingChange.category}</strong> to{' '}
              <span className="px-2 py-0.5 rounded-md bg-white/15 font-medium text-white">
                &ldquo;{pendingChange.newValue}&rdquo;
              </span>{' '}
              and mark as <strong className="text-[#8ee0be]">Confirmed</strong>?
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearPendingChange}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[13px] font-medium text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onApproveChange}
              className="px-4 py-2 rounded-xl bg-[#5269e8] hover:bg-[#667cf0] text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Approve change</span>
            </button>
          </div>
        </div>
      )}

      {/* Contradiction Alerts */}
      {analysis.contradictions.length > 0 && (
        <div className="mb-6 space-y-3 animate-fadeIn">
          {analysis.contradictions.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-2xl bg-[#fdf2f4] border border-[#f0cdd5] text-[#172344] flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-xl bg-white border border-[#f0cdd5] flex items-center justify-center shrink-0 text-[#b44c62]">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="text-[13px] leading-relaxed">
                <p className="font-semibold text-[#8c3448]">Conflict detected: {c.title}</p>
                <p className="text-[#667085] mt-0.5">{c.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main 2-Column Workspace: Main content left, Contextual panel right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN — Main brief content */}
        <div className="lg:col-span-7 space-y-5 animate-stagger-3">
          {/* Expandable Checklist */}
          {showChecklist && (
            <section className="br-card p-5 animate-fadeIn">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="font-display text-[17px] font-semibold text-[#172344]">
                  Deliverables checklist
                </h2>
                <button
                  type="button"
                  onClick={() => setShowChecklist(false)}
                  className="text-[12.5px] font-medium text-[#667085] hover:text-[#172344] cursor-pointer"
                >
                  Hide
                </button>
              </div>
              <div className="space-y-2">
                {analysis.checklist.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleChecklistItem(item.id)}
                    className="w-full text-left p-3 rounded-xl bg-[#fbf9f6] hover:bg-[#eef0ff]/70 border border-[#e5e7ef] flex items-center gap-3 text-[13.5px] cursor-pointer"
                  >
                    {item.done ? (
                      <CheckSquare className="w-4 h-4 text-[#398466] shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-[#98a2b3] shrink-0" />
                    )}
                    <span className={item.done ? 'line-through text-[#98a2b3]' : 'text-[#172344]'}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {['All', 'Confirmed', 'Unclear', 'Missing'].map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium border cursor-pointer tabular ${
                    active
                      ? 'bg-[#172344] text-white border-[#172344] shadow-2xs'
                      : 'bg-white/90 text-[#667085] border-[#e5e7ef] hover:text-[#172344] hover:border-[#cfd5e8]'
                  }`}
                >
                  {tab} ({statusCounts[tab]})
                </button>
              );
            })}
          </div>

          {/* Requirement Cards */}
          <div className="space-y-3.5">
            {filteredItems.map((item) => {
              const isHighlighted =
                highlightedTerm && item.linkedTerms?.some((t) => t.toLowerCase() === highlightedTerm);

              const badgeStyle =
                item.status === 'Confirmed'
                  ? 'bg-[#e3f2eb] text-[#398466] border-[#cfe7dc]'
                  : item.status === 'Unclear'
                  ? 'bg-[#f0e9fc] text-[#7960b6] border-[#e0d4f7]'
                  : 'bg-[#fff0df] text-[#b77a35] border-[#f5dfc1]';

              const accentBorder =
                item.status === 'Confirmed'
                  ? 'border-l-[#398466]'
                  : item.status === 'Unclear'
                  ? 'border-l-[#7960b6]'
                  : 'border-l-[#b77a35]';

              const StatusIcon =
                item.status === 'Confirmed'
                  ? CheckCircle2
                  : item.status === 'Unclear'
                  ? HelpCircle
                  : AlertCircle;

              return (
                <article
                  key={item.id}
                  className={`br-card p-5 border-l-[3px] ${accentBorder} ${
                    isHighlighted
                      ? 'ring-2 ring-[#5269e8]/30 border-[#a8b7fa]'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#98a2b3]">
                        {item.category}
                      </span>
                      {editingItemId === item.id ? (
                        <div className="mt-2 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            className="br-input flex-1 px-3 py-2 text-[13px]"
                            autoFocus
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (!editDraft.trim()) return;
                                onStageInlineEdit(item, editDraft.trim());
                                setEditingItemId(null);
                              }}
                              className="br-btn-primary px-3.5 py-2 text-[12.5px] font-semibold cursor-pointer"
                            >
                              Stage edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingItemId(null)}
                              className="br-btn-secondary px-3 py-2 text-[12.5px] font-medium cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <h3 className="font-display text-[16px] font-semibold text-[#172344] mt-0.5 leading-snug">
                          {item.value}
                        </h3>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11.5px] font-semibold ${badgeStyle}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        {item.status}
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit ${item.category}`}
                        onClick={() => {
                          setEditingItemId(item.id);
                          setEditDraft(item.value === 'To be confirmed' ? '' : item.value);
                        }}
                        className="p-1.5 rounded-lg text-[#98a2b3] hover:text-[#5269e8] hover:bg-[#eef0ff] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-[13.5px] text-[#667085] mb-3 leading-relaxed">
                    {item.summary}
                  </p>

                  {item.quote ? (
                    <blockquote className="px-3.5 py-2.5 rounded-xl bg-[#f4f5fa] border-l-2 border-[#a8b7fa] text-[12.5px] text-[#172344]/85 italic leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>
                  ) : (
                    <div className="px-3.5 py-2.5 rounded-xl bg-[#fbf9f6] border border-dashed border-[#d9dce8] text-[12.5px] text-[#667085]">
                      No verbatim quote found &mdash; stays{' '}
                      <strong className="font-semibold text-[#172344]">To be confirmed</strong>.
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Prioritized Client Questions */}
          {analysis.questions.length > 0 && (
            <section
              id="client-questions"
              className="br-card p-5 sm:p-6 scroll-mt-24"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display text-[18px] font-semibold text-[#172344] flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#5269e8]" />
                    <span>Prioritized client questions</span>
                  </h2>
                  <p className="text-[13px] text-[#667085] mt-0.5">
                    Pick a quick answer to stage a requirement update — nothing changes without
                    your approval.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={copyQuestions}
                  className="br-btn-secondary self-start sm:self-center px-3 py-1.5 text-[12px] font-medium flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedQuestions ? (
                    <Check className="w-3.5 h-3.5 text-[#398466]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#5269e8]" />
                  )}
                  <span>{copiedQuestions ? 'Copied' : 'Copy all'}</span>
                </button>
              </div>

              <div className="space-y-3.5">
                {analysis.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-2xl bg-[#fbf9f6] border border-[#e5e7ef]"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="tabular text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#eef0ff] text-[#4055ce]">
                        Q{idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#98a2b3]">
                        {q.category}
                      </span>
                    </div>
                    <p className="text-[14px] font-medium text-[#172344] mb-3">{q.question}</p>
                    <div className="flex flex-wrap gap-2">
                      {q.choices.map((choice) => {
                        const isStaged =
                          pendingChange &&
                          pendingChange.targetItemId === q.targetItemId &&
                          pendingChange.newValue === choice;

                        return (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => onSelectQuickAnswer(q, choice)}
                            className={`px-3 py-1.5 rounded-xl text-[12.5px] border cursor-pointer ${
                              isStaged
                                ? 'bg-[#5269e8] text-white border-[#5269e8] font-medium shadow-xs'
                                : 'bg-white hover:bg-[#eef0ff] text-[#172344] border-[#e5e7ef] hover:border-[#ccd3fc]'
                            }`}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN — Contextual message, reply tracker & audit log */}
        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-24 animate-stagger-3">
          {/* Original Client Message */}
          <section className="br-card p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[#172344]">
                <FileText className="w-4 h-4 text-[#5269e8]" />
                <span>Original message</span>
              </div>
              <span className="tabular text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#f0e9fc] text-[#7960b6] border border-[#e0d4f7]">
                {analysis.vagueMatches.length} vague phrase
                {analysis.vagueMatches.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#fbf9f6] border border-[#e5e7ef] text-[13.5px] leading-[1.7] text-[#172344]">
              {renderedOriginalMessage}
            </div>

            <p className="mt-3 text-[12px] text-[#98a2b3]">
              Hover or tap any highlighted lavender phrase to focus its linked requirement.
            </p>
          </section>

          {/* Track Client Reply */}
          <section className="br-card p-5">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[#172344] mb-1">
              <Send className="w-3.5 h-3.5 text-[#5269e8]" />
              <span>Track client reply</span>
            </div>
            <p className="text-[12.5px] text-[#667085] mb-3.5 leading-relaxed">
              Paste a follow-up reply. Points only promote to Confirmed when backed by a verbatim
              quote.
            </p>
            <form onSubmit={handleReplySubmit} className="space-y-3">
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder='e.g. "Launch date is 15 May and budget is $3,000 fixed."'
                className="br-input w-full resize-y p-3 text-[13px] placeholder:text-[#98a2b3]"
              />
              {replyError && (
                <p className="text-[12px] text-[#b44c62]">{replyError}</p>
              )}
              {replyNotice && (
                <p className="text-[12px] text-[#398466]">{replyNotice}</p>
              )}
              <button
                type="submit"
                disabled={replyLoading || !replyText.trim()}
                className="w-full py-2.5 rounded-xl bg-[#172344] hover:bg-[#22315d] text-white text-[13px] font-medium disabled:opacity-45 flex items-center justify-center gap-2 cursor-pointer"
              >
                {replyLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Checking reply…</span>
                  </>
                ) : (
                  <span>Check reply &amp; update brief</span>
                )}
              </button>
            </form>
          </section>

          {/* Approved Changes Log */}
          {approvalLog.length > 0 && (
            <section className="br-card p-4">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[#5269e8] font-semibold mb-2.5">
                Approved changes
              </p>
              <ul className="space-y-2 text-[12.5px]">
                {approvalLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 text-[#172344]"
                  >
                    <span className="truncate flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#398466] shrink-0" />
                      <span className="truncate">{entry.text}</span>
                    </span>
                    <span className="tabular text-[11px] text-[#98a2b3] shrink-0">
                      {entry.time}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
