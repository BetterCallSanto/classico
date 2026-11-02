import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowLeft, 
  Sparkles, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  MessageSquare, 
  RefreshCw,
  RotateCcw,
  Code,
  Loader2,
  Paperclip,
  ExternalLink,
  X,
  Eye,
  Image as ImageIcon
} from 'lucide-react';
import LTShortNoteItem from './LTShortNoteItem';
import LTCodeSnippet from './LTCodeSnippet';
import LTConfettiShower from './LTConfettiShower';
import LTFloatingPamAvatar from './LTFloatingPamAvatar';
import { getDailyLogs, updateShortNote, resetJourneyRevision, resetDayRevision, updateCodeSnippet } from '../../lib/learntrack';

const isImageAttachment = (att) => {
  if (att.attachment_type === 'IMAGE') return true;
  const url = (att.file_url || att.link_url || '').toLowerCase();
  const name = (att.file_name || '').toLowerCase();
  return (
    name.endsWith('.png') ||
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg') ||
    name.endsWith('.webp') ||
    name.endsWith('.gif') ||
    name.endsWith('.svg') ||
    url.includes('.png') ||
    url.includes('.jpg') ||
    url.includes('.jpeg') ||
    url.includes('.webp') ||
    url.includes('.gif')
  );
};

export default function LTRevisionPage({
  journey,
  onBack,
  onOpenInterview
}) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedDays, setExpandedDays] = useState({});
  const [expandedCodeDays, setExpandedCodeDays] = useState({});
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'pending' | 'revised'
  const [showConfetti, setShowConfetti] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewImage(null);
    };
    if (previewImage) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [previewImage]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const data = await getDailyLogs(journey.id);
      setLogs(data);

      // In revision mode: only Day 1 (or the first incomplete day) is expanded.
      // All other days are shrunk/collapsed in nature.
      const initialExpanded = {};
      if (data && data.length > 0) {
        const firstActiveDay = data.find(l => {
          const notes = l.lt_short_notes || [];
          return notes.length > 0 && notes.some(n => !n.is_revised);
        }) || data[0];

        if (firstActiveDay) {
          initialExpanded[firstActiveDay.id] = true;
        }
      }
      setExpandedDays(initialExpanded);
    } catch (err) {
      console.error('Error fetching logs for revision:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [journey.id]);

  // Compute revision progress stats
  const { totalNotes, revisedNotes, percentage } = useMemo(() => {
    let total = 0;
    let revised = 0;
    for (const l of logs) {
      for (const n of l.lt_short_notes || []) {
        total++;
        if (n.is_revised) revised++;
      }
    }
    const pct = total === 0 ? 0 : Math.round((revised / total) * 100);
    return { totalNotes: total, revisedNotes: revised, percentage: pct };
  }, [logs]);

  // Toggle short note revised state with auto-advance to next day
  const handleToggleRevise = async (noteId, isRevised) => {
    // 1. Calculate synchronous target log and next log using current logs
    let willCompleteDay = false;
    let nextLogIdToOpen = null;

    const currentLogIndex = logs.findIndex(l => 
      (l.lt_short_notes || []).some(n => n.id === noteId)
    );

    if (currentLogIndex !== -1) {
      const currentLog = logs[currentLogIndex];
      const notes = currentLog.lt_short_notes || [];
      // Check if marking this note as revised completes all notes for this day
      const allOthersRevised = notes.filter(n => n.id !== noteId).every(n => n.is_revised);
      if (isRevised && allOthersRevised && notes.length > 0) {
        willCompleteDay = true;
        if (currentLogIndex + 1 < logs.length) {
          nextLogIdToOpen = logs[currentLogIndex + 1].id;
        }
      }
    }

    // 2. Optimistic UI update
    setLogs(prev => prev.map(l => ({
      ...l,
      lt_short_notes: (l.lt_short_notes || []).map(n => 
        n.id === noteId ? { ...n, is_revised: isRevised } : n
      )
    })));

    // 3. Auto-shrink current day and automatically expand the next day (Day 2)!
    if (isRevised && willCompleteDay && nextLogIdToOpen) {
      setTimeout(() => {
        setExpandedDays({
          [nextLogIdToOpen]: true
        });
      }, 350);
    }

    try {
      await updateShortNote(noteId, { is_revised: isRevised });

      // Trigger confetti if hit 100% across whole journey
      if (isRevised && revisedNotes + 1 === totalNotes && totalNotes > 0) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
      }
    } catch (err) {
      console.error('Failed to update note revision state:', err);
    }
  };

  const toggleDayAccordion = (logId) => {
    setExpandedDays(prev => {
      const isCurrentlyOpen = Boolean(prev[logId]);
      if (isCurrentlyOpen) {
        return { ...prev, [logId]: false };
      }
      // Expand only the selected active day, keep all other days shrunk
      return { [logId]: true };
    });
  };

  const toggleAll = (expand) => {
    const updated = {};
    logs.forEach(l => {
      updated[l.id] = expand;
    });
    setExpandedDays(updated);
  };

  const toggleCodeForDay = (logId) => {
    setExpandedCodeDays(prev => ({
      ...prev,
      [logId]: !prev[logId]
    }));
  };

  const handleSnippetUpdate = async (logId, updated) => {
    setLogs(prev => prev.map(l => {
      if (l.id === logId) {
        return {
          ...l,
          lt_code_snippets: (l.lt_code_snippets || []).map(s => s.id === updated.id ? updated : s)
        };
      }
      return l;
    }));

    if (updated.id && !String(updated.id).startsWith('draft-')) {
      try {
        await updateCodeSnippet(updated.id, {
          title: updated.title,
          language: updated.language,
          code: updated.code,
          editor_height: updated.editor_height
        });
      } catch (err) {
        console.warn('Could not save snippet update:', err);
      }
    }
  };

  const handleResetAll = async () => {
    try {
      setIsResetting(true);
      setShowResetConfirm(false);
      await resetJourneyRevision(journey.id);
      setLogs(prev => prev.map(l => ({
        ...l,
        lt_short_notes: (l.lt_short_notes || []).map(n => ({ ...n, is_revised: false }))
      })));
    } catch (err) {
      console.error('Failed to reset revision:', err);
    } finally {
      setIsResetting(false);
    }
  };

  const handleResetDay = async (logId, e) => {
    e.stopPropagation();
    try {
      await resetDayRevision(logId);
      setLogs(prev => prev.map(l => l.id === logId ? {
        ...l,
        lt_short_notes: (l.lt_short_notes || []).map(n => ({ ...n, is_revised: false }))
      } : l));
    } catch (err) {
      console.error('Failed to reset day:', err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 sm:py-6 pb-36 sm:pb-12 space-y-5 sm:space-y-6 animate-fadeIn relative">
      {/* Confetti celebration shower */}
      {showConfetti && <LTConfettiShower trigger={true} />}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setShowResetConfirm(false)}
        >
          <div 
            className="bg-[#131315] border border-[#27272A] rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white mb-1">Reset Revision Progress?</h3>
              <p className="text-xs text-[#71717A] leading-relaxed">
                This will uncheck all {revisedNotes} revised notes across all days in this journey so you can start practicing again from 0%.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl bg-[#1C1C1F] hover:bg-[#27272A] text-zinc-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-sm"
              >
                Yes, Reset All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between gap-2.5 pb-4 border-b border-[#1E1E22]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors min-w-0"
        >
          <ArrowLeft className="w-4 h-4 flex-shrink-0" />
          <span className="truncate max-w-[130px] xs:max-w-[200px] sm:max-w-none">Back to {journey.name}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenInterview(journey, logs)}
          className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-2xl bg-[#1C1C1F] hover:bg-[#27272A] border border-[#27272A] text-xs font-bold text-white transition-all active:scale-95 group flex-shrink-0 whitespace-nowrap"
        >
          <div className="w-5 h-5 rounded-full overflow-hidden border border-white/20 flex-shrink-0">
            <img src="/pam2.png" alt="Pam" className="w-full h-full object-cover" />
          </div>
          <span>Interview Pam</span>
        </button>
      </div>

      {/* Revision Progress Header Banner */}
      <div className="bg-[#131315] border border-[#1E1E22] rounded-3xl p-5 sm:p-8 space-y-4 sm:space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-amber-300 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Smart Revision Mode</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              {journey.name}
            </h2>
            <p className="text-xs text-[#71717A] mt-1">
              Check off concepts as you review them. Reach 100% to master this track!
            </p>
          </div>

          <div className="text-left sm:text-right">
            <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {percentage}%
            </span>
            <span className="text-xs text-[#71717A] block font-medium">
              {revisedNotes} of {totalNotes} notes revised
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-[#1C1C1F] overflow-hidden border border-[#27272A]">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${percentage}%` }}
          />
        </div>

        {/* Filter Controls & Expand All */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
          <div className="w-full sm:w-auto grid grid-cols-3 sm:flex items-center gap-1 bg-[#18181B] p-1 rounded-xl border border-[#27272A]">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2 sm:px-3 py-1 rounded-lg text-center font-semibold transition-all text-[11px] sm:text-xs truncate ${
                filterMode === 'all' ? 'bg-white text-black font-bold' : 'text-[#71717A] hover:text-white'
              }`}
            >
              All Notes
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('pending')}
              className={`px-2 sm:px-3 py-1 rounded-lg text-center font-semibold transition-all text-[11px] sm:text-xs truncate ${
                filterMode === 'pending' ? 'bg-white text-black font-bold' : 'text-[#71717A] hover:text-white'
              }`}
            >
              Pending ({totalNotes - revisedNotes})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('revised')}
              className={`px-2 sm:px-3 py-1 rounded-lg text-center font-semibold transition-all text-[11px] sm:text-xs truncate ${
                filterMode === 'revised' ? 'bg-white text-black font-bold' : 'text-[#71717A] hover:text-white'
              }`}
            >
              Revised ({revisedNotes})
            </button>
          </div>

          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2.5 pt-1 sm:pt-0">
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              disabled={revisedNotes === 0 || isResetting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1C1C1F] hover:bg-rose-500/10 border border-[#27272A] hover:border-rose-500/30 text-xs font-semibold text-zinc-300 hover:text-rose-400 disabled:opacity-40 disabled:hover:text-zinc-300 disabled:hover:bg-[#1C1C1F] transition-all"
              title="Reset all revised notes to unrevised"
            >
              <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
              <span>Reset Progress</span>
            </button>

            <span className="text-[#3F3F46] hidden sm:inline">•</span>

            <button
              type="button"
              onClick={() => toggleAll(true)}
              className="text-[#71717A] hover:text-white text-xs font-semibold"
            >
              Expand all
            </button>
            <span className="text-[#3F3F46]">•</span>
            <button
              type="button"
              onClick={() => toggleAll(false)}
              className="text-[#71717A] hover:text-white text-xs font-semibold"
            >
              Collapse all
            </button>
          </div>
        </div>
      </div>

      {/* Days Accordion List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-16 bg-[#131315] border border-dashed border-[#222226] rounded-3xl p-8">
          <Sparkles className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-white mb-1">No notes recorded yet</h4>
          <p className="text-xs text-[#71717A]">
            Create a daily log and add short notes to begin your revision sessions.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {logs.map((log) => {
            const isExpanded = Boolean(expandedDays[log.id]);
            const rawNotes = log.lt_short_notes || [];
            const rawSnippets = log.lt_code_snippets || [];
            const rawAttachments = log.lt_attachments || [];
            const dayTotal = rawNotes.length;
            const dayRevised = rawNotes.filter(n => n.is_revised).length;
            const isDayCompleted = dayTotal > 0 && dayRevised === dayTotal;

            const logDateStr = log.log_date 
              ? new Date(log.log_date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })
              : '';

            // Apply filter
            const filteredNotes = rawNotes.filter(n => {
              if (filterMode === 'pending') return !n.is_revised;
              if (filterMode === 'revised') return n.is_revised;
              return true;
            });

            if (filterMode !== 'all' && filteredNotes.length === 0 && rawSnippets.length === 0 && rawAttachments.length === 0) {
              return null;
            }

            return (
              <div
                key={log.id}
                className="bg-[#131315] border border-[#1E1E22] rounded-3xl overflow-hidden transition-all duration-200 shadow-md"
              >
                {/* Accordion Day Header */}
                <div
                  onClick={() => toggleDayAccordion(log.id)}
                  className="p-4 sm:p-5 flex items-center justify-between gap-3 sm:gap-4 cursor-pointer select-none hover:bg-[#161619] transition-colors"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-2xl flex items-center justify-center font-black text-xs flex-shrink-0 transition-colors ${
                        isDayCompleted
                          ? 'bg-emerald-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                          : 'bg-[#1C1C1F] text-white border border-[#27272A]'
                      }`}
                    >
                      {isDayCompleted ? <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" /> : `D${log.day_number}`}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold text-white truncate">
                        Day {log.day_number}: {log.title || 'Untitled'}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-0.5 text-[11px] sm:text-xs text-[#71717A]">
                        {logDateStr && (
                          <>
                            <span>{logDateStr}</span>
                            <span>•</span>
                          </>
                        )}
                        <span>{dayRevised}/{dayTotal} revised</span>
                        {dayTotal > 0 && (
                          <>
                            <span>•</span>
                            <span className={isDayCompleted ? 'text-emerald-400 font-bold' : ''}>
                              {Math.round((dayRevised / dayTotal) * 100)}%
                            </span>
                          </>
                        )}
                        {rawSnippets.length > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-400 font-semibold flex items-center gap-1">
                              <Code className="w-3 h-3" />
                              {rawSnippets.length} code
                            </span>
                          </>
                        )}
                        {rawAttachments.length > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-amber-400 font-semibold flex items-center gap-1">
                              <Paperclip className="w-3 h-3" />
                              {rawAttachments.length} file{rawAttachments.length > 1 ? 's' : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    {dayRevised > 0 && (
                      <button
                        type="button"
                        onClick={(e) => handleResetDay(log.id, e)}
                        className="px-2 py-1 rounded-lg bg-[#1C1C1F] hover:bg-rose-500/10 border border-[#27272A] hover:border-rose-500/30 text-[11px] font-semibold text-zinc-400 hover:text-rose-400 flex items-center gap-1 transition-colors"
                        title="Reset all notes in this day"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span className="hidden sm:inline">Reset Day</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleDayAccordion(log.id)}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1C1C1F] text-[#71717A] hover:text-white flex items-center justify-center transition-colors flex-shrink-0"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Notes List & Code Snippets inside Accordion */}
                {isExpanded && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#1C1C1F] space-y-4 animate-fadeIn">
                    {/* Code Snippets Toggle & Live Compiler */}
                    {rawSnippets.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() => toggleCodeForDay(log.id)}
                          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#1C1C1F] hover:bg-[#25252A] border border-[#27272A] hover:border-[#3F3F46] text-xs font-semibold text-zinc-300 hover:text-white transition-all shadow-sm active:scale-95"
                        >
                          <Code className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            {expandedCodeDays[log.id]
                              ? 'Hide Code Snippets'
                              : `Show Code Snippets (${rawSnippets.length})`}
                          </span>
                        </button>

                        {/* Live Interactive Monaco Compiler */}
                        {expandedCodeDays[log.id] && (
                          <div className="mt-3 space-y-4 -mx-1 sm:mx-0 animate-fadeIn">
                            {rawSnippets.map((snippet) => (
                              <LTCodeSnippet
                                key={snippet.id}
                                snippet={snippet}
                                onUpdate={(updated) => handleSnippetUpdate(log.id, updated)}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Short Notes Revision Checkboxes */}
                    <div className="space-y-2">
                      {filteredNotes.length === 0 ? (
                        <p className="text-xs text-[#71717A] py-1 italic">
                          No short notes matching filter.
                        </p>
                      ) : (
                        filteredNotes.map((note) => (
                          <LTShortNoteItem
                            key={note.id}
                            note={note}
                            isRevisionMode={true}
                            onToggleRevise={handleToggleRevise}
                          />
                        ))
                      )}
                    </div>

                    {/* Attachments Section in Revision Mode */}
                    {rawAttachments.length > 0 && (
                      <div className="pt-2 border-t border-[#1C1C1F]">
                        <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-[#A1A1AA]">
                          <Paperclip className="w-3.5 h-3.5 text-amber-400" />
                          <span>Attachments ({rawAttachments.length})</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {rawAttachments.map((att) => {
                            const targetUrl = att.file_url || att.link_url || '';
                            const fileName = att.file_name || targetUrl;
                            const isImg = isImageAttachment(att);

                            if (isImg) {
                              return (
                                <div
                                  key={att.id}
                                  onClick={() => setPreviewImage({ url: targetUrl, name: fileName })}
                                  className="flex items-center justify-between p-2 rounded-xl bg-[#1C1C1F] hover:bg-[#25252A] border border-[#27272A] hover:border-zinc-500/40 transition-all cursor-pointer group shadow-sm"
                                  title="Click to preview image full screen"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className="w-8 h-8 rounded-lg overflow-hidden bg-black border border-[#27272A] flex-shrink-0">
                                      <img
                                        src={targetUrl}
                                        alt={fileName}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          e.target.style.display = 'none';
                                          if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                        }}
                                      />
                                      <div className="hidden w-full h-full items-center justify-center bg-[#18181B] text-zinc-400">
                                        <ImageIcon className="w-3.5 h-3.5" />
                                      </div>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-bold text-white truncate">
                                        {fileName}
                                      </p>
                                      <p className="text-[10px] text-zinc-400">Click to preview</p>
                                    </div>
                                  </div>
                                  <Eye className="w-4 h-4 text-zinc-400 group-hover:text-white mr-1" />
                                </div>
                              );
                            }

                            return (
                              <a
                                key={att.id}
                                href={targetUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-2 rounded-xl bg-[#1C1C1F] hover:bg-[#25252A] border border-[#27272A] text-xs text-zinc-200"
                              >
                                <span className="truncate">{fileName}</span>
                                <ExternalLink className="w-3.5 h-3.5 text-zinc-400 ml-2 flex-shrink-0" />
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Always-present Floating Pam Beesley Mock Interview Avatar at Bottom-Right */}
      <LTFloatingPamAvatar
        journeyName={journey.name}
        onClick={() => onOpenInterview(journey, logs)}
      />

      {/* Fullscreen Image Preview Modal */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8 animate-fadeIn select-none"
          onClick={() => setPreviewImage(null)}
        >
          {/* Top Action Bar with Filename & Close Icon */}
          <div 
            className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-2.5 z-20"
            onClick={(e) => e.stopPropagation()}
          >
            <a
              href={previewImage.url}
              target="_blank"
              rel="noopener noreferrer"
              download={previewImage.name}
              className="px-3.5 py-2 rounded-2xl bg-[#1C1C1F] hover:bg-[#27272A] border border-[#27272A] text-zinc-300 hover:text-white transition-all shadow-lg flex items-center gap-2 text-xs font-bold"
              title="Open full resolution in new tab / download"
            >
              <ExternalLink className="w-4 h-4" />
              <span className="hidden sm:inline">Open Original</span>
            </a>

            {/* Closing Icon */}
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all shadow-lg active:scale-95 cursor-pointer"
              title="Close Preview (Esc)"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>

          {/* Full Screen Image */}
          <div 
            className="max-w-[95vw] max-h-[85vh] flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewImage.url}
              alt={previewImage.name}
              className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl border border-white/10 select-auto"
            />

            {previewImage.name && (
              <p className="mt-3 text-xs font-semibold text-zinc-300 bg-black/70 px-4 py-1.5 rounded-full border border-white/10 max-w-md truncate text-center">
                {previewImage.name}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
