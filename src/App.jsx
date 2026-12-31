import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FilePlus2, PanelLeft, LayoutPanelTop } from 'lucide-react';
import { supabase } from './lib/supabase';
import {
  requestBackendAnalysis,
  requestReplyTracking,
  saveBriefToSupabase,
  saveBriefReplyToSupabase,
  getBriefReplies,
  getSavedBriefs,
  deleteSavedBrief,
} from './lib/api';
import { analyzeClientRequest } from './utils/analyzer';
import Navbar from './components/Navbar';
import DashboardLayout from './components/DashboardLayout';
import PasteView from './components/PasteView';
import ReviewView from './components/ReviewView';
import HistoryView from './components/HistoryView';
import AuthModal from './components/AuthModal';
import Toast from './components/Toast';

export default function App() {
  // Navigation: 'paste' | 'review' | 'history'
  const [activeTab, setActiveTab] = useState('paste');

  // Live frontend layout switcher: 'topbar' | 'sidebar'
  const [layoutMode, setLayoutMode] = useState(() => {
    try {
      return localStorage.getItem('briefready_layout') || 'sidebar';
    } catch {
      return 'sidebar';
    }
  });

  const handleChangeLayout = (mode) => {
    setLayoutMode(mode);
    try {
      localStorage.setItem('briefready_layout', mode);
    } catch {
      // ignore storage errors
    }
  };

  // Auth state (persisted in localStorage)
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('briefready_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Toast notification state
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Paste screen state
  const [requestText, setRequestText] = useState('');
  const [pasteError, setPasteError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Review screen state (empty until a request is analysed)
  const [analysis, setAnalysis] = useState(null);
  const [savedBriefId, setSavedBriefId] = useState(null);

  // History state
  const [savedBriefs, setSavedBriefs] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyActionError, setHistoryActionError] = useState('');
  const [deletingBriefId, setDeletingBriefId] = useState(null);
  const [historyReloadKey, setHistoryReloadKey] = useState(0);

  // Approval workflow state
  const [pendingChange, setPendingChange] = useState(null);
  const [pendingReplyProposal, setPendingReplyProposal] = useState(null);
  const [approvalLog, setApprovalLog] = useState([]);

  // Sequence refs to guard against double-clicks & out-of-order responses
  const analyzeSeqRef = useRef(0);
  const replySeqRef = useRef(0);

  const canViewHistory = Boolean(user && !user.isGuest && user.id);
  const confirmedCount = analysis?.items.filter((i) => i.status === 'Confirmed').length || 0;
  const readinessPct = analysis?.items.length
    ? Math.round((confirmedCount / analysis.items.length) * 100)
    : 0;

  // Verify live Supabase user on mount (clears stale localStorage if account was deleted)
  useEffect(() => {
    if (!supabase) return undefined;

    let cancelled = false;

    const clearLocalUserState = () => {
      setUser(null);
      setSavedBriefs([]);
      setHistoryLoading(false);
      setHistoryError('');
      setHistoryActionError('');
      setDeletingBriefId(null);
      setAuthModalOpen(false);
      try {
        localStorage.removeItem('briefready_user');
      } catch {
        // ignore
      }
    };

    const clearStaleSession = async () => {
      clearLocalUserState();
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    };

    if (user && !user.isGuest) {
      supabase.auth
        .getUser()
        .then(({ data, error }) => {
          if (cancelled) return;
          if (error || !data?.user) {
            clearStaleSession();
          }
        })
        .catch(() => {
          if (!cancelled) clearStaleSession();
        });
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      // NEVER call signOut() inside onAuthStateChange — that causes an infinite loop
      if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
        clearLocalUserState();
      }
    });

    return () => {
      cancelled = true;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // Load real recent briefs when signed in (for both dashboard & history)
  useEffect(() => {
    if (!canViewHistory) return undefined;
    if (activeTab !== 'history' && activeTab !== 'paste') return undefined;

    let cancelled = false;
    if (activeTab === 'history') setHistoryLoading(true);

    getSavedBriefs(user.id)
      .then((briefs) => {
        if (!cancelled) setSavedBriefs(briefs);
      })
      .catch((error) => {
        if (!cancelled && activeTab === 'history') {
          setHistoryError(error?.message || 'Could not load saved briefs. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled && activeTab === 'history') setHistoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, canViewHistory, historyReloadKey, user?.id]);

  const handleAuthSuccess = (authUser) => {
    setUser(authUser);
    if (!authUser.isGuest) {
      setHistoryError('');
      setHistoryActionError('');
      setHistoryReloadKey((key) => key + 1);
    }
    showToast(`Signed in as ${authUser.name}.`);
    try {
      localStorage.setItem('briefready_user', JSON.stringify(authUser));
    } catch {
      // ignore storage errors
    }
  };

  const handleUpdateProfile = (updatedUser) => {
    setUser(updatedUser);
    showToast('Profile updated.');
    try {
      localStorage.setItem('briefready_user', JSON.stringify(updatedUser));
    } catch {
      // ignore storage errors
    }
  };

  const handleSignOut = async (scope = 'local') => {
    setUser(null);
    setSavedBriefs([]);
    setHistoryLoading(false);
    setHistoryError('');
    setHistoryActionError('');
    setDeletingBriefId(null);
    setAuthModalOpen(false);
    try {
      localStorage.removeItem('briefready_user');
    } catch {
      // ignore
    }
    if (supabase) {
      await supabase.auth.signOut({ scope }).catch(() => {});
    }
    showToast('Signed out.');
  };

  const refreshHistory = () => {
    setHistoryLoading(true);
    setHistoryError('');
    setHistoryActionError('');
    setHistoryReloadKey((key) => key + 1);
  };

  const navigateToTab = (tabId) => {
    if (tabId === 'history' && canViewHistory) refreshHistory();
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHistorySignIn = async () => {
    if (user?.isGuest) await handleSignOut();
    setAuthModalOpen(true);
  };

  const handleOpenSavedBrief = async (brief) => {
    const savedAnalysis = brief.analysis_json;
    const items = savedAnalysis?.items || savedAnalysis?.points;

    if (!savedAnalysis || typeof savedAnalysis !== 'object' || !Array.isArray(items)) {
      setHistoryActionError('This saved brief does not contain valid analysis data.');
      return;
    }

    replySeqRef.current += 1;
    setHistoryActionError('');
    setAnalysis({
      ...savedAnalysis,
      originalText: savedAnalysis.originalText || brief.raw_request || '',
      vagueMatches: Array.isArray(savedAnalysis.vagueMatches) ? savedAnalysis.vagueMatches : [],
      items,
      contradictions: Array.isArray(savedAnalysis.contradictions) ? savedAnalysis.contradictions : [],
      questions: Array.isArray(savedAnalysis.questions) ? savedAnalysis.questions : [],
      checklist: Array.isArray(savedAnalysis.checklist) ? savedAnalysis.checklist : [],
      updates: Array.isArray(savedAnalysis.updates) ? savedAnalysis.updates : [],
      analyzedAt: savedAnalysis.analyzedAt || 'Previously saved',
    });
    setSavedBriefId(brief.id);
    setPendingChange(null);
    setPendingReplyProposal(null);
    setApprovalLog([]);
    setActiveTab('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (canViewHistory) {
      try {
        const persistedReplies = await getBriefReplies(brief.id, user.id);
        if (persistedReplies.length > 0) {
          setAnalysis((prev) => {
            if (!prev || prev.updates?.length) return prev;
            return {
              ...prev,
              updates: persistedReplies.map((r, i) => ({
                id: `update-${i + 1}`,
                text: r.reply_text,
                createdAt: r.created_at,
              })),
            };
          });
          setApprovalLog(
            persistedReplies.flatMap((r) =>
              (Array.isArray(r.updates) ? r.updates : []).map((u, idx) => ({
                id: `${r.id}-${idx}`,
                text: u.text || `${u.category || 'Update'} → "${u.newValue || ''}"`,
                time: r.created_at
                  ? new Date(r.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '',
              }))
            )
          );
        }
      } catch (err) {
        console.warn('Could not load saved brief replies:', err?.message);
      }
    }
  };

  const handleDeleteSavedBrief = async (brief) => {
    if (!canViewHistory) return;

    setDeletingBriefId(brief.id);
    setHistoryActionError('');
    try {
      const deleted = await deleteSavedBrief(brief.id, user.id);
      if (!deleted) throw new Error('Could not delete this brief. Please try again.');
      setSavedBriefs((current) => current.filter((savedBrief) => savedBrief.id !== brief.id));
      if (savedBriefId === brief.id) setSavedBriefId(null);
      showToast('Brief deleted.');
    } catch (error) {
      setHistoryActionError(error?.message || 'Could not delete this brief. Please try again.');
    } finally {
      setDeletingBriefId(null);
    }
  };

  const handleAnalyse = async () => {
    if (isAnalyzing) return;
    setPasteError('');
    const trimmed = requestText.trim();

    if (!trimmed) {
      setPasteError('The message box is empty. Paste a client request to get started.');
      return;
    }
    if (trimmed.length < 20) {
      setPasteError(
        'Please paste a slightly longer client message (at least 20 characters) for accurate quote extraction.'
      );
      return;
    }
    if (trimmed.length > 10000) {
      setPasteError(
        'Message is too long (maximum 10,000 characters). Please trim it down and try again.'
      );
      return;
    }

    const seq = ++analyzeSeqRef.current;
    setIsAnalyzing(true);

    try {
      let result;
      try {
        result = await requestBackendAnalysis(trimmed);
      } catch {
        result = analyzeClientRequest(trimmed);
      }

      if (seq !== analyzeSeqRef.current) return;

      let newBriefId = null;
      if (user && !user.isGuest) {
        try {
          const saved = await saveBriefToSupabase({
            briefId: null,
            userId: user.id,
            rawRequest: trimmed,
            analysisJson: result,
          });
          newBriefId = saved?.id || null;
          setHistoryReloadKey((key) => key + 1);
        } catch (dbErr) {
          console.warn('Supabase save skipped:', dbErr.message);
        }
      }

      if (seq !== analyzeSeqRef.current) return;

      setSavedBriefId(newBriefId);
      setAnalysis(result);
      setPendingChange(null);
      setPendingReplyProposal(null);
      setApprovalLog([]);
      setIsAnalyzing(false);
      setActiveTab('review');
      showToast(
        result.mode === 'gemini' ? 'Brief analysed with Gemini AI.' : 'Brief analysed.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (seq !== analyzeSeqRef.current) return;
      setIsAnalyzing(false);
      setPasteError(err.message || 'Analysis failed. Please try again.');
    }
  };

  const handleSelectQuickAnswer = (question, choice) => {
    const targetItem = analysis.items.find((i) => i.id === question.targetItemId);
    setPendingChange({
      targetItemId: question.targetItemId,
      category: question.category,
      previousValue: targetItem ? targetItem.value : 'To be confirmed',
      newValue: choice,
      source: `Quick answer: "${choice}"`,
    });
  };

  const handleStageInlineEdit = (item, newValue) => {
    setPendingChange({
      targetItemId: item.id,
      category: item.category,
      previousValue: item.value,
      newValue,
      source: 'Manual brief edit',
    });
  };

  const handleApproveChange = async () => {
    if (!pendingChange) return;
    const updatedAnalysis = {
      ...analysis,
      items: analysis.items.map((item) =>
        item.id === pendingChange.targetItemId
          ? {
              ...item,
              status: 'Confirmed',
              value: pendingChange.newValue,
              quote: item.quote || `Approved via ${pendingChange.source}`,
              sourceMessageId: 'manual',
              manualEdit: true,
              summary: 'Confirmed and approved manually by user.',
            }
          : item
      ),
      questions: analysis.questions.map((q) =>
        q.targetItemId === pendingChange.targetItemId ? { ...q, status: 'resolved' } : q
      ),
    };

    setAnalysis(updatedAnalysis);
    setApprovalLog((prev) => [
      {
        id: Date.now(),
        text: `${pendingChange.category} → "${pendingChange.newValue}"`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev,
    ]);
    setPendingChange(null);
    showToast('Requirement confirmed and saved.');

    if (user && !user.isGuest && savedBriefId) {
      try {
        await saveBriefToSupabase({
          briefId: savedBriefId,
          userId: user.id,
          rawRequest: updatedAnalysis.originalText,
          analysisJson: updatedAnalysis,
        });
      } catch (dbErr) {
        console.warn('Supabase update skipped:', dbErr.message);
      }
    }
  };

  const handleToggleChecklistItem = async (id) => {
    const updatedAnalysis = {
      ...analysis,
      checklist: analysis.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
    };
    setAnalysis(updatedAnalysis);

    if (user && !user.isGuest && savedBriefId) {
      try {
        await saveBriefToSupabase({
          briefId: savedBriefId,
          userId: user.id,
          rawRequest: updatedAnalysis.originalText,
          analysisJson: updatedAnalysis,
        });
      } catch (dbErr) {
        console.warn('Supabase checklist sync skipped:', dbErr.message);
      }
    }
  };

  const handleAddChecklistItem = async (label) => {
    const updatedAnalysis = {
      ...analysis,
      checklist: [
        ...analysis.checklist,
        { id: `chk-${Date.now()}`, label, done: false },
      ],
    };
    setAnalysis(updatedAnalysis);
    showToast('Checklist item added.');

    if (user && !user.isGuest && savedBriefId) {
      try {
        await saveBriefToSupabase({
          briefId: savedBriefId,
          userId: user.id,
          rawRequest: updatedAnalysis.originalText,
          analysisJson: updatedAnalysis,
        });
      } catch (dbErr) {
        console.warn('Supabase checklist sync skipped:', dbErr.message);
      }
    }
  };

  const handleDeleteChecklistItem = async (id) => {
    const updatedAnalysis = {
      ...analysis,
      checklist: analysis.checklist.filter((c) => c.id !== id),
    };
    setAnalysis(updatedAnalysis);

    if (user && !user.isGuest && savedBriefId) {
      try {
        await saveBriefToSupabase({
          briefId: savedBriefId,
          userId: user.id,
          rawRequest: updatedAnalysis.originalText,
          analysisJson: updatedAnalysis,
        });
      } catch (dbErr) {
        console.warn('Supabase checklist sync skipped:', dbErr.message);
      }
    }
  };

  const handleTrackReply = async (replyText) => {
    const seq = ++replySeqRef.current;
    const proposal = await requestReplyTracking({
      originalText: analysis.originalText,
      previousUpdates: analysis.updates || [],
      items: analysis.items,
      questions: analysis.questions || [],
      contradictions: analysis.contradictions || [],
      replyText,
    });

    // Guard against out-of-order responses
    if (seq !== replySeqRef.current) return { ignored: true };

    if (proposal?.diff?.hasChanges) {
      setPendingReplyProposal(proposal);
      return { hasChanges: true, proposal };
    }

    return { hasChanges: false, proposal };
  };

  const handleApproveReplyProposal = async () => {
    if (!pendingReplyProposal) return;
    const { newMessage, proposedItems, proposedQuestions, proposedContradictions, diff } =
      pendingReplyProposal;

    const updatedAnalysis = {
      ...analysis,
      items: proposedItems,
      questions: proposedQuestions,
      contradictions: proposedContradictions,
      updates: [...(analysis.updates || []), newMessage],
    };

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newLogEntries = (diff.itemChanges || []).map((chg, idx) => ({
      id: `${Date.now()}-${idx}`,
      text: `${chg.category}: ${chg.previousStatus || 'New'} → ${chg.newStatus}`,
      category: chg.category,
      newValue: chg.newValue,
      time: nowTime,
    }));

    setAnalysis(updatedAnalysis);
    setApprovalLog((prev) => [...newLogEntries, ...prev]);
    setPendingReplyProposal(null);
    showToast('Update approved and applied to brief.');

    if (user && !user.isGuest && savedBriefId) {
      try {
        await saveBriefToSupabase({
          briefId: savedBriefId,
          userId: user.id,
          rawRequest: updatedAnalysis.originalText,
          analysisJson: updatedAnalysis,
        });
        await saveBriefReplyToSupabase({
          briefId: savedBriefId,
          userId: user.id,
          replyText: newMessage.text,
          updates: newLogEntries,
        });
      } catch (dbErr) {
        console.warn('Supabase reply sync skipped:', dbErr.message);
      }
    }
  };

  const handleResolveContradiction = async (contradiction, choice) => {
    const updatedItems =
      choice === 'use_new' && contradiction.itemId && contradiction.newValue
        ? analysis.items.map((item) =>
            item.id === contradiction.itemId
              ? {
                  ...item,
                  status: 'Confirmed',
                  value: contradiction.newValue,
                  quote: contradiction.newQuote || item.quote,
                  sourceMessageId: contradiction.newQuote ? 'update' : 'manual',
                  manualEdit: true,
                }
              : item
          )
        : analysis.items;

    const updatedContradictions = analysis.contradictions.map((c) =>
      c.id === contradiction.id ? { ...c, resolved: true } : c
    );

    const updatedAnalysis = {
      ...analysis,
      items: updatedItems,
      contradictions: updatedContradictions,
    };

    setAnalysis(updatedAnalysis);
    showToast(
      choice === 'use_new' ? 'Updated point to the newer statement.' : 'Kept the earlier point.'
    );

    if (user && !user.isGuest && savedBriefId) {
      try {
        await saveBriefToSupabase({
          briefId: savedBriefId,
          userId: user.id,
          rawRequest: updatedAnalysis.originalText,
          analysisJson: updatedAnalysis,
        });
      } catch (dbErr) {
        console.warn('Supabase conflict sync skipped:', dbErr.message);
      }
    }
  };

  const mainContent = (
    <>
      <div className="flex-1 relative z-10">
        {activeTab === 'paste' && (
          <PasteView
            requestText={requestText}
            onChangeText={setRequestText}
            pasteError={pasteError}
            onClearError={() => setPasteError('')}
            isAnalyzing={isAnalyzing}
            onAnalyse={handleAnalyse}
            recentBriefs={savedBriefs}
            canViewHistory={canViewHistory}
            onOpenBrief={handleOpenSavedBrief}
            onNavigateHistory={() => navigateToTab('history')}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {activeTab === 'review' && !analysis && (
          <main className="max-w-lg mx-auto px-4 py-16 animate-fadeIn">
            <div className="br-card p-8 text-center">
              <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-[#eef0ff] border border-[#dce1fb] text-[#5269e8] flex items-center justify-center">
                <FilePlus2 className="w-6 h-6" />
              </div>
              <h1 className="type-title text-[#11182c]">
                No brief to review yet
              </h1>
              <p className="mt-2 mb-6 type-body text-[#5a6478]">
                Paste a client&rsquo;s email, chat thread, or call notes and your structured brief
                will appear here.
              </p>
              <button
                type="button"
                onClick={() => navigateToTab('paste')}
                className="br-btn-primary px-6 py-2 type-body font-semibold cursor-pointer"
              >
                Paste a request
              </button>
            </div>
          </main>
        )}

        {activeTab === 'review' && analysis && (
          <ReviewView
            analysis={analysis}
            signature={user?.signature}
            pendingChange={pendingChange}
            onClearPendingChange={() => setPendingChange(null)}
            onApproveChange={handleApproveChange}
            pendingReplyProposal={pendingReplyProposal}
            onApproveReplyProposal={handleApproveReplyProposal}
            onDismissReplyProposal={() => setPendingReplyProposal(null)}
            onResolveContradiction={handleResolveContradiction}
            approvalLog={approvalLog}
            onSelectQuickAnswer={handleSelectQuickAnswer}
            onStageInlineEdit={handleStageInlineEdit}
            onToggleChecklistItem={handleToggleChecklistItem}
            onAddChecklistItem={handleAddChecklistItem}
            onDeleteChecklistItem={handleDeleteChecklistItem}
            onTrackReply={handleTrackReply}
            onNewRequest={() => navigateToTab('paste')}
            onNotify={showToast}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            canViewHistory={canViewHistory}
            user={user}
            historyLoading={historyLoading}
            historyError={historyError}
            historyActionError={historyActionError}
            savedBriefs={savedBriefs}
            deletingBriefId={deletingBriefId}
            onRefresh={refreshHistory}
            onSignIn={handleHistorySignIn}
            onStartNew={() => navigateToTab('paste')}
            onOpenBrief={handleOpenSavedBrief}
            onDeleteBrief={handleDeleteSavedBrief}
          />
        )}
      </div>

      <footer className="relative z-10 border-t border-white/70 bg-white/40 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 type-meta text-[#8490a6]">
          <p>
            <strong className="font-medium text-[#5a6478]">BriefReady</strong> &mdash; No proof,
            no confirmed.
          </p>

          <div className="flex items-center gap-4">
            {/* Inline Layout Switcher — never overlaps sidebar account or toasts */}
            <div
              role="group"
              aria-label="Switch frontend layout"
              className="flex items-center gap-1 p-1 rounded-full glass-pill"
            >
              <button
                type="button"
                onClick={() => handleChangeLayout('topbar')}
                className={`h-8 px-4 rounded-full type-meta font-semibold flex items-center gap-2 cursor-pointer transition-all ${
                  layoutMode === 'topbar'
                    ? 'bg-[#11182c] text-white'
                    : 'text-[#5a6478] hover:text-[#11182c]'
                }`}
              >
                <LayoutPanelTop className="w-4 h-4" />
                <span>Topbar</span>
              </button>
              <button
                type="button"
                onClick={() => handleChangeLayout('sidebar')}
                className={`h-8 px-4 rounded-full type-meta font-semibold flex items-center gap-2 cursor-pointer transition-all ${
                  layoutMode === 'sidebar'
                    ? 'bg-[#11182c] text-white'
                    : 'text-[#5a6478] hover:text-[#11182c]'
                }`}
              >
                <PanelLeft className="w-4 h-4" />
                <span>Sidebar</span>
              </button>
            </div>

            <p className="hidden md:block">Built by Team COMMIT &amp; CHILL</p>
          </div>
        </div>
      </footer>
    </>
  );

  return (
    <div className="ambient-canvas grain-overlay flex flex-col text-[#11182c] selection:bg-[#eef0ff] selection:text-[#11182c]">
      {/* Directional ambient light orbs refracting behind glass layers */}
      <div aria-hidden="true" className="ambient-orb ambient-orb-1" />
      <div aria-hidden="true" className="ambient-orb ambient-orb-2" />
      <div aria-hidden="true" className="ambient-orb ambient-orb-3" />

      {layoutMode === 'sidebar' ? (
        <DashboardLayout
          activeTab={activeTab}
          onNavigate={navigateToTab}
          readinessPct={analysis ? readinessPct : null}
          hasAnalysis={Boolean(analysis)}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
        >
          {mainContent}
        </DashboardLayout>
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            onNavigate={navigateToTab}
            readinessPct={analysis ? readinessPct : null}
            hasAnalysis={Boolean(analysis)}
            user={user}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
          {mainContent}
        </>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        onAuthSuccess={handleAuthSuccess}
        onUpdateProfile={handleUpdateProfile}
        onSignOut={handleSignOut}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
