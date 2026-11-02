import React, { useState } from 'react';
import { Check, Edit2, Trash2, X, ChevronUp, ChevronDown } from 'lucide-react';

export default function LTShortNoteItem({
  note,
  onUpdate,
  onDelete,
  onToggleRevise,
  isRevisionMode = false,
  onMoveUp,
  onMoveDown,
  isFirst = false,
  isLast = false,
  index
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(note.content || '');

  const handleSave = () => {
    if (!content.trim()) return;
    if (onUpdate) {
      onUpdate(note.id, content.trim());
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setContent(note.content || '');
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  return (
    <div
      className={`group flex items-start gap-2.5 p-3 rounded-2xl border transition-all duration-200 ${
        note.is_revised
          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          : 'bg-[#1C1C1F] hover:bg-[#222226] border-[#27272A] text-zinc-200'
      }`}
    >
      {/* Sequence Number Badge (non-revision mode) */}
      {!isRevisionMode && index !== undefined && (
        <span className="w-5 h-5 rounded-md bg-[#27272A] text-[10px] font-mono flex items-center justify-center text-zinc-400 flex-shrink-0 mt-0.5">
          {index + 1}
        </span>
      )}

      {/* Revision Mode Checkbox */}
      {isRevisionMode && (
        <button
          type="button"
          onClick={() => onToggleRevise && onToggleRevise(note.id, !note.is_revised)}
          className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all mt-0.5 flex-shrink-0 ${
            note.is_revised
              ? 'bg-emerald-500 border-emerald-400 text-black shadow-[0_0_10px_rgba(16,185,129,0.4)]'
              : 'border-[#3F3F46] hover:border-white bg-[#131315]'
          }`}
          title={note.is_revised ? 'Mark as unrevised' : 'Mark as revised'}
        >
          {note.is_revised && <Check className="w-3.5 h-3.5 stroke-[3]" />}
        </button>
      )}

      {/* Note Content / Inline Edit */}
      <div className="flex-1 min-w-0">
        {isEditing ? (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 px-2.5 py-1 bg-black border border-[#3F3F46] rounded-lg text-xs text-white focus:outline-none focus:border-white"
              autoFocus
            />
            <button
              type="button"
              onClick={handleSave}
              className="p-1 rounded-md bg-white text-black hover:bg-zinc-200"
              title="Save note"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="p-1 rounded-md bg-[#27272A] text-zinc-400 hover:text-white"
              title="Cancel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <p
            className={`text-xs leading-relaxed font-medium select-text break-words [overflow-wrap:anywhere] ${
              note.is_revised ? 'line-through opacity-80' : ''
            }`}
          >
            {note.content}
          </p>
        )}
      </div>

      {/* Actions (Move Up / Move Down / Edit / Delete) */}
      {!isRevisionMode && !isEditing && (
        <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex-shrink-0">
          {onMoveUp && onMoveDown && (
            <>
              <button
                type="button"
                onClick={onMoveUp}
                disabled={isFirst}
                className="p-1 rounded-md text-[#71717A] hover:text-white hover:bg-[#27272A] disabled:opacity-20 transition-colors"
                title="Move note up"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onMoveDown}
                disabled={isLast}
                className="p-1 rounded-md text-[#71717A] hover:text-white hover:bg-[#27272A] disabled:opacity-20 transition-colors"
                title="Move note down"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {onUpdate && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="p-1 rounded-md hover:bg-[#27272A] text-[#71717A] hover:text-white transition-colors"
              title="Edit note"
            >
              <Edit2 className="w-3 h-3" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(note.id)}
              className="p-1 rounded-md hover:bg-rose-500/20 text-[#71717A] hover:text-rose-400 transition-colors"
              title="Delete note"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
