import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Plus, 
  LayoutGrid, 
  List, 
  Search, 
  Sparkles, 
  MessageSquare, 
  Calendar,
  Loader2,
  X 
} from 'lucide-react';
import LTLogCard from './LTLogCard';
import LTLogListRow from './LTLogListRow';
import { getDailyLogs, deleteDailyLog } from '../../lib/learntrack';

export default function LTJourneyDetail({
  journey,
  initialFilter = '',
  onBack,
  onCreateLog,
  onEditLog,
  onOpenRevision,
  onOpenInterview
}) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('learntrack_view_mode') || 'grid';
  });
  const [searchQuery, setSearchQuery] = useState(initialFilter || '');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const data = await getDailyLogs(journey.id);
      setLogs(data);
    } catch (err) {
      console.error('Error fetching logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [journey.id]);

  const handleDeleteLog = async (logId) => {
    try {
      await deleteDailyLog(logId, journey.id);
      setLogs(prev => prev.filter(l => l.id !== logId));
    } catch (err) {
      console.error('Failed to delete log:', err);
    }
  };

  const handleToggleViewMode = (mode) => {
    setViewMode(mode);
    localStorage.setItem('learntrack_view_mode', mode);
  };

  // Filter logs by search query
  const filteredLogs = logs.filter(l => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const titleMatch = l.title?.toLowerCase().includes(q);
    const descMatch = l.description?.toLowerCase().includes(q);
    const dayMatch = String(l.day_number).includes(q);
    const noteMatch = l.lt_short_notes?.some(n => n.content?.toLowerCase().includes(q));
    return titleMatch || descMatch || dayMatch || noteMatch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-36 sm:pb-12 space-y-5 sm:space-y-6 animate-fadeIn">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1E1E22]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Technologies</span>
        </button>

        <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:items-center gap-2">
          {/* Practice Interview with Pam Button */}
          <button
            type="button"
            onClick={() => onOpenInterview(journey, logs)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 sm:py-2 rounded-2xl bg-[#1C1C1F] hover:bg-[#27272A] border border-[#27272A] text-xs font-bold text-white transition-all active:scale-95 group whitespace-nowrap"
            title="Start Mock Interview with Pam Beesley"
          >
            <div className="w-5 h-5 rounded-full overflow-hidden border border-white/20 flex-shrink-0">
              <img src="/pam2.png" alt="Pam" className="w-full h-full object-cover" />
            </div>
            <span>Interview Pam</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </button>

          {/* Revision Mode Button */}
          <button
            type="button"
            onClick={() => onOpenRevision(journey)}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-2xl bg-[#1C1C1F] hover:bg-[#27272A] border border-[#27272A] text-xs font-bold text-zinc-300 hover:text-white transition-all active:scale-95 whitespace-nowrap"
            title="Open Revision Accordion"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Revision</span>
          </button>

          {/* New Day Log CTA */}
          <button
            type="button"
            onClick={() => onCreateLog(journey, logs)}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-2xl bg-white text-black hover:bg-zinc-200 text-xs font-bold shadow-white-button transition-all active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Day Log</span>
          </button>
        </div>
      </div>

      {/* Journey Banner Card */}
      <div className="bg-[#131315] border border-[#1E1E22] rounded-3xl p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6 shadow-xl">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1C1C1F] border border-[#27272A] text-xs font-semibold text-zinc-300">
            <Calendar className="w-3.5 h-3.5 text-zinc-400" />
            <span>{logs.length} Days Logged</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {journey.name}
          </h2>
          <p className="text-sm text-[#71717A] max-w-2xl leading-relaxed">
            {journey.description || 'Continuous track of daily concepts, code experiments, and study takeaways.'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto bg-[#18181B] border border-[#27272A] rounded-2xl p-1">
          <button
            type="button"
            onClick={() => handleToggleViewMode('grid')}
            className={`p-2 rounded-xl transition-all ${
              viewMode === 'grid' ? 'bg-white text-black font-bold shadow-sm' : 'text-[#71717A] hover:text-white'
            }`}
            title="Grid View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleToggleViewMode('list')}
            className={`p-2 rounded-xl transition-all ${
              viewMode === 'list' ? 'bg-white text-black font-bold shadow-sm' : 'text-[#71717A] hover:text-white'
            }`}
            title="List View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Filter Badge if navigated from Global Search */}
      {searchQuery && (
        <div className="flex items-center justify-between px-4 py-2 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-zinc-300">
          <span>Filtering by: <strong className="text-white">"{searchQuery}"</strong></span>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs text-[#71717A] hover:text-white font-semibold flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      )}

      {/* Logs View (Grid or List) */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="text-center py-16 bg-[#131315] border border-dashed border-[#222226] rounded-3xl p-8">
          <Calendar className="w-10 h-10 text-zinc-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white mb-1">
            {searchQuery ? 'No matching day logs found' : 'No logs added yet'}
          </h3>
          <p className="text-xs text-[#71717A] max-w-sm mx-auto mb-5">
            {searchQuery
              ? 'Try searching with a different keyword or clear the search query.'
              : 'Start logging your daily learnings, key notes, and code snippets for this journey.'}
          </p>
          {!searchQuery && (
            <button
              type="button"
              onClick={() => onCreateLog(journey, logs)}
              className="px-4 py-2 rounded-2xl bg-white text-black hover:bg-zinc-200 font-bold text-xs inline-flex items-center gap-2 shadow-white-button"
            >
              <Plus className="w-4 h-4" />
              <span>Create Day 1 Log</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLogs.map((log) => (
            <LTLogCard
              key={log.id}
              log={log}
              onOpenEdit={() => onEditLog(journey, log, logs)}
              onDelete={handleDeleteLog}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLogs.map((log) => (
            <LTLogListRow
              key={log.id}
              log={log}
              onOpenEdit={() => onEditLog(journey, log, logs)}
              onDelete={handleDeleteLog}
            />
          ))}
        </div>
      )}
    </div>
  );
}
