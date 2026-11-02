import React, { useState } from 'react';
import { Calendar, Trash2, Edit2, Check, X, ArrowRight, Sparkles, BookOpen, Pin } from 'lucide-react';

export default function LTJourneyCard({
  journey,
  onOpenLogs,
  onOpenRevision,
  onRename,
  onDelete,
  isPinned = false,
  onTogglePin
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(journey.name || '');
  const [description, setDescription] = useState(journey.description || '');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleSave = (e) => {
    e.stopPropagation();
    if (!name.trim()) return;
    onRename(journey.id, { name: name.trim(), description: description.trim() });
    setIsEditing(false);
  };

  const handleCancel = (e) => {
    e.stopPropagation();
    setName(journey.name || '');
    setDescription(journey.description || '');
    setIsEditing(false);
  };

  return (
    <div className={`bg-[#131315] hover:bg-[#161619] border ${
      isPinned ? 'border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.08)]' : 'border-[#1E1E22] hover:border-[#2E2E35]'
    } rounded-3xl p-6 transition-all duration-300 shadow-lg flex flex-col justify-between group relative`}>
      <div>
        {/* Top Header: Badge & Actions */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1C1C1F] border border-[#27272A] text-xs font-semibold text-zinc-300">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
              <span>{journey.days_logged || 0} Days Logged</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
            {/* Pin Toggle Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onTogglePin) onTogglePin(journey.id);
              }}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                isPinned
                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40 shadow-sm'
                  : 'bg-[#1C1C1F] hover:bg-[#27272A] text-[#A1A1AA] hover:text-white'
              }`}
              title={isPinned ? 'Unpin Journey from top' : 'Pin Journey to top'}
            >
              <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-300 rotate-45' : ''}`} />
            </button>

            {!isEditing && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditing(true);
                  }}
                  className="w-8 h-8 rounded-full bg-[#1C1C1F] hover:bg-[#27272A] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
                  title="Rename Journey"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDeleteConfirm(true);
                  }}
                  className="w-8 h-8 rounded-full bg-[#1C1C1F] hover:bg-rose-500/20 text-[#A1A1AA] hover:text-rose-400 flex items-center justify-center transition-colors"
                  title="Delete Journey"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Content / Edit Form */}
        {isEditing ? (
          <div className="space-y-3 mb-5" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Java"
              className="w-full px-3.5 py-2 bg-[#1C1C1F] border border-[#27272A] rounded-xl text-sm font-bold text-white focus:outline-none focus:border-white/50"
              autoFocus
            />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Core concepts & OOP"
              rows={2}
              className="w-full px-3.5 py-2 bg-[#1C1C1F] border border-[#27272A] rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-white/50 resize-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 rounded-lg bg-[#1C1C1F] text-zinc-400 hover:text-white text-xs font-semibold flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-3 py-1.5 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-bold flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-6">
            <h3 className="text-xl font-bold text-white tracking-tight mb-2 group-hover:text-zinc-100 transition-colors">
              {journey.name}
            </h3>
            <p className="text-sm text-[#71717A] line-clamp-2 leading-relaxed">
              {journey.description || 'No description provided.'}
            </p>
          </div>
        )}
      </div>

      {/* Action Buttons: Parallel & Equal Sizing */}
      <div className="pt-4 border-t border-[#1E1E22] grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onOpenLogs(journey)}
          className="w-full py-2.5 px-3 rounded-2xl bg-white text-black hover:bg-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 shadow-white-button transition-all active:scale-[0.98]"
          title="Open Daily Learning Logs"
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Learning</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenRevision(journey)}
          className="w-full py-2.5 px-3 rounded-2xl bg-[#1C1C1F] hover:bg-[#27272A] text-zinc-300 hover:text-white border border-[#27272A] font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-[0.98]"
          title="Review notes and test knowledge"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">Revision</span>
        </button>
      </div>

      {/* Delete Confirmation Modal / Backdrop */}
      {showDeleteConfirm && (
        <div 
          className="absolute inset-0 bg-[#000000]/95 backdrop-blur-md rounded-3xl p-6 z-10 flex flex-col justify-center items-center text-center animate-fadeIn"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center mb-3">
            <Trash2 className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-bold text-white mb-1">Delete "{journey.name}"?</h4>
          <p className="text-xs text-[#71717A] mb-4 max-w-[200px]">
            All logs, code snippets, notes, and attachments will be deleted.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(false)}
              className="px-3.5 py-1.5 rounded-xl bg-[#1C1C1F] hover:bg-[#27272A] text-zinc-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDeleteConfirm(false);
                onDelete(journey.id);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
