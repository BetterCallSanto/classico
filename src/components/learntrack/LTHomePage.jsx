import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Search, 
  Sparkles, 
  Calendar, 
  BookOpen, 
  GraduationCap, 
  X, 
  Check, 
  Loader2,
  ChevronRight,
  Pin
} from 'lucide-react';
import LTJourneyCard from './LTJourneyCard';
import { searchLearnTrackGlobal } from '../../lib/learntrack';

export default function LTHomePage({
  journeys = [],
  onCreateJourney,
  onOpenLogs,
  onOpenRevision,
  onRenameJourney,
  onDeleteJourney,
  loading = false
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pinning feature: persisted in localStorage
  const [pinnedJourneyIds, setPinnedJourneyIds] = useState(() => {
    try {
      const saved = localStorage.getItem('learntrack_pinned_journeys');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const handleTogglePin = (journeyId) => {
    setPinnedJourneyIds(prev => {
      const isPinned = prev.includes(journeyId);
      const next = isPinned ? prev.filter(id => id !== journeyId) : [journeyId, ...prev];
      try {
        localStorage.setItem('learntrack_pinned_journeys', JSON.stringify(next));
      } catch (e) {
        console.error('Failed to save pinned journeys:', e);
      }
      return next;
    });
  };

  // Global search state
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);
  const [searchResults, setSearchResults] = useState({ journeys: [], topics: [], notes: [] });
  const searchContainerRef = useRef(null);

  // Close search dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsSearchDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global search debounced query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults({ journeys: [], topics: [], notes: [] });
      setIsSearchingGlobal(false);
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setIsSearchingGlobal(true);
      try {
        const res = await searchLearnTrackGlobal(searchQuery);
        if (active) {
          setSearchResults(res);
        }
      } catch (err) {
        console.error('Global search error:', err);
      } finally {
        if (active) setIsSearchingGlobal(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Listen to mobile bottom nav plus action
  useEffect(() => {
    const handleOpen = () => setIsCreateModalOpen(true);
    window.addEventListener('lt-open-create-journey', handleOpen);
    return () => window.removeEventListener('lt-open-create-journey', handleOpen);
  }, []);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newName.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await onCreateJourney({
        name: newName.trim(),
        description: newDesc.trim()
      });
      setNewName('');
      setNewDesc('');
      setIsCreateModalOpen(false);
    } catch (err) {
      console.error('Failed to create journey:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalDays = journeys.reduce((sum, j) => sum + (j.days_logged || 0), 0);

  // Filter and sort journeys (pinned journeys to the top)
  const filteredJourneys = journeys.filter(j => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return j.name?.toLowerCase().includes(q) || j.description?.toLowerCase().includes(q);
  });

  const sortedJourneys = [...filteredJourneys].sort((a, b) => {
    const aPinned = pinnedJourneyIds.includes(a.id);
    const bPinned = pinnedJourneyIds.includes(b.id);
    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;
    return 0;
  });

  const totalGlobalMatches = 
    searchResults.journeys.length + 
    searchResults.topics.length + 
    searchResults.notes.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-36 sm:pb-8 space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Top Banner / Hero */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#1E1E22]">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#1C1C1F] border border-[#27272A] text-xs font-bold text-white">
            <GraduationCap className="w-4 h-4 text-emerald-400" />
            <span>LearnTrack AI • Learning Journeys</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Learning Journeys
          </h1>
          <p className="text-sm text-[#71717A] max-w-xl leading-relaxed">
            Record day-by-day learning milestones, revision notes, interactive code snippets, and practice with AI Pam.
          </p>
        </div>

        {/* CTA to Create Journey */}
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-white text-black hover:bg-zinc-200 font-bold text-xs flex items-center justify-center gap-2 shadow-white-button active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Journey</span>
        </button>
      </div>

      {/* Metrics Row: 2 Balanced Cards (Pam Beesley Card removed per requirement) */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#131315] border border-[#1E1E22] rounded-3xl p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block mb-1">
            Active Journeys
          </span>
          <span className="text-2xl sm:text-3xl font-black text-white">
            {journeys.length}
          </span>
        </div>

        <div className="bg-[#131315] border border-[#1E1E22] rounded-3xl p-5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block mb-1">
            Total Days Logged
          </span>
          <span className="text-2xl sm:text-3xl font-black text-white">
            {totalDays}
          </span>
        </div>
      </div>

      {/* Global LearnTrack Search Bar & Interactive Topic Recommendations */}
      <div ref={searchContainerRef} className="relative z-30">
        <div className="relative">
          <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setIsSearchDropdownOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchDropdownOpen(true);
            }}
            placeholder="e.g. Java, Loops, Async / Await"
            className="w-full pl-10 pr-10 py-3 bg-[#131315] border border-[#1E1E22] focus:border-white/40 rounded-2xl text-xs sm:text-sm text-white placeholder-[#71717A] focus:outline-none transition-all shadow-inner"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsSearchDropdownOpen(false);
              }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#71717A] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Global Recommendations Dropdown */}
        {isSearchDropdownOpen && searchQuery.trim().length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-2 bg-[#131315] border border-[#27272A] rounded-2xl shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto animate-fadeIn">
            <div className="p-3 border-b border-[#1E1E22] flex items-center justify-between text-xs text-[#71717A] bg-[#18181B]/50">
              <span className="font-semibold text-zinc-300">
                Global LearnTrack Search: "{searchQuery}"
              </span>
              <span className="text-[11px] text-zinc-400">
                {isSearchingGlobal ? 'Searching...' : `${totalGlobalMatches} recommendations`}
              </span>
            </div>

            {isSearchingGlobal ? (
              <div className="p-6 text-center text-xs text-[#71717A] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Searching topics, logs, and short notes...</span>
              </div>
            ) : totalGlobalMatches === 0 ? (
              <div className="p-6 text-center text-xs text-[#71717A]">
                No topics, notes, or journeys found matching "{searchQuery}".
              </div>
            ) : (
              <div className="py-2 divide-y divide-[#1C1C1F]">
                {/* 1. Topics / Daily Logs Recommendations */}
                {searchResults.topics.length > 0 && (
                  <div className="p-2 space-y-1">
                    <span className="px-2.5 text-[10px] uppercase font-bold tracking-wider text-emerald-400 block mb-1">
                      Topics & Day Logs ({searchResults.topics.length})
                    </span>
                    {searchResults.topics.slice(0, 6).map((item, idx) => (
                      <div
                        key={`topic-${item.log.id}-${idx}`}
                        onClick={() => {
                          setIsSearchDropdownOpen(false);
                          if (onOpenLogs) {
                            onOpenLogs(item.journey, item.title);
                          }
                        }}
                        className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#1C1C1F] cursor-pointer group transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                          <div className="w-7 h-7 rounded-lg bg-[#222226] flex items-center justify-center text-zinc-400 group-hover:text-white shrink-0">
                            <BookOpen className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white truncate group-hover:text-zinc-100">
                                {item.title}
                              </span>
                              <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full shrink-0">
                                Day {item.dayNumber}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#71717A] truncate block mt-0.5">
                              in {item.journey.name} {item.snippet ? `• ${item.snippet.slice(0, 45)}...` : ''}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-[#71717A] group-hover:text-white shrink-0" />
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. Key Revision Notes Recommendations */}
                {searchResults.notes.length > 0 && (
                  <div className="p-2 space-y-1">
                    <span className="px-2.5 text-[10px] uppercase font-bold tracking-wider text-amber-400 block mb-1">
                      Key Short Notes ({searchResults.notes.length})
                    </span>
                    {searchResults.notes.slice(0, 5).map((item, idx) => (
                      <div
                        key={`note-${item.note.id}-${idx}`}
                        onClick={() => {
                          setIsSearchDropdownOpen(false);
                          if (onOpenLogs) {
                            onOpenLogs(item.journey, item.dayTitle);
                          }
                        }}
                        className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#1C1C1F] cursor-pointer group transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                          <div className="w-6 h-6 rounded-lg bg-[#222226] flex items-center justify-center text-amber-400 shrink-0">
                            <Sparkles className="w-3 h-3" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-xs text-zinc-200 truncate block font-medium">
                              "{item.content}"
                            </span>
                            <span className="text-[10px] text-[#71717A] truncate block">
                              Day {item.dayNumber} • {item.dayTitle} ({item.journey.name})
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-[#71717A] group-hover:text-white shrink-0" />
                      </div>
                    ))}
                  </div>
                )}

                {/* 3. Learning Journeys Recommendations */}
                {searchResults.journeys.length > 0 && (
                  <div className="p-2 space-y-1">
                    <span className="px-2.5 text-[10px] uppercase font-bold tracking-wider text-zinc-400 block mb-1">
                      Journeys ({searchResults.journeys.length})
                    </span>
                    {searchResults.journeys.slice(0, 4).map((j) => (
                      <div
                        key={`journey-${j.id}`}
                        onClick={() => {
                          setIsSearchDropdownOpen(false);
                          if (onOpenLogs) onOpenLogs(j);
                        }}
                        className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#1C1C1F] cursor-pointer group transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                          <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-white shrink-0">
                            <GraduationCap className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-bold text-white truncate">
                            {j.name}
                          </span>
                        </div>
                        <span className="text-[10px] text-zinc-400 shrink-0">
                          {j.days_logged || 0} days
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Journeys Card Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
        </div>
      ) : sortedJourneys.length === 0 ? (
        <div className="text-center py-20 bg-[#131315] border border-dashed border-[#222226] rounded-3xl p-8">
          <BookOpen className="w-12 h-12 text-zinc-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white mb-1">
            {searchQuery ? 'No matching journeys found' : 'No learning journeys created yet'}
          </h3>
          <p className="text-xs text-[#71717A] max-w-sm mx-auto mb-5">
            {searchQuery
              ? 'Try another search keyword.'
              : 'Create your first learning journey (e.g. "Full Stack Java", "System Design", "AWS Mastery").'}
          </p>
          {!searchQuery && (
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-5 py-2.5 rounded-2xl bg-white text-black hover:bg-zinc-200 font-bold text-xs inline-flex items-center gap-2 shadow-white-button"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Journey</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedJourneys.map((j) => (
            <LTJourneyCard
              key={j.id}
              journey={j}
              isPinned={pinnedJourneyIds.includes(j.id)}
              onTogglePin={handleTogglePin}
              onOpenLogs={onOpenLogs}
              onOpenRevision={onOpenRevision}
              onRename={onRenameJourney}
              onDelete={onDeleteJourney}
            />
          ))}
        </div>
      )}

      {/* Create Journey Modal */}
      {isCreateModalOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setIsCreateModalOpen(false)}
        >
          <div
            className="bg-[#131315] border border-[#27272A] rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#1E1E22]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white text-black flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-white">Create Learning Journey</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#1C1C1F] text-[#71717A] hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block mb-2">
                  Journey Name *
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Java"
                  required
                  autoFocus
                  className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-sm font-bold text-white focus:outline-none focus:border-white/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block mb-2">
                  Goal / Description (optional)
                </label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="e.g. Core concepts & OOP"
                  rows={3}
                  className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-zinc-300 focus:outline-none focus:border-white/50 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#1C1C1F] hover:bg-[#27272A] text-zinc-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newName.trim() || isSubmitting}
                  className="px-5 py-2 rounded-xl bg-white text-black hover:bg-zinc-200 font-bold text-xs shadow-white-button disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Create Journey</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
