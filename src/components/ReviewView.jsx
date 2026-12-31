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
  Trash2,
} from 'lucide-react';

export default function ReviewView({
  analysis,
  pendingChange,
  onClearPendingChange,
  onApproveChange,
  pendingReplyProposal,
  onApproveReplyProposal,
  onDismissReplyProposal,
  onResolveContradiction,
  approvalLog,
  onSelectQuickAnswer,
  onStageInlineEdit,
  onToggleChecklistItem,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onTrackReply,
  onNewRequest,
  signature,
  onNotify,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [highlightedTerm, setHighlightedTerm] = useState(null);
  const [activeOutputTab, setActiveOutputTab] = useState('brief');
  const [editingItemId, setEditingItemId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const [newChecklistLabel, setNewChecklistLabel] = useState('');

  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyNotice, setReplyNotice] = useState('');
  const [replyError, setReplyError] = useState('');

  const handleCopyChecklist = () => {
    const list = analysis.checklist || [];
    if (!list.length) {
      onNotify?.('No checklist items to copy.', 'error');
      return;
    }
    const lines = [
      'DELIVERABLES CHECKLIST',
      '======================',
      ...list.map((c) => `[${c.done ? 'x' : ' '}] ${c.label}`),
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedChecklist(true);
    onNotify?.('Checklist copied to clipboard.');
    setTimeout(() => setCopiedChecklist(false), 2000);
  };

  const handleChecklistSubmit = (e) => {
    e.preventDefault();
    const trimmed = newChecklistLabel.trim();
    if (!trimmed) return;
    onAddChecklistItem?.(trimmed);
    setNewChecklistLabel('');
  };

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
    if (replyLoading || !replyText.trim()) return;
    setReplyError('');
    setReplyNotice('');
    setReplyLoading(true);
    try {
      const outcome = await onTrackReply(replyText.trim());
      if (outcome?.ignored) return;
      if (outcome?.hasChanges) {
        setReplyNotice('Changes ready below — review and approve to update your brief.');
        setReplyText('');
      } else {
        setReplyNotice('Reply checked — no new quote-verified changes or conflicts found.');
      }
    } catch (err) {
      setReplyError(err?.message || 'Could not process client reply. Your brief was not changed.');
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
    <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 animate-stagger-1">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <h1 className="type-display text-[#11182c]">
              Review &amp; clarify brief
            </h1>
            {analysis.mode && (
              <span
                className={`inline-flex items-center gap-2 px-4 py-1 rounded-full border type-meta font-semibold ${
                  analysis.mode === 'gemini'
                    ? 'bg-[#eef0ff] text-[#3f55d1] border-[#d3daf9]'
                    : 'glass-pill text-[#5a6478]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                {analysis.mode === 'gemini' ? 'Gemini Flash' : 'Fallback mode'}
              </span>
            )}
          </div>
          <p className="flex items-center gap-2 type-meta text-[#5a6478]">
            <Clock className="w-4 h-4 text-[#8490a6]" />
            <span>Analysed at {analysis.analyzedAt}</span>
            <span>&middot;</span>
            <span>No proof, no confirmed.</span>
          </p>
        </div>

        {/* Streamlined Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyQuestions}
            className="br-btn-secondary h-10 px-4 type-meta font-semibold flex items-center gap-2 cursor-pointer"
          >
            {copiedQuestions ? (
              <Check className="w-4 h-4 text-[#1f7a57]" />
            ) : (
              <Copy className="w-4 h-4 text-[#5269e8]" />
            )}
            <span>{copiedQuestions ? 'Copied questions' : 'Copy questions'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="br-btn-secondary h-10 px-4 type-meta font-semibold flex items-center gap-2 cursor-pointer"
          >
            {copiedBrief ? (
              <Check className="w-4 h-4 text-[#1f7a57]" />
            ) : (
              <Copy className="w-4 h-4 text-[#5269e8]" />
            )}
            <span>{copiedBrief ? 'Copied brief' : 'Copy brief'}</span>
          </button>

          <button
            type="button"
            onClick={onNewRequest}
            className="br-btn-primary h-10 px-4 type-meta font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New request</span>
          </button>
        </div>
      </div>

      {/* Obsidian Dark Glass Readiness Hero Card */}
      <section className="glass-dark p-6 sm:p-8 mb-6 animate-stagger-2">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="type-display text-white tabular">
              {readinessPct}%
            </span>
            <div>
              <p className="type-body font-semibold text-white">Brief readiness</p>
              <p className="type-meta text-white/70 tabular">
                {statusCounts.Confirmed} of {statusCounts.All} points confirmed with evidence
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 type-meta font-semibold">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-400/15 border border-emerald-300/25 text-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              <span className="tabular">{statusCounts.Confirmed} Confirmed</span>
            </span>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-400/15 border border-violet-300/25 text-violet-200">
              <HelpCircle className="w-4 h-4" />
              <span className="tabular">{statusCounts.Unclear} Unclear</span>
            </span>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-400/15 border border-amber-300/25 text-amber-200">
              <AlertCircle className="w-4 h-4" />
              <span className="tabular">{statusCounts.Missing} Missing</span>
            </span>
          </div>
        </div>

        {/* Segmented semantic progress strip */}
        <div className="relative z-10 mt-6 flex gap-2">
          {analysis.items.map((item) => {
            const barClass =
              item.status === 'Confirmed'
                ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                : item.status === 'Unclear'
                ? 'bg-violet-400/80'
                : 'bg-amber-300/65';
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
        <div className="mb-6 p-6 glass-dark flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-modalIn">
          <div className="relative z-10 type-body space-y-1">
            <p className="text-[#a8b7fa] type-meta uppercase tracking-wider font-semibold">
              Approval required &middot; {pendingChange.source}
            </p>
            <p className="text-white/90">
              Update <strong className="text-white">{pendingChange.category}</strong> to{' '}
              <span className="px-2 rounded-md bg-white/15 font-medium text-white">
                &ldquo;{pendingChange.newValue}&rdquo;
              </span>{' '}
              and mark as <strong className="text-emerald-300">Confirmed</strong>?
            </p>
          </div>
          <div className="relative z-10 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearPendingChange}
              className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 type-meta font-semibold text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onApproveChange}
              className="br-btn-primary h-10 px-4 type-meta font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Approve change</span>
            </button>
          </div>
        </div>
      )}

      {/* Contradiction Alerts */}
      {analysis.contradictions.filter((c) => !c.resolved).length > 0 && (
        <div className="mb-6 space-y-4 animate-fadeIn">
          {analysis.contradictions
            .filter((c) => !c.resolved)
            .map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-[#fdf2f4]/88 backdrop-blur-md border border-[#f0cdd5] text-[#11182c] flex flex-col gap-3"
              >
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-xl bg-white border border-[#f0cdd5] flex items-center justify-center shrink-0 text-[#b44c62]">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="type-meta flex-1">
                    <p className="font-semibold text-[#8c3448]">Conflict detected: {c.title}</p>
                    <p className="text-[#5a6478] mt-1">{c.detail}</p>
                    {(c.existingQuote || c.newQuote) && (
                      <div className="mt-2 grid sm:grid-cols-2 gap-2">
                        {c.existingQuote && (
                          <span className="p-2 rounded-lg bg-white/80 border border-[#f0cdd5] italic">
                            Earlier: &ldquo;{c.existingQuote}&rdquo;
                          </span>
                        )}
                        {c.newQuote && (
                          <span className="p-2 rounded-lg bg-white/80 border border-[#f0cdd5] italic">
                            New: &ldquo;{c.newQuote}&rdquo;
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {c.itemId && c.newValue && (
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onResolveContradiction?.(c, 'keep_existing')}
                      className="br-btn-secondary h-8 px-4 type-meta font-semibold cursor-pointer"
                    >
                      Keep earlier
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveContradiction?.(c, 'use_new')}
                      className="br-btn-primary h-8 px-4 type-meta font-semibold cursor-pointer"
                    >
                      Use new value
                    </button>
                  </div>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Prominent Output Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Brief outputs"
        className="mb-6 p-2 rounded-2xl glass-pill flex flex-wrap gap-2 animate-stagger-2"
      >
        {[
          { id: 'brief', label: 'Draft brief', Icon: FileText },
          { id: 'points', label: `Scope points (${statusCounts.All})`, Icon: CheckCircle2 },
          {
            id: 'questions',
            label: `Questions (${analysis.questions?.filter((q) => q.status !== 'resolved').length || 0} open)`,
            Icon: MessageSquare,
          },
          {
            id: 'checklist',
            label: `Checklist (${checklistDoneCount}/${analysis.checklist.length})`,
            Icon: CheckSquare,
          },
        ].map(({ id, label, Icon }) => {
          const active = activeOutputTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveOutputTab(id)}
              className={`flex-1 min-w-[136px] h-10 px-4 rounded-xl type-meta font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all tabular ${
                active
                  ? 'bg-[#11182c] text-white shadow-[0_8px_20px_-8px_rgba(17,24,44,0.45)]'
                  : 'text-[#5a6478] hover:text-[#11182c] hover:bg-white/70'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#a8b7fa]' : 'text-[#8490a6]'}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN — Active Output View */}
        <div className="lg:col-span-7 space-y-6 animate-stagger-3">
          {/* TAB 1: DRAFT BRIEF (Standout Ready-to-Share Output) */}
          {activeOutputTab === 'brief' && (
            <section className="br-card p-6 sm:p-8 space-y-6 animate-fadeIn">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="type-meta font-semibold uppercase tracking-[0.12em] text-[#5269e8] mb-1">
                    Ready-to-share summary
                  </p>
                  <h2 className="type-title text-[#11182c]">
                    {readinessPct === 100
                      ? 'Your project brief is ready'
                      : 'Draft project brief'}
                  </h2>
                  <p className="type-meta text-[#5a6478] mt-1">
                    Confirmed points are backed by client quotes. Everything else reads{' '}
                    <strong className="text-[#11182c]">To be confirmed</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="br-btn-primary h-10 px-4 type-meta font-semibold flex items-center gap-2 cursor-pointer shrink-0"
                >
                  {copiedBrief ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedBrief ? 'Copied brief' : 'Copy brief'}</span>
                </button>
              </div>

              {/* Confirmed Scope Section */}
              <div>
                <p className="type-meta font-semibold uppercase tracking-[0.08em] text-[#1f7a57] mb-2 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirmed ({statusCounts.Confirmed})</span>
                </p>
                {statusCounts.Confirmed > 0 ? (
                  <div className="divide-y divide-[#11182c]/8 rounded-2xl glass-inset overflow-hidden">
                    {analysis.items
                      .filter((i) => i.status === 'Confirmed')
                      .map((item) => (
                        <div key={`brief-c-${item.id}`} className="p-4 flex flex-col gap-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="type-meta font-semibold text-[#5a6478]">
                              {item.category}
                            </span>
                            {item.sourceMessageId && (
                              <span className="type-meta font-semibold text-[#5269e8]">
                                {item.sourceMessageId}
                              </span>
                            )}
                          </div>
                          <p className="type-body font-semibold text-[#11182c]">{item.value}</p>
                          {item.quote && (
                            <p className="type-meta text-[#5a6478] italic">
                              &ldquo;{item.quote}&rdquo;
                            </p>
                          )}
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="p-4 rounded-2xl glass-inset type-meta text-[#5a6478]">
                    No confirmed points yet — review the open questions or paste a client reply.
                  </p>
                )}
              </div>

              {/* To Be Confirmed Section */}
              {statusCounts.Unclear + statusCounts.Missing > 0 && (
                <div>
                  <p className="type-meta font-semibold uppercase tracking-[0.08em] text-[#a66a22] mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>
                      To be confirmed ({statusCounts.Unclear + statusCounts.Missing})
                    </span>
                  </p>
                  <div className="divide-y divide-[#11182c]/8 rounded-2xl glass-inset overflow-hidden">
                    {analysis.items
                      .filter((i) => i.status !== 'Confirmed')
                      .map((item) => (
                        <div
                          key={`brief-tbc-${item.id}`}
                          className="p-4 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <span className="type-meta font-semibold text-[#5a6478] block">
                              {item.category}
                            </span>
                            <span className="type-body text-[#11182c] italic">
                              {item.value === 'To be confirmed'
                                ? 'To be confirmed'
                                : `${item.value} (To be confirmed)`}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-full type-meta font-semibold ${
                              item.status === 'Unclear'
                                ? 'bg-[#f0e9fc] text-[#6b4db3]'
                                : 'bg-[#fff0df] text-[#a66a22]'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Quick Jump Footer */}
              <div className="pt-4 border-t border-[#11182c]/8 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('points')}
                  className="br-btn-secondary h-8 px-4 type-meta font-semibold cursor-pointer"
                >
                  Edit scope points
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('questions')}
                  className="br-btn-secondary h-8 px-4 type-meta font-semibold cursor-pointer"
                >
                  Answer questions ({analysis.questions?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('checklist')}
                  className="br-btn-secondary h-8 px-4 type-meta font-semibold cursor-pointer"
                >
                  Open checklist ({checklistDoneCount}/{analysis.checklist.length})
                </button>
              </div>
            </section>
          )}

          {/* TAB 4: DELIVERABLES CHECKLIST — Editable & Copyable */}
          {activeOutputTab === 'checklist' && (
            <section className="br-card p-6 animate-fadeIn">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="type-title text-[#11182c]">
                    Deliverables checklist
                  </h2>
                  <p className="type-meta text-[#5a6478] mt-1">
                    Check off, add, remove, or copy your project deliverables.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyChecklist}
                  className="br-btn-primary h-8 px-4 type-meta font-semibold flex items-center gap-2 cursor-pointer"
                >
                  {copiedChecklist ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedChecklist ? 'Copied' : 'Copy checklist'}</span>
                </button>
              </div>
              <div className="space-y-2">
                {analysis.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="p-2 pl-4 rounded-xl glass-inset hover:bg-[#eef0ff]/70 flex items-center justify-between gap-2 type-body"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleChecklistItem(item.id)}
                      className="flex-1 text-left flex items-center gap-4 py-2 cursor-pointer"
                    >
                      {item.done ? (
                        <CheckSquare className="w-4 h-4 text-[#1f7a57] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#8490a6] shrink-0" />
                      )}
                      <span className={item.done ? 'line-through text-[#8490a6]' : 'text-[#11182c]'}>
                        {item.label}
                      </span>
                    </button>
                    {onDeleteChecklistItem && (
                      <button
                        type="button"
                        onClick={() => onDeleteChecklistItem(item.id)}
                        aria-label={`Remove ${item.label}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8490a6] hover:text-[#b44c62] hover:bg-[#fdf2f4] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {onAddChecklistItem && (
                <form onSubmit={handleChecklistSubmit} className="mt-4 flex gap-2">
                  <input
                    type="text"
                    value={newChecklistLabel}
                    onChange={(e) => setNewChecklistLabel(e.target.value)}
                    placeholder="Add a deliverable item…"
                    className="br-input flex-1 h-10 px-4 placeholder:text-[#8490a6]"
                  />
                  <button
                    type="submit"
                    disabled={!newChecklistLabel.trim()}
                    className="br-btn-primary h-10 px-4 type-meta font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </form>
              )}
            </section>
          )}

          {/* TAB 2: SCOPE POINTS (Filterable & Inline Editable) */}
          {activeOutputTab === 'points' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2">
                {['All', 'Confirmed', 'Unclear', 'Missing'].map((tab) => {
                  const active = statusFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`h-8 px-4 rounded-full type-meta font-semibold border cursor-pointer tabular ${
                        active
                          ? 'bg-[#11182c] text-white border-[#11182c] shadow-[0_6px_16px_-6px_rgba(17,24,44,0.4)]'
                          : 'glass-pill text-[#5a6478] hover:text-[#11182c]'
                      }`}
                    >
                      {tab} ({statusCounts[tab]})
                    </button>
                  );
                })}
              </div>

              {/* Requirement Cards */}
              <div className="space-y-4">
            {filteredItems.length === 0 && (
              <div className="br-card p-6 text-center animate-fadeIn">
                <p className="type-body text-[#5a6478]">
                  No <strong className="text-[#11182c]">{statusFilter}</strong> items in this brief.
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter('All')}
                  className="mt-4 br-btn-secondary h-8 px-4 type-meta font-semibold cursor-pointer"
                >
                  Show all ({statusCounts.All})
                </button>
              </div>
            )}
            {filteredItems.map((item) => {
              const isHighlighted =
                highlightedTerm && item.linkedTerms?.some((t) => t.toLowerCase() === highlightedTerm);

              const badgeStyle =
                item.status === 'Confirmed'
                  ? 'bg-[#e3f5ec] text-[#1f7a57] border-[#cfe7dc]'
                  : item.status === 'Unclear'
                  ? 'bg-[#f0e9fc] text-[#6b4db3] border-[#e0d4f7]'
                  : 'bg-[#fff0df] text-[#a66a22] border-[#f5dfc1]';

              const accentBorder =
                item.status === 'Confirmed'
                  ? 'border-l-[#1f7a57]'
                  : item.status === 'Unclear'
                  ? 'border-l-[#6b4db3]'
                  : 'border-l-[#a66a22]';

              const StatusIcon =
                item.status === 'Confirmed'
                  ? CheckCircle2
                  : item.status === 'Unclear'
                  ? HelpCircle
                  : AlertCircle;

              return (
                <article
                  key={item.id}
                  className={`br-card p-6 border-l-4 ${accentBorder} ${
                    isHighlighted
                      ? 'ring-2 ring-[#5269e8]/30 border-[#a8b7fa]'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="flex-1 min-w-0">
                      <span className="type-meta font-semibold uppercase tracking-[0.08em] text-[#8490a6]">
                        {item.category}
                      </span>
                      {editingItemId === item.id ? (
                        <div className="mt-2 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            className="br-input flex-1 px-4 py-2"
                            autoFocus
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (!editDraft.trim()) return;
                                onStageInlineEdit(item, editDraft.trim());
                                setEditingItemId(null);
                              }}
                              className="br-btn-primary h-10 px-4 type-meta font-semibold cursor-pointer"
                            >
                              Stage edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingItemId(null)}
                              className="br-btn-secondary h-10 px-4 type-meta font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <h3 className="type-title text-[#11182c] mt-1">
                          {item.value}
                        </h3>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-2 px-4 py-1 rounded-full border type-meta font-semibold ${badgeStyle}`}
                      >
                        <StatusIcon className="w-4 h-4" />
                        {item.status}
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit ${item.category}`}
                        onClick={() => {
                          setEditingItemId(item.id);
                          setEditDraft(item.value === 'To be confirmed' ? '' : item.value);
                        }}
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-[#8490a6] hover:text-[#5269e8] hover:bg-[#eef0ff] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="type-body text-[#5a6478] mb-4">
                    {item.summary}
                  </p>

                  {item.quote ? (
                    <blockquote className="px-4 py-2 rounded-xl glass-inset border-l-2 border-l-[#5269e8] type-meta text-[#11182c]/85 italic flex flex-col gap-1">
                      <span>&ldquo;{item.quote}&rdquo;</span>
                      {item.sourceMessageId && (
                        <span className="not-italic font-semibold text-[#5269e8]">
                          Source: {item.sourceMessageId}
                          {item.manualEdit ? ' (manual edit)' : ''}
                        </span>
                      )}
                    </blockquote>
                  ) : (
                    <div className="px-4 py-2 rounded-xl glass-inset border-dashed type-meta text-[#5a6478]">
                      No verbatim quote found &mdash; stays{' '}
                      <strong className="font-semibold text-[#11182c]">To be confirmed</strong>.
                    </div>
                  )}
                </article>
              );
            })}
              </div>
            </div>
          )}

          {/* TAB 3: PRIORITIZED CLIENT QUESTIONS */}
          {activeOutputTab === 'questions' && analysis.questions.length > 0 && (
            <section
              id="client-questions"
              className="br-card p-6 scroll-mt-24 animate-fadeIn"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="type-title text-[#11182c] flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#5269e8]" />
                    <span>Prioritized client questions</span>
                  </h2>
                  <p className="type-meta text-[#5a6478] mt-1">
                    Pick a quick answer to stage a requirement update &mdash; nothing changes without your approval.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={copyQuestions}
                  className="br-btn-secondary self-start sm:self-center h-8 px-4 type-meta font-semibold flex items-center gap-2 cursor-pointer shrink-0"
                >
                  {copiedQuestions ? (
                    <Check className="w-4 h-4 text-[#1f7a57]" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#5269e8]" />
                  )}
                  <span>{copiedQuestions ? 'Copied' : 'Copy all'}</span>
                </button>
              </div>

              <div className="space-y-4">
                {analysis.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className={`p-4 rounded-2xl glass-inset ${
                      q.status === 'resolved' ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="tabular type-meta font-semibold px-2 rounded bg-[#eef0ff] text-[#3f55d1]">
                          Q{idx + 1}
                        </span>
                        <span className="type-meta font-semibold uppercase tracking-[0.06em] text-[#8490a6]">
                          {q.category}
                        </span>
                        {q.isNew && q.status !== 'resolved' && (
                          <span className="px-2 rounded-full bg-[#5269e8] text-white type-meta font-semibold">
                            New
                          </span>
                        )}
                      </div>
                      {q.status === 'resolved' && (
                        <span className="inline-flex items-center gap-1 px-2 rounded-full bg-[#e3f5ec] text-[#1f7a57] type-meta font-semibold">
                          <CheckCircle2 className="w-4 h-4" />
                          Resolved
                        </span>
                      )}
                    </div>
                    <p className="type-body font-semibold text-[#11182c] mb-4">{q.question}</p>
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
                            className={`h-8 px-4 rounded-xl type-meta font-medium border cursor-pointer ${
                              isStaged
                                ? 'bg-[#5269e8] text-white border-[#5269e8]'
                                : 'bg-white/80 hover:bg-[#eef0ff] text-[#11182c] border-[#11182c]/10 hover:border-[#5269e8]/30'
                            }`}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>

                    {/* Inline Approve / Cancel bar right inside the active question card */}
                    {pendingChange && pendingChange.targetItemId === q.targetItemId && (
                      <div className="mt-4 pt-4 border-t border-[#11182c]/10 flex flex-wrap items-center justify-between gap-2 animate-fadeIn">
                        <span className="type-meta text-[#5a6478]">
                          Selected:{' '}
                          <strong className="text-[#11182c]">
                            &ldquo;{pendingChange.newValue}&rdquo;
                          </strong>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={onClearPendingChange}
                            className="br-btn-secondary h-8 px-4 type-meta font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={onApproveChange}
                            className="br-btn-primary h-8 px-4 type-meta font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>Confirm &amp; update</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
          {activeOutputTab === 'questions' && analysis.questions.length === 0 && (
            <section className="br-card p-6 text-center animate-fadeIn">
              <p className="type-body text-[#5a6478]">
                No open questions — every point is clear.
              </p>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN — Contextual message, reply tracker & audit log */}
        <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24 animate-stagger-3">
          {/* Original Client Message */}
          <section className="br-card p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 type-body font-semibold text-[#11182c]">
                <FileText className="w-4 h-4 text-[#5269e8]" />
                <span>Original message</span>
              </div>
              <span className="tabular type-meta font-semibold px-2 py-1 rounded-full bg-[#f0e9fc] text-[#6b4db3] border border-[#e0d4f7]">
                {analysis.vagueMatches.length} vague phrase
                {analysis.vagueMatches.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="p-4 rounded-xl glass-inset type-body text-[#11182c]">
              {renderedOriginalMessage}
            </div>

            <p className="mt-4 type-meta text-[#8490a6]">
              Hover or tap any highlighted lavender phrase to focus its linked requirement.
            </p>
          </section>

          {/* Track Client Reply */}
          <section className="br-card p-6">
            <div className="flex items-center gap-2 type-body font-semibold text-[#11182c] mb-2">
              <Send className="w-4 h-4 text-[#5269e8]" />
              <span>Track client reply</span>
            </div>
            <p className="type-meta text-[#5a6478] mb-4">
              Paste a follow-up reply. Points only promote to Confirmed when backed by a verbatim quote.
            </p>
            <form onSubmit={handleReplySubmit} className="space-y-4">
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder='e.g. "Launch date is 15 May and budget is $3,000 fixed."'
                className="br-input w-full resize-y p-4 placeholder:text-[#8490a6]"
              />
              {replyError && (
                <p className="type-meta text-[#b44c62]">{replyError}</p>
              )}
              {replyNotice && (
                <p className="type-meta text-[#1f7a57]">{replyNotice}</p>
              )}
              <button
                type="submit"
                disabled={replyLoading || !replyText.trim()}
                className="w-full h-10 rounded-xl bg-[#11182c] hover:bg-[#1b2542] text-white type-body font-medium disabled:opacity-45 flex items-center justify-center gap-2 cursor-pointer"
              >
                {replyLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Checking reply…</span>
                  </>
                ) : (
                  <span>Check reply &amp; preview changes</span>
                )}
              </button>
            </form>

            {/* Proposed Reply Changes Diff — user must approve before applying */}
            {pendingReplyProposal?.diff?.hasChanges && (
              <div className="mt-4 p-4 rounded-2xl glass-dark space-y-3 animate-fadeIn">
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <p className="type-meta font-semibold uppercase tracking-wider text-[#a8b7fa]">
                    Proposed changes &middot; {pendingReplyProposal.newMessage.id}
                  </p>
                </div>

                {pendingReplyProposal.diff.itemChanges.length > 0 && (
                  <ul className="relative z-10 space-y-2 type-meta text-white/90">
                    {pendingReplyProposal.diff.itemChanges.map((chg) => (
                      <li key={chg.itemId} className="p-2 rounded-xl bg-white/10">
                        <p className="font-semibold text-white">
                          {chg.category}:{' '}
                          <span className="text-white/65">{chg.previousStatus || 'New'}</span> →{' '}
                          <span className="text-emerald-300">{chg.newStatus}</span>
                        </p>
                        <p className="text-white/80 mt-1">{chg.newValue}</p>
                        {chg.quote && (
                          <p className="text-white/60 italic mt-1">
                            &ldquo;{chg.quote}&rdquo; ({chg.sourceMessageId})
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {pendingReplyProposal.diff.questionChanges.length > 0 && (
                  <ul className="relative z-10 space-y-1 type-meta text-white/80">
                    {pendingReplyProposal.diff.questionChanges.map((qc) => (
                      <li key={`${qc.questionId}-${qc.action}`} className="flex items-start gap-2">
                        <span
                          className={`px-2 rounded-full font-semibold uppercase shrink-0 ${
                            qc.action === 'new'
                              ? 'bg-[#5269e8] text-white'
                              : qc.action === 'resolved'
                              ? 'bg-emerald-500/25 text-emerald-200'
                              : 'bg-white/15 text-[#a8b7fa]'
                          }`}
                        >
                          {qc.action === 'new' ? 'New' : qc.action}
                        </span>
                        <span>{qc.question}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {pendingReplyProposal.diff.newContradictions.length > 0 && (
                  <div className="relative z-10 p-2 rounded-xl bg-rose-500/20 border border-rose-300/30 type-meta text-rose-100">
                    <strong>{pendingReplyProposal.diff.newContradictions.length} conflict(s)</strong>{' '}
                    flagged — earlier points will not be overwritten silently.
                  </div>
                )}

                <div className="relative z-10 flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onDismissReplyProposal}
                    className="h-8 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white type-meta font-semibold cursor-pointer"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={onApproveReplyProposal}
                    className="br-btn-primary h-8 px-4 type-meta font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve &amp; apply</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Approved Changes Log */}
          {approvalLog.length > 0 && (
            <section className="br-card p-6">
              <p className="type-meta uppercase tracking-[0.08em] text-[#5269e8] font-semibold mb-4">
                Approved changes
              </p>
              <ul className="space-y-2 type-meta">
                {approvalLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 text-[#11182c]"
                  >
                    <span className="truncate flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1f7a57] shrink-0" />
                      <span className="truncate">{entry.text}</span>
                    </span>
                    <span className="tabular text-[#8490a6] shrink-0">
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
