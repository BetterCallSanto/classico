import React, { useState } from 'react';
import { Calendar, Trash2, Edit2, FileText, Paperclip, Code, ArrowRight } from 'lucide-react';

export default function LTLogCard({
  log,
  onOpenEdit,
  onDelete
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const formattedDate = log.log_date 
    ? new Date(log.log_date).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : '';

  const notesCount = log.lt_short_notes?.length || log.shortNoteCount || 0;
  const snippetsCount = log.lt_code_snippets?.length || log.codeSnippetCount || 0;
  const attachmentsCount = log.lt_attachments?.length || log.attachmentCount || 0;

  return (
    <div className="bg-[#131315] hover:bg-[#161619] border border-[#1E1E22] hover:border-[#2E2E35] rounded-3xl p-6 transition-all duration-300 shadow-lg flex flex-col justify-between group relative">
      <div>
        {/* Top Header */}
        <div className="flex items-center justify-between mb-3.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-black text-xs font-black shadow-sm">
            <span>Day {log.day_number}</span>
          </div>

          <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => onOpenEdit(log)}
              className="w-8 h-8 rounded-full bg-[#1C1C1F] hover:bg-[#27272A] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
              title="Edit Day Log"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="w-8 h-8 rounded-full bg-[#1C1C1F] hover:bg-rose-500/20 text-[#A1A1AA] hover:text-rose-400 flex items-center justify-center transition-colors"
              title="Delete Day Log"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Date */}
        {formattedDate && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#71717A] mb-2.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>{formattedDate}</span>
          </div>
        )}

        {/* Title */}
        <h4 className="text-lg font-bold text-white tracking-tight mb-2 group-hover:text-zinc-100 transition-colors line-clamp-1">
          {log.title || `Day ${log.day_number}`}
        </h4>

        {/* Description */}
        <p className="text-xs text-[#71717A] line-clamp-2 leading-relaxed mb-4">
          {log.description || <span className="italic opacity-60">No notes summary recorded.</span>}
        </p>

        {/* Counters summary pill */}
        <div className="flex flex-wrap items-center gap-2 mb-4 p-2.5 rounded-2xl bg-[#1C1C1F] border border-[#27272A] text-[11px] text-[#A1A1AA]">
          <div className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <span>{notesCount} Notes</span>
          </div>
          <span className="text-[#3F3F46]">•</span>
          <div className="flex items-center gap-1.5">
            <Paperclip className="w-3.5 h-3.5 text-amber-400" />
            <span>{attachmentsCount} Files</span>
          </div>
          {snippetsCount > 0 && (
            <>
              <span className="text-[#3F3F46]">•</span>
              <div className="flex items-center gap-1.5">
                <Code className="w-3.5 h-3.5 text-emerald-400" />
                <span>{snippetsCount} Code</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer Action */}
      <div className="pt-3 border-t border-[#1E1E22]">
        <button
          type="button"
          onClick={() => onOpenEdit(log)}
          className="w-full py-2.5 px-4 rounded-2xl bg-[#1C1C1F] hover:bg-white hover:text-black text-white font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
        >
          <span>View & Edit Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div 
          className="absolute inset-0 bg-[#000000]/95 backdrop-blur-md rounded-3xl p-6 z-10 flex flex-col justify-center items-center text-center animate-fadeIn"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center mb-2">
            <Trash2 className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-bold text-white mb-1">Delete Day {log.day_number}?</h4>
          <p className="text-xs text-[#71717A] mb-4">
            This will permanently remove this day log.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(false)}
              className="px-3 py-1.5 rounded-xl bg-[#1C1C1F] text-zinc-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDeleteConfirm(false);
                onDelete(log.id);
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
