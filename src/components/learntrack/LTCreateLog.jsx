import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Save, 
  Calendar, 
  FileText, 
  Code, 
  Plus, 
  Check, 
  Paperclip, 
  Loader2 
} from 'lucide-react';
import LTShortNoteItem from './LTShortNoteItem';
import LTCodeSnippet from './LTCodeSnippet';
import LTAttachmentUploader from './LTAttachmentUploader';
import { 
  createDailyLog, 
  updateDailyLog, 
  createShortNote, 
  updateShortNote, 
  deleteShortNote,
  reorderShortNotes,
  createCodeSnippet,
  updateCodeSnippet,
  deleteCodeSnippet,
  createAttachment
} from '../../lib/learntrack';

export default function LTCreateLog({
  journey,
  log, // null if creating, object if editing
  existingLogs = [],
  onBack,
  onSaved
}) {
  const isEditing = Boolean(log?.id);

  // Auto-compute next day number if creating
  const defaultDayNumber = () => {
    if (log?.day_number) return log.day_number;
    if (existingLogs.length === 0) return 1;
    const maxDay = Math.max(...existingLogs.map(l => l.day_number || 0));
    return maxDay + 1;
  };

  const [dayNumber, setDayNumber] = useState(defaultDayNumber());
  const [logDate, setLogDate] = useState(
    log?.log_date || new Date().toISOString().split('T')[0]
  );
  const [title, setTitle] = useState(log?.title || '');
  const [description, setDescription] = useState(log?.description || '');
  const [codeEnabled, setCodeEnabled] = useState(
    log?.code_snippets_enabled || (log?.lt_code_snippets?.length > 0) || false
  );

  // Notes state
  const [notes, setNotes] = useState(log?.lt_short_notes || []);
  const [newNoteInput, setNewNoteInput] = useState('');

  // Code snippets state
  const [snippets, setSnippets] = useState(
    log?.lt_code_snippets?.length > 0 
      ? log.lt_code_snippets 
      : [{ id: `draft-snippet-${Date.now()}`, title: 'Solution.java', language: 'java', code: '', editor_height: 300 }]
  );

  // Attachments state
  const [attachments, setAttachments] = useState(log?.lt_attachments || []);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Short Note Handlers
  const handleAddNote = async (e) => {
    if (e.key === 'Enter' && newNoteInput.trim()) {
      e.preventDefault();
      const content = newNoteInput.trim();
      setNewNoteInput('');

      if (isEditing && log.id) {
        try {
          const created = await createShortNote({ log_id: log.id, content });
          setNotes(prev => [...prev, created]);
        } catch (err) {
          console.error('Failed to create short note:', err);
        }
      } else {
        setNotes(prev => [
          ...prev,
          { id: `draft-note-${Date.now()}`, content, is_revised: false }
        ]);
      }
    }
  };

  const handleUpdateNote = async (noteId, newContent) => {
    if (isEditing && !String(noteId).startsWith('draft-')) {
      try {
        await updateShortNote(noteId, { content: newContent });
      } catch (err) {
        console.error('Failed to update note:', err);
      }
    }
    setNotes(prev => prev.map(n => n.id === noteId ? { ...n, content: newContent } : n));
  };

  const handleDeleteNote = async (noteId) => {
    if (isEditing && !String(noteId).startsWith('draft-')) {
      try {
        await deleteShortNote(noteId);
      } catch (err) {
        console.error('Failed to delete note:', err);
      }
    }
    setNotes(prev => prev.filter(n => n.id !== noteId));
  };

  const handleMoveNote = async (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= notes.length) return;
    const reordered = [...notes];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    setNotes(reordered);

    if (isEditing) {
      try {
        await reorderShortNotes(reordered);
      } catch (err) {
        console.error('Failed to reorder short notes:', err);
      }
    }
  };

  // Code Snippet Handlers
  const handleAddSnippet = () => {
    const newSnippet = {
      id: `draft-snippet-${Date.now()}`,
      title: 'untitled',
      language: 'java',
      code: '',
      editor_height: 300
    };
    setSnippets(prev => [...prev, newSnippet]);
  };

  const handleUpdateSnippet = (updated) => {
    setSnippets(prev => prev.map(s => s.id === updated.id ? updated : s));
  };

  const handleDeleteSnippet = async (snippetId) => {
    if (isEditing && !String(snippetId).startsWith('draft-')) {
      try {
        await deleteCodeSnippet(snippetId);
      } catch (err) {
        console.error('Failed to delete snippet:', err);
      }
    }
    setSnippets(prev => prev.filter(s => s.id !== snippetId));
  };

  // SAVE HANDLER
  const handleSave = async () => {
    try {
      setIsSaving(true);
      setErrorMsg(null);

      let savedLog;
      if (isEditing) {
        savedLog = await updateDailyLog(log.id, journey.id, {
          day_number: dayNumber,
          title: title.trim() || `Day ${dayNumber}`,
          description: description.trim(),
          log_date: logDate,
          code_snippets_enabled: codeEnabled
        });
        if (notes.length > 0) {
          await reorderShortNotes(notes);
        }

        // Save new draft snippets or update snippets
        if (codeEnabled) {
          for (const s of snippets) {
            if (String(s.id).startsWith('draft-')) {
              await createCodeSnippet({
                log_id: savedLog.id,
                title: s.title,
                language: s.language,
                code: s.code,
                editor_height: s.editor_height
              });
            } else {
              await updateCodeSnippet(s.id, {
                title: s.title,
                language: s.language,
                code: s.code,
                editor_height: s.editor_height
              });
            }
          }
        }

        // Save any draft attachments
        for (const att of attachments) {
          if (String(att.id).startsWith('draft-')) {
            await createAttachment({
              log_id: savedLog.id,
              attachment_type: att.attachment_type,
              file_name: att.file_name,
              file_url: att.file_url,
              link_url: att.link_url
            });
          }
        }
      } else {
        savedLog = await createDailyLog({
          journey_id: journey.id,
          day_number: dayNumber,
          title: title.trim() || `Day ${dayNumber}`,
          description: description.trim(),
          log_date: logDate,
          code_snippets_enabled: codeEnabled
        });

        // Insert draft notes with exact order_index
        for (let i = 0; i < notes.length; i++) {
          const n = notes[i];
          if (String(n.id).startsWith('draft-')) {
            await createShortNote({ 
              log_id: savedLog.id, 
              content: n.content,
              order_index: i 
            });
          }
        }

        // Insert draft code snippets
        if (codeEnabled) {
          for (const s of snippets) {
            await createCodeSnippet({
              log_id: savedLog.id,
              title: s.title,
              language: s.language,
              code: s.code,
              editor_height: s.editor_height
            });
          }
        }

        // Insert draft attachments
        for (const att of attachments) {
          if (String(att.id).startsWith('draft-')) {
            await createAttachment({
              log_id: savedLog.id,
              attachment_type: att.attachment_type,
              file_name: att.file_name,
              file_url: att.file_url,
              link_url: att.link_url
            });
          }
        }
      }

      onSaved(savedLog);
    } catch (err) {
      console.error('Error saving daily log:', err);
      setErrorMsg(err.message || 'Failed to save daily log.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-6 pb-36 sm:pb-12 space-y-4 sm:space-y-6 animate-fadeIn">
      {/* Top Bar with Back and Save button */}
      <div className="flex items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-[#1E1E22]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-bold text-[#A1A1AA] hover:text-white transition-colors min-w-0"
        >
          <ArrowLeft className="w-4 h-4 flex-shrink-0" />
          <span className="truncate max-w-[170px] sm:max-w-none">Back to {journey.name}</span>
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="px-4 sm:px-5 py-2.5 rounded-2xl bg-white text-black hover:bg-zinc-200 font-bold text-xs flex items-center gap-2 shadow-white-button active:scale-95 disabled:opacity-50 transition-all flex-shrink-0 whitespace-nowrap"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{isSaving ? 'Saving...' : isEditing ? 'Update Log' : 'Save Day Log'}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* Main Form Card */}
      <div className="bg-[#131315] border border-[#1E1E22] rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-4 sm:space-y-6 shadow-xl">
        {/* Day Number & Date Row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block mb-2">
              Day Number
            </label>
            <input
              type="number"
              value={dayNumber}
              onChange={(e) => setDayNumber(parseInt(e.target.value, 10) || 1)}
              min={1}
              className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-sm font-bold text-white focus:outline-none focus:border-white/50"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block mb-2">
              Log Date
            </label>
            <input
              type="date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-sm font-bold text-white focus:outline-none focus:border-white/50 [color-scheme:dark]"
            />
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block mb-2">
            Day Topic / Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Async / Await"
            className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-sm font-bold text-white focus:outline-none focus:border-white/50"
          />
        </div>

        {/* Description / Summary */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block mb-2">
            Notes Summary & Overview
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Overview & key takeaways"
            rows={3}
            className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-zinc-300 focus:outline-none focus:border-white/50 resize-y"
          />
        </div>

        {/* Short Notes Section */}
        <div className="pt-4 border-t border-[#1E1E22]">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-zinc-400" />
                <span>Short Notes ({notes.length})</span>
              </h4>
              <p className="text-[11px] text-[#71717A]">
                Bite-sized revision bullet points. Type below and press Enter.
              </p>
            </div>
          </div>

          {/* New Note Input */}
          <div className="mb-3">
            <input
              type="text"
              value={newNoteInput}
              onChange={(e) => setNewNoteInput(e.target.value)}
              onKeyDown={handleAddNote}
              placeholder="e.g. Promise.all fails fast"
              className="w-full px-4 py-2.5 bg-[#18181B] border border-[#27272A] rounded-2xl text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-white/50"
            />
          </div>

          {/* Notes list */}
          {notes.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {notes.map((note, idx) => (
                <LTShortNoteItem
                  key={note.id}
                  note={note}
                  index={idx}
                  isFirst={idx === 0}
                  isLast={idx === notes.length - 1}
                  onMoveUp={() => handleMoveNote(idx, idx - 1)}
                  onMoveDown={() => handleMoveNote(idx, idx + 1)}
                  onUpdate={handleUpdateNote}
                  onDelete={handleDeleteNote}
                />
              ))}
            </div>
          )}
        </div>

        {/* Attachments Section */}
        <div className="pt-4 border-t border-[#1E1E22]">
          <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-1">
            <Paperclip className="w-4 h-4 text-zinc-400" />
            <span>Attachments & Media</span>
          </h4>
          <p className="text-[11px] text-[#71717A] mb-4">
            Upload images, documentation links, or YouTube references to this day.
          </p>

          <LTAttachmentUploader
            logId={log?.id}
            attachments={attachments}
            onAttachmentsChange={setAttachments}
          />
        </div>

        {/* Code Snippets Section */}
        <div className="pt-4 border-t border-[#1E1E22]">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="min-w-0 pr-2">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Code className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                <span>Interactive Code Snippets</span>
              </h4>
              <p className="text-[11px] text-[#71717A] mt-0.5">
                Full Monaco editor with multi-language execution and console runner.
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input
                type="checkbox"
                checked={codeEnabled}
                onChange={(e) => setCodeEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-[#27272A] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-white peer-checked:after:bg-black"></div>
            </label>
          </div>

          {codeEnabled && (
            <div className="space-y-4 -mx-1 sm:mx-0">
              {snippets.map((snip) => (
                <LTCodeSnippet
                  key={snip.id}
                  snippet={snip}
                  onUpdate={handleUpdateSnippet}
                  onDelete={handleDeleteSnippet}
                />
              ))}

              <button
                type="button"
                onClick={handleAddSnippet}
                className="w-full py-2.5 rounded-2xl border border-dashed border-[#2E2E35] hover:border-white/40 text-xs font-bold text-zinc-300 hover:text-white flex items-center justify-center gap-2 bg-[#18181B] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Another Code Snippet</span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Save Action Bar */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t border-[#1E1E22]">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2.5 rounded-2xl bg-[#1C1C1F] hover:bg-[#27272A] text-xs font-semibold text-zinc-300 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-2xl bg-white text-black hover:bg-zinc-200 font-bold text-xs flex items-center gap-2 shadow-white-button active:scale-95 disabled:opacity-50 transition-all"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isSaving ? 'Saving...' : isEditing ? 'Update Log' : 'Save Day Log'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
