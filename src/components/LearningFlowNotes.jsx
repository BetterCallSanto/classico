import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  GripVertical, 
  ChevronUp, 
  ChevronDown, 
  CheckCircle2, 
  Circle,
  Sparkles,
  ListOrdered,
  Lock,
  Unlock,
  ShieldCheck,
  Edit2,
  Check,
  X
} from 'lucide-react';

export default function LearningFlowNotes({ 
  topicId, 
  learningFlow = [], 
  onUpdateFlow,
  isSecureNotesLocked = false,
  onPromptUnlock
}) {
  const [points, setPoints] = useState(Array.isArray(learningFlow) ? learningFlow : []);
  const [newText, setNewText] = useState('');
  const [completedIndices, setCompletedIndices] = useState(new Set());
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Note editing state
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingText, setEditingText] = useState('');
  const editInputRef = useRef(null);

  // Focus and select input text when entering edit mode
  useEffect(() => {
    if (editingIndex !== null && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingIndex]);

  // Sync with prop when prop changes
  React.useEffect(() => {
    if (Array.isArray(learningFlow)) {
      setPoints(learningFlow);
    }
  }, [learningFlow]);

  // Handle adding new point on Enter
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPoint();
    }
  };

  const addPoint = () => {
    const trimmed = newText.trim();
    if (!trimmed) return;
    const updated = [...points, trimmed];
    setPoints(updated);
    setNewText('');
    if (onUpdateFlow) {
      onUpdateFlow(topicId, updated);
    }
  };

  const startEditing = (idx) => {
    if (isSecureNotesLocked) return;
    setEditingIndex(idx);
    setEditingText(points[idx] || '');
  };

  const cancelEditing = () => {
    setEditingIndex(null);
    setEditingText('');
  };

  const saveEditing = (idx) => {
    const trimmed = editingText.trim();
    if (!trimmed) {
      cancelEditing();
      return;
    }
    const updated = [...points];
    updated[idx] = trimmed;
    setPoints(updated);
    setEditingIndex(null);
    setEditingText('');
    if (onUpdateFlow) {
      onUpdateFlow(topicId, updated);
    }
  };

  const handleEditKeyDown = (e, idx) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveEditing(idx);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEditing();
    }
  };

  const removePoint = (index) => {
    const updated = points.filter((_, i) => i !== index);
    setPoints(updated);
    if (onUpdateFlow) {
      onUpdateFlow(topicId, updated);
    }
  };

  const movePoint = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= points.length) return;
    const updated = [...points];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    setPoints(updated);
    if (onUpdateFlow) {
      onUpdateFlow(topicId, updated);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    movePoint(draggedIndex, index);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const toggleComplete = (index) => {
    setCompletedIndices(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <div className="relative space-y-3 p-2.5 sm:p-4 rounded-2xl bg-[#161619] border border-[#222226] w-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <ListOrdered className="w-4 h-4 text-white flex-shrink-0" />
          <span className="text-xs font-bold text-white tracking-tight truncate">
            Class Flow & Prep Notes
          </span>
          <span className="text-[10px] font-semibold text-[#71717A] bg-[#222226] px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0">
            {points.length} {points.length === 1 ? 'point' : 'points'}
          </span>
        </div>

        {isSecureNotesLocked ? (
          <button
            type="button"
            onClick={onPromptUnlock}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[10px] font-bold text-amber-300 transition-all cursor-pointer whitespace-nowrap flex-shrink-0"
          >
            <Lock className="w-3 h-3 text-amber-400" />
            <span>Locked</span>
          </button>
        ) : (
          <span className="text-[10px] text-[#71717A] hidden sm:inline whitespace-nowrap flex-shrink-0">
            Double-click or ✏️ to edit • Drag to reorder
          </span>
        )}
      </div>

      {/* Input Field: Type and press Enter or Tap to unlock */}
      <div className="relative flex items-center">
        {isSecureNotesLocked && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-amber-400 flex items-center">
            <Lock className="w-3.5 h-3.5" />
          </div>
        )}
        <input
          type="text"
          placeholder={
            isSecureNotesLocked 
              ? "Notes locked. Tap to enter PIN or use biometrics..." 
              : "Type class flow point & press Enter ↵ (e.g. 'Explain CPU cache levels')"
          }
          value={isSecureNotesLocked ? '' : newText}
          readOnly={isSecureNotesLocked}
          onClick={isSecureNotesLocked ? onPromptUnlock : undefined}
          onChange={(e) => !isSecureNotesLocked && setNewText(e.target.value)}
          onKeyDown={!isSecureNotesLocked ? handleKeyDown : undefined}
          className={`w-full py-2 sm:py-2.5 rounded-xl text-xs transition-all shadow-inner ${
            isSecureNotesLocked 
              ? 'pl-9 pr-4 bg-[#18181B] border border-amber-500/25 text-[#A1A1AA] cursor-pointer hover:border-amber-500/50' 
              : 'pl-3.5 pr-14 bg-[#1C1C1F] border border-[#27272A] text-white placeholder-[#71717A] focus:outline-none focus:border-white'
          }`}
        />
        {!isSecureNotesLocked && newText.trim() && (
          <button
            type="button"
            onClick={addPoint}
            className="absolute right-1.5 px-2.5 py-1 rounded-lg bg-white text-black text-[10px] font-bold hover:bg-zinc-200 transition-colors"
          >
            Add
          </button>
        )}
      </div>

      {/* Points Container with Blur & Lock Overlay */}
      <div className="relative min-h-[60px] rounded-xl overflow-hidden">
        {/* Full-coverage Blur & Lock Overlay when Locked */}
        {isSecureNotesLocked && (
          <div 
            onClick={onPromptUnlock}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4 bg-[#101012]/80 backdrop-blur-md rounded-xl cursor-pointer group hover:bg-[#101012]/90 transition-all border border-[#2A2A30] hover:border-white/30 text-center select-none"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#1C1C22] border border-[#2F2F38] group-hover:border-white/40 flex items-center justify-center text-white mb-2 shadow-xl group-hover:scale-105 transition-all">
              <Lock className="w-5 h-5 text-amber-400" />
            </div>
            <span className="text-xs font-bold text-white tracking-tight flex items-center gap-1.5">
              Secure Notes Hidden
            </span>
            <span className="text-[10px] text-[#A1A1AA] mt-0.5 group-hover:text-white transition-colors">
              Tap to unlock with Security PIN or Face ID / Pattern
            </span>
          </div>
        )}

        {/* Reorderable Points List (Blurred when isSecureNotesLocked is true) */}
        <div className={`transition-all duration-300 ${
          isSecureNotesLocked ? 'filter blur-md select-none pointer-events-none opacity-30' : ''
        }`}>
          {points.length > 0 ? (
            <div className="space-y-2 mt-2 w-full">
              {points.map((pt, idx) => {
                const isCompleted = completedIndices.has(idx);
                const isDragging = draggedIndex === idx;

                return (
                  <div
                    key={`${idx}-${pt.substring(0, 10)}`}
                    draggable={!isSecureNotesLocked}
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDragEnd={handleDragEnd}
                    className={`flex items-start gap-2 sm:gap-2.5 p-2 sm:p-2.5 rounded-xl border transition-all w-full ${
                      isDragging 
                        ? 'bg-[#222226] border-white/40 scale-102 opacity-75'
                        : isCompleted
                        ? 'bg-[#18181B]/60 border-[#222226] opacity-60'
                        : 'bg-[#1C1C1F] border-[#27272A] hover:border-[#38383E]'
                    }`}
                  >
                    {/* Drag Grip Handle */}
                    <div 
                      className="hidden sm:block cursor-grab active:cursor-grabbing text-[#52525B] hover:text-white p-0.5 mt-0.5 flex-shrink-0"
                      title="Drag to reorder"
                    >
                      <GripVertical className="w-4 h-4" />
                    </div>

                    {/* Step Index Badge */}
                    <span className="w-5 h-5 rounded-md bg-[#27272A] text-zinc-300 text-[10px] font-mono font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    {/* Checkbox for in-class completion */}
                    <button
                      type="button"
                      onClick={() => toggleComplete(idx)}
                      className="text-[#71717A] hover:text-white transition-colors flex-shrink-0 mt-0.5 p-0.5"
                      title={isCompleted ? 'Mark as pending' : 'Mark as completed in class'}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 stroke-[2.5]" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>

                    {/* Point Text or Inline Edit Input */}
                    {editingIndex === idx ? (
                      <div className="flex-1 min-w-0 flex items-center gap-1.5 py-0.5">
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => handleEditKeyDown(e, idx)}
                          className="w-full py-1 px-2.5 rounded-lg bg-[#27272A] border border-white/50 text-xs sm:text-[13px] text-white focus:outline-none focus:border-white transition-all shadow-inner"
                          placeholder="Edit class note..."
                        />
                        <button
                          type="button"
                          onClick={() => saveEditing(idx)}
                          className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 transition-colors flex-shrink-0"
                          title="Save note (Enter)"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="p-1.5 rounded-lg bg-[#222226] hover:bg-[#2A2A30] text-[#A1A1AA] hover:text-white border border-[#2E2E35] transition-colors flex-shrink-0"
                          title="Cancel (Esc)"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <p 
                        onDoubleClick={() => !isSecureNotesLocked && startEditing(idx)}
                        className={`flex-1 min-w-0 text-xs sm:text-[13px] text-left leading-relaxed break-words pr-1.5 cursor-text select-text transition-colors ${
                          isCompleted ? 'line-through text-[#71717A]' : 'text-zinc-200 font-normal hover:text-white'
                        }`}
                        title="Double-click to edit note"
                      >
                        {pt}
                      </p>
                    )}

                    {/* Edit, Up / Down Reorder & Delete buttons */}
                    <div className="flex items-center gap-0.5 flex-shrink-0 mt-0.5">
                      {editingIndex !== idx && (
                        <button
                          type="button"
                          onClick={() => startEditing(idx)}
                          disabled={isSecureNotesLocked}
                          className="p-1 rounded-md text-[#71717A] hover:text-white hover:bg-[#25252A] transition-colors"
                          title="Edit note"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => movePoint(idx, idx - 1)}
                        disabled={idx === 0}
                        className="p-1 rounded-md text-[#71717A] hover:text-white hover:bg-[#25252A] disabled:opacity-20 transition-colors"
                        title="Move up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePoint(idx, idx + 1)}
                        disabled={idx === points.length - 1}
                        className="p-1 rounded-md text-[#71717A] hover:text-white hover:bg-[#25252A] disabled:opacity-20 transition-colors"
                        title="Move down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      
                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => removePoint(idx)}
                        className="p-1 rounded-md text-[#71717A] hover:text-rose-400 hover:bg-rose-500/10 transition-colors ml-0.5"
                        title="Delete point"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-4 text-center text-[#71717A] text-xs bg-[#1C1C1F]/40 rounded-xl border border-dashed border-[#27272A]">
              No prep notes added yet. Type your key speaking points above and press <kbd className="px-1.5 py-0.5 rounded bg-[#27272A] text-white text-[10px] font-mono">Enter ↵</kbd>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
