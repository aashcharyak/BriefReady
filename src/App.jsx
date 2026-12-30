import React, { useState, useEffect, useCallback } from 'react';
import { FilePlus2 } from 'lucide-react';
import { supabase } from './lib/supabase';
import {
  requestBackendAnalysis,
  requestReplyTracking,
  saveBriefToSupabase,
  getSavedBriefs,
  deleteSavedBrief,
} from './lib/api';
import { analyzeClientRequest } from './utils/analyzer';
import Navbar from './components/Navbar';
import PasteView from './components/PasteView';
import ReviewView from './components/ReviewView';
import HistoryView from './components/HistoryView';
import AuthModal from './components/AuthModal';
import Toast from './components/Toast';

export default function App() {
  // Navigation: 'paste' | 'review' | 'history'
  const [activeTab, setActiveTab] = useState('paste');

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
  const [approvalLog, setApprovalLog] = useState([]);

  const canViewHistory = Boolean(user && !user.isGuest && user.id);
  const confirmedCount = analysis?.items.filter((i) => i.status === 'Confirmed').length || 0;
  const readinessPct = analysis?.items.length
    ? Math.round((confirmedCount / analysis.items.length) * 100)
    : 0;

  // Verify live Supabase user on mount (clears stale localStorage if account was deleted)
  useEffect(() => {
    if (!supabase) return undefined;

    let cancelled = false;

    const clearStaleSession = async () => {
      await supabase.auth.signOut().catch(() => {});
      if (cancelled) return;
      setUser(null);
      setSavedBriefs([]);
      try {
        localStorage.removeItem('briefready_user');
      } catch {
        // ignore
      }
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
      if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
        clearStaleSession();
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

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSavedBriefs([]);
    setHistoryLoading(false);
    setHistoryError('');
    setHistoryActionError('');
    setDeletingBriefId(null);
    showToast('Signed out.');
    try {
      localStorage.removeItem('briefready_user');
    } catch {
      // ignore
    }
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

  const handleOpenSavedBrief = (brief) => {
    const savedAnalysis = brief.analysis_json;
    const items = savedAnalysis?.items || savedAnalysis?.points;

    if (!savedAnalysis || typeof savedAnalysis !== 'object' || !Array.isArray(items)) {
      setHistoryActionError('This saved brief does not contain valid analysis data.');
      return;
    }

    setHistoryActionError('');
    setAnalysis({
      ...savedAnalysis,
      originalText: savedAnalysis.originalText || brief.raw_request || '',
      vagueMatches: Array.isArray(savedAnalysis.vagueMatches) ? savedAnalysis.vagueMatches : [],
      items,
      contradictions: Array.isArray(savedAnalysis.contradictions) ? savedAnalysis.contradictions : [],
      questions: Array.isArray(savedAnalysis.questions) ? savedAnalysis.questions : [],
      checklist: Array.isArray(savedAnalysis.checklist) ? savedAnalysis.checklist : [],
      analyzedAt: savedAnalysis.analyzedAt || 'Previously saved',
    });
    setSavedBriefId(brief.id);
    setPendingChange(null);
    setApprovalLog([]);
    setActiveTab('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

    setIsAnalyzing(true);

    try {
      let result;
      try {
        result = await requestBackendAnalysis(trimmed);
      } catch {
        result = analyzeClientRequest(trimmed);
      }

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

      setSavedBriefId(newBriefId);
      setAnalysis(result);
      setPendingChange(null);
      setApprovalLog([]);
      setIsAnalyzing(false);
      setActiveTab('review');
      showToast(
        result.mode === 'gemini' ? 'Brief analysed with Gemini AI.' : 'Brief analysed.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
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
              summary: 'Confirmed and approved by user.',
            }
          : item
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

  const handleToggleChecklistItem = (id) => {
    setAnalysis((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
    }));
  };

  const handleTrackReply = async (replyText) => {
    const tracked = await requestReplyTracking(analysis.items, replyText);
    const updatedItems = tracked.items || analysis.items;
    const promotedCount = Array.isArray(tracked.promotedIds)
      ? tracked.promotedIds.length
      : updatedItems.filter(
          (item, idx) =>
            item.status === 'Confirmed' && analysis.items[idx]?.status !== 'Confirmed'
        ).length;

    const updatedAnalysis = {
      ...analysis,
      items: updatedItems,
    };
    setAnalysis(updatedAnalysis);

    if (promotedCount > 0 && user && !user.isGuest && savedBriefId) {
      try {
        await saveBriefToSupabase({
          briefId: savedBriefId,
          userId: user.id,
          rawRequest: updatedAnalysis.originalText,
          analysisJson: updatedAnalysis,
        });
      } catch (dbErr) {
        console.warn('Supabase reply sync skipped:', dbErr.message);
      }
    }

    return promotedCount;
  };

  return (
    <div className="ambient-canvas grain-overlay flex flex-col text-[#172344] selection:bg-[#eef0ff] selection:text-[#172344]">
      {/* Subtle drifting ambient glows */}
      <div aria-hidden="true" className="ambient-orb ambient-orb-1" />
      <div aria-hidden="true" className="ambient-orb ambient-orb-2" />

      <Navbar
        activeTab={activeTab}
        onNavigate={navigateToTab}
        readinessPct={analysis ? readinessPct : null}
        hasAnalysis={Boolean(analysis)}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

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
          <main className="max-w-lg mx-auto px-4 py-20 animate-fadeIn">
            <div className="br-card p-10 text-center">
              <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-[#eef0ff] border border-[#dce1fb] text-[#5269e8] flex items-center justify-center">
                <FilePlus2 className="w-5 h-5" />
              </div>
              <h1 className="font-display text-[22px] font-semibold text-[#172344]">
                No brief to review yet
              </h1>
              <p className="mt-2 mb-6 text-[14px] text-[#667085] leading-relaxed">
                Paste a client&rsquo;s email, chat thread, or call notes and your structured brief
                will appear here.
              </p>
              <button
                type="button"
                onClick={() => navigateToTab('paste')}
                className="br-btn-primary px-5 py-2.5 text-[13.5px] font-semibold cursor-pointer"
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
            approvalLog={approvalLog}
            onSelectQuickAnswer={handleSelectQuickAnswer}
            onStageInlineEdit={handleStageInlineEdit}
            onToggleChecklistItem={handleToggleChecklistItem}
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

      <footer className="relative z-10 border-t border-[#e5e7ef]/80 bg-[#f8f7f4]/60 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#98a2b3]">
          <p>
            <strong className="font-medium text-[#667085]">BriefReady</strong> &mdash; No proof,
            no confirmed.
          </p>
          <p>Built by Team COMMIT &amp; CHILL</p>
        </div>
      </footer>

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
