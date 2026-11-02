import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  ExternalLink, 
  Copy, 
  Check, 
  Clock, 
  NotebookPen, 
  Trash2, 
  CornerDownLeft, 
  Sparkles,
  ChevronUp,
  ChevronDown,
  ArrowLeft,
  Lock,
  Unlock
} from 'lucide-react';
import { getYouTubeEmbedUrl, getYouTubeAppUrl } from '../utils/youtube';

export default function VideoModal({ 
  videoData, 
  onClose, 
  onUpdateFlow,
  isSecureNotesLocked = false,
  onPromptUnlock
}) {
  const [copied, setCopied] = useState(false);
  const [copiedNotes, setCopiedNotes] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [escNotice, setEscNotice] = useState(false);
  
  const notesContainerRef = useRef(null);
  const noteInputRef = useRef(null);
  const lastEscPressRef = useRef(0);

  const topic = videoData?.topic;
  const currentRef = videoData?.ref;
  const trainer = videoData?.trainer;
  const videoId = currentRef?.youtube_video_id;
  const embedUrl = getYouTubeEmbedUrl(videoId, 1);

  // Persistence keys
  const topicId = topic?.id;
  const refId = currentRef?.id || videoId || 'default';
  const storageKey = `classico_notes_${topicId}_${refId}`;

  // Initial notes from localStorage or topic's learning flow
  const [notes, setNotes] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch (e) {}

    if (Array.isArray(topic?.learning_flow) && topic.learning_flow.length > 0) {
      return topic.learning_flow;
    }
    return [];
  });

  // Keep notes in sync if videoData changes
  useEffect(() => {
    if (topicId && refId) {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          setNotes(JSON.parse(saved));
          return;
        }
      } catch (e) {}

      if (Array.isArray(topic?.learning_flow) && topic.learning_flow.length > 0) {
        setNotes(topic.learning_flow);
      } else {
        setNotes([]);
      }
    }
  }, [topicId, refId, storageKey]);

  // Double-Escape keyboard handler:
  // In Split Note mode: double Escape returns to normal mode
  // In normal mode: single Escape closes modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isNotesOpen) {
          const now = Date.now();
          if (now - lastEscPressRef.current < 800) {
            // Double escape detected: return to normal view
            setIsNotesOpen(false);
            lastEscPressRef.current = 0;
            setEscNotice(false);
          } else {
            lastEscPressRef.current = now;
            setEscNotice(true);
            setTimeout(() => setEscNotice(false), 2000);
          }
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isNotesOpen, onClose]);

  // Focus input when notes panel opens
  useEffect(() => {
    if (isNotesOpen) {
      setTimeout(() => {
        noteInputRef.current?.focus();
      }, 150);
    }
  }, [isNotesOpen]);

  // If no videoData, render nothing safely after all hooks are declared
  if (!videoData || !currentRef) return null;

  const saveNotes = (updated) => {
    setNotes(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch (e) {}

    if (onUpdateFlow && topicId) {
      onUpdateFlow(topicId, updated);
    }
  };

  const handleAddNote = () => {
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    const updated = [...notes, trimmed];
    saveNotes(updated);
    setNewNoteText('');
    setTimeout(() => {
      if (notesContainerRef.current) {
        notesContainerRef.current.scrollTop = notesContainerRef.current.scrollHeight;
      }
    }, 50);
  };

  const handleDeleteNote = (index) => {
    const updated = notes.filter((_, i) => i !== index);
    saveNotes(updated);
  };

  const handleMoveNote = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= notes.length) return;
    const updated = [...notes];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    saveNotes(updated);
  };

  const handleCopy = () => {
    if (currentRef.youtube_url) {
      navigator.clipboard.writeText(currentRef.youtube_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyAllNotes = () => {
    if (notes.length === 0) return;
    const formatted = notes.map((n, i) => `${i + 1}. ${n}`).join('\n');
    navigator.clipboard.writeText(formatted);
    setCopiedNotes(true);
    setTimeout(() => setCopiedNotes(false), 2000);
  };

  return (
    <div className={`fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md animate-fadeIn transition-all ${
      isNotesOpen ? 'p-2 md:p-3 lg:p-4' : 'p-3 sm:p-5 lg:p-8'
    }`}>
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      {/* Double Esc Notification Toast in Split Mode */}
      {escNotice && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#1C1C1F] border border-[#2E2E33] shadow-2xl text-xs font-semibold text-white animate-slideDown flex items-center gap-2">
          <span>Press</span>
          <kbd className="px-1.5 py-0.5 rounded bg-black font-mono text-[10px] border border-white/20">Esc</kbd>
          <span>again to return to Normal Mode</span>
        </div>
      )}

      {/* Modal Container: expands to occupy full screen apart from notes panel when active */}
      <div className={`w-full bg-[#131315] border border-[#26262A] rounded-3xl shadow-2xl overflow-hidden flex flex-col transition-all duration-300 ease-in-out ${
        isNotesOpen 
          ? 'w-[98vw] max-w-[1850px] h-[95vh] max-h-[95vh]' 
          : 'max-w-2xl max-h-[92vh]'
      }`}>
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1E1E22] bg-[#161619] flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              {topic?.title || 'Class Video'}
            </h3>
            {isNotesOpen && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-white border border-white/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Large Video & Notes
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* On-screen Escape / Normal Mode Button when in note-taking mode */}
            {isNotesOpen && (
              <button
                type="button"
                onClick={() => setIsNotesOpen(false)}
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#202024] hover:bg-white hover:text-black border border-[#2E2E33] text-xs font-semibold text-[#D4D4D8] transition-all group"
                title="Return to Normal Mode (or press Esc 2×)"
              >
                <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                <span>Normal Mode</span>
                <kbd className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-[#141417] group-hover:bg-zinc-200 group-hover:text-black text-zinc-400 border border-[#27272A]">
                  Esc 2×
                </kbd>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#202024] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors flex-shrink-0"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body Container */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          
          {/* Left Panel: Video Player & Controls (Expands to occupy maximum space when taking notes) */}
          <div className={`flex flex-col h-full overflow-hidden transition-all duration-300 ${
            isNotesOpen ? 'w-full md:flex-1 border-b md:border-b-0 md:border-r border-[#1E1E22] bg-black' : 'w-full'
          }`}>
            
            {/* Video Player: in notes mode, it fills entire available height and width! */}
            <div className={`relative bg-black flex items-center justify-center overflow-hidden ${
              isNotesOpen ? 'flex-1 w-full min-h-0' : 'aspect-video w-full flex-shrink-0'
            }`}>
              {videoId ? (
                <iframe
                  src={embedUrl}
                  title={topic?.title || 'Video Player'}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#71717A] text-xs">
                  Invalid or missing YouTube Video ID
                </div>
              )}
            </div>

            {/* In Normal Mode: Show Trainer Details & Reference Notes */}
            {!isNotesOpen && (
              <div className="flex-1 p-5 space-y-4 overflow-y-auto">
                {/* Trainer Tag Row */}
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#1C1C1F] border border-[#27272A]">
                  <div className="flex items-center gap-3">
                    <img
                      src={trainer?.avatar_url || `/trainers/${trainer?.name || 'trainer'}.png`}
                      alt={trainer?.name || 'Trainer'}
                      className="w-10 h-10 rounded-full object-cover border border-[#333338] bg-black"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23FFFFFF"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>';
                      }}
                    />
                    <div>
                      <p className="text-[11px] text-[#71717A] font-medium">Class Taken By</p>
                      <h4 className="text-sm font-bold text-white">{trainer?.name || 'Assigned Trainer'}</h4>
                    </div>
                  </div>

                  {currentRef.timestamp_hint && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#27272A] text-xs font-semibold text-white">
                      <Clock className="w-3.5 h-3.5 text-[#A1A1AA]" />
                      <span>{currentRef.timestamp_hint}</span>
                    </div>
                  )}
                </div>

                {currentRef.notes && (
                  <div className="p-3.5 rounded-2xl bg-[#18181B] border border-[#222226] text-xs text-[#D4D4D8] leading-relaxed">
                    <span className="text-[#71717A] font-semibold block mb-0.5 uppercase tracking-wider text-[10px]">Reference Notes:</span>
                    {currentRef.notes}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons Row */}
            <div className={`border-t border-[#1E1E22] bg-[#161619] flex items-center justify-between gap-2.5 flex-shrink-0 ${
              isNotesOpen ? 'px-4 py-2.5' : 'p-4'
            }`}>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#1C1C1F] border border-[#27272A] text-xs font-semibold text-white hover:bg-[#25252A] transition-all whitespace-nowrap"
                  title="Copy video link"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400 stroke-[2.5]" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>

                <a
                  href={getYouTubeAppUrl(videoId, currentRef.youtube_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-white py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap shadow-white-button"
                >
                  <ExternalLink className="w-4 h-4 stroke-[2]" />
                  <span>YouTube</span>
                </a>
              </div>

              {/* Desktop-Only: Take Note / Close Notes Button */}
              <button
                type="button"
                onClick={() => setIsNotesOpen(prev => !prev)}
                className={`hidden md:flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                  isNotesOpen
                    ? 'bg-white text-black shadow-white-button'
                    : 'bg-[#1C1C1F] hover:bg-[#25252A] border border-[#27272A] text-white hover:border-white/40'
                }`}
                title={isNotesOpen ? "Close Notes Panel and return to normal mode" : "Expand video and open Live Notes"}
              >
                {isSecureNotesLocked ? (
                  <Lock className="w-4 h-4 text-amber-400 stroke-[2]" />
                ) : (
                  <NotebookPen className="w-4 h-4 stroke-[2]" />
                )}
                <span>{isNotesOpen ? 'Close Notes' : 'Take Note'}</span>
                {isSecureNotesLocked ? (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-amber-500/20 text-amber-300">
                    Locked
                  </span>
                ) : notes.length > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isNotesOpen ? 'bg-black text-white' : 'bg-white/10 text-zinc-300'
                  }`}>
                    {notes.length}
                  </span>
                )}
              </button>
            </div>

          </div>

          {/* Right Panel: Split Note-Taking Workspace (Fixed perfect width, Desktop Only) */}
          {isNotesOpen && (
            <div className="hidden md:flex w-full md:w-[420px] lg:w-[460px] flex-col h-full bg-[#0E0E10] overflow-hidden flex-shrink-0 animate-fadeIn">
              
              {/* Notes Workspace Header */}
              <div className="px-5 py-3.5 border-b border-[#1E1E22] bg-[#141417] flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-white text-black flex items-center justify-center font-bold">
                    <NotebookPen className="w-3.5 h-3.5 stroke-[2.2]" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>Class Notes</span>
                      <span className="text-[10px] font-semibold text-zinc-400 bg-[#222226] px-2 py-0.5 rounded-full">
                        {notes.length}
                      </span>
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isSecureNotesLocked ? (
                    <button
                      type="button"
                      onClick={onPromptUnlock}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-bold text-amber-300 transition-all cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Unlock Notes</span>
                    </button>
                  ) : notes.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyAllNotes}
                      className="px-2.5 py-1 rounded-lg bg-[#1C1C1F] hover:bg-[#25252A] border border-[#27272A] text-[11px] font-semibold text-[#A1A1AA] hover:text-white flex items-center gap-1 transition-all"
                      title="Copy all notes to clipboard"
                    >
                      {copiedNotes ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy All</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Notes List Container with Blur & Lock Overlay */}
              <div className="relative flex-1 min-h-0 overflow-hidden">
                {/* Full-coverage Blur & Lock Overlay when Locked */}
                {isSecureNotesLocked && (
                  <div 
                    onClick={onPromptUnlock}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-[#0E0E10]/85 backdrop-blur-md cursor-pointer group hover:bg-[#0E0E10]/95 transition-all text-center select-none"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#18181E] border border-[#2B2B34] group-hover:border-white/40 flex items-center justify-center text-white mb-3 shadow-xl group-hover:scale-105 transition-all">
                      <Lock className="w-6 h-6 text-amber-400" />
                    </div>
                    <h5 className="text-sm font-bold text-white mb-1">
                      Secure Notes Protected
                    </h5>
                    <p className="text-xs text-[#A1A1AA] max-w-xs leading-relaxed mb-4">
                      All trainer notes in this class are blurred and protected for privacy.
                    </p>
                    <button
                      type="button"
                      onClick={onPromptUnlock}
                      className="px-5 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-zinc-200 transition-all shadow-md active:scale-95 flex items-center gap-2"
                    >
                      <Lock className="w-3.5 h-3.5 text-black" />
                      <span>Unlock with PIN or Face ID</span>
                    </button>
                  </div>
                )}

                {/* Notes List (Scrollable Area with Up/Down Reorder & Delete) */}
                <div 
                  ref={notesContainerRef} 
                  className={`h-full overflow-y-auto p-4 space-y-2.5 transition-all duration-300 ${
                    isSecureNotesLocked ? 'filter blur-md select-none pointer-events-none opacity-30' : ''
                  }`}
                >
                  {notes.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500">
                      <div className="w-12 h-12 rounded-2xl bg-[#18181B] border border-[#222226] flex items-center justify-center mb-3 text-zinc-400">
                        <Sparkles className="w-6 h-6 stroke-[1.5]" />
                      </div>
                      <h5 className="text-xs font-bold text-white mb-1">No notes recorded yet</h5>
                      <p className="text-[11px] text-[#71717A] max-w-xs leading-relaxed">
                        Capture key points, timestamps, or code ideas while watching. Type below and press <kbd className="px-1 py-0.5 rounded bg-[#202024] text-zinc-300 font-mono">Enter ↵</kbd>.
                      </p>
                    </div>
                  ) : (
                    notes.map((note, idx) => (
                      <div
                        key={idx}
                        className="group p-3 rounded-2xl bg-[#141417] border border-[#202024] hover:border-[#333338] transition-all flex items-start gap-2.5 relative"
                      >
                        {/* Note Index */}
                        <div className="w-5 h-5 rounded-full bg-[#202024] text-[#A1A1AA] text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                          {idx + 1}
                        </div>

                        {/* Note Text */}
                        <div className="flex-1 min-w-0 pr-16">
                          <p className="text-xs text-[#E4E4E7] leading-relaxed break-words whitespace-pre-wrap select-text">
                            {note}
                          </p>
                        </div>

                        {/* Reorder Up, Reorder Down, Delete */}
                        <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity absolute top-2 right-2">
                          <button
                            type="button"
                            disabled={idx === 0 || isSecureNotesLocked}
                            onClick={() => handleMoveNote(idx, idx - 1)}
                            className="p-1 rounded-lg text-[#71717A] hover:text-white hover:bg-[#202024] disabled:opacity-20 disabled:pointer-events-none transition-all"
                            title="Move note up"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={idx === notes.length - 1 || isSecureNotesLocked}
                            onClick={() => handleMoveNote(idx, idx + 1)}
                            className="p-1 rounded-lg text-[#71717A] hover:text-white hover:bg-[#202024] disabled:opacity-20 disabled:pointer-events-none transition-all"
                            title="Move note down"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isSecureNotesLocked}
                            onClick={() => handleDeleteNote(idx)}
                            className="p-1 rounded-lg text-[#71717A] hover:text-rose-400 hover:bg-rose-500/10 transition-all ml-0.5"
                            title="Delete note"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Bottom Note Input Section */}
              <div className="p-3.5 border-t border-[#1E1E22] bg-[#141417] flex-shrink-0 space-y-2">
                <div className="relative flex items-center">
                  {isSecureNotesLocked && (
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-amber-400 flex items-center">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <input
                    ref={noteInputRef}
                    type="text"
                    value={isSecureNotesLocked ? '' : newNoteText}
                    readOnly={isSecureNotesLocked}
                    onClick={isSecureNotesLocked ? onPromptUnlock : undefined}
                    onChange={(e) => !isSecureNotesLocked && setNewNoteText(e.target.value)}
                    onKeyDown={(e) => {
                      if (!isSecureNotesLocked && e.key === 'Enter') {
                        e.preventDefault();
                        handleAddNote();
                      }
                    }}
                    placeholder={
                      isSecureNotesLocked 
                        ? "Notes locked. Tap to enter PIN or use biometrics..." 
                        : "Type a note and press Enter..."
                    }
                    className={`w-full pr-20 py-2.5 rounded-2xl text-xs transition-all shadow-inner ${
                      isSecureNotesLocked
                        ? 'pl-9 bg-[#141418] border border-amber-500/25 text-[#A1A1AA] cursor-pointer hover:border-amber-500/50'
                        : 'pl-3.5 bg-[#0C0C0E] border border-[#222226] focus:border-white text-white placeholder-[#71717A] focus:outline-none'
                    }`}
                  />
                  {!isSecureNotesLocked && (
                    <button
                      type="button"
                      onClick={handleAddNote}
                      disabled={!newNoteText.trim()}
                      className="absolute right-1.5 px-3 py-1.5 rounded-xl bg-white text-black text-xs font-bold disabled:opacity-30 disabled:pointer-events-none hover:bg-zinc-200 transition-all flex items-center gap-1 shadow-sm"
                    >
                      <span>Add</span>
                      <CornerDownLeft className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between text-[10px] text-[#71717A] px-1">
                  <span>Press <kbd className="px-1 py-0.2 rounded bg-[#202024] text-zinc-300 font-mono">Enter ↵</kbd> to save</span>
                  <span>{notes.length} saved</span>
                </div>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
