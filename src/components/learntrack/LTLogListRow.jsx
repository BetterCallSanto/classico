import React, { useState, useEffect } from 'react';
import { 
  ChevronDown, 
  ChevronUp, 
  Calendar, 
  FileText, 
  Paperclip, 
  Code, 
  Edit2, 
  Trash2, 
  ExternalLink,
  Video,
  Link as LinkIcon,
  ChevronRight,
  X,
  Eye,
  Image as ImageIcon
} from 'lucide-react';
import LTCodeSnippet from './LTCodeSnippet';
import { updateCodeSnippet } from '../../lib/learntrack';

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

export default function LTLogListRow({
  log,
  onOpenEdit,
  onDelete
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [snippets, setSnippets] = useState(log.lt_code_snippets || []);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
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

  // Formatted dates
  const shortDate = log.log_date 
    ? new Date(log.log_date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : '';

  const fullDate = log.log_date
    ? new Date(log.log_date).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : '';

  const notes = log.lt_short_notes || [];
  const attachments = log.lt_attachments || [];

  const handleSnippetUpdate = async (updated) => {
    setSnippets(prev => prev.map(s => s.id === updated.id ? updated : s));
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

  const isLongDesc = log.description && log.description.length > 150;

  return (
    <div className="bg-[#131315] hover:bg-[#151518] border border-[#1E1E22] hover:border-[#27272A] rounded-2xl transition-all duration-200 overflow-hidden shadow-lg relative">
      {/* Row Header */}
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-4 sm:p-5 cursor-pointer select-none"
      >
        {/* Mobile View Header (sm:hidden) */}
        <div className="sm:hidden space-y-2.5">
          {/* Top Row: Badge + Title on Left, Action buttons on Right */}
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-xl bg-white text-black font-black text-xs flex items-center justify-center flex-shrink-0 shadow-sm">
                {log.day_number}
              </div>
              <h4 className="text-sm font-bold text-white tracking-tight truncate">
                {log.title || `Day ${log.day_number}`}
              </h4>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => onOpenEdit(log)}
                className="w-7 h-7 rounded-full bg-[#1C1C1F] hover:bg-[#27272A] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
                title="Edit Day Log"
              >
                <Edit2 className="w-3 h-3" />
              </button>

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="w-7 h-7 rounded-full bg-[#1C1C1F] hover:bg-rose-500/20 text-[#A1A1AA] hover:text-rose-400 flex items-center justify-center transition-colors"
                title="Delete Day Log"
              >
                <Trash2 className="w-3 h-3" />
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-7 h-7 rounded-full bg-[#1C1C1F] text-[#71717A] hover:text-white flex items-center justify-center transition-colors"
                title={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Bottom Row: Full width metadata chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] text-[#A1A1AA] pt-0.5">
            {shortDate && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1C1C1F] border border-[#27272A] whitespace-nowrap">
                <Calendar className="w-3 h-3 text-[#71717A]" />
                <span>{shortDate}</span>
              </div>
            )}

            {notes.length > 0 && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1C1C1F] border border-[#27272A] whitespace-nowrap">
                <FileText className="w-3 h-3 text-blue-400" />
                <span>{notes.length} Notes</span>
              </div>
            )}

            {snippets.length > 0 && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1C1C1F] border border-[#27272A] whitespace-nowrap">
                <Code className="w-3 h-3 text-emerald-400" />
                <span>{snippets.length} Snippet{snippets.length > 1 ? 's' : ''}</span>
              </div>
            )}

            {attachments.length > 0 && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1C1C1F] border border-[#27272A] whitespace-nowrap">
                <Paperclip className="w-3 h-3 text-amber-400" />
                <span>{attachments.length} File{attachments.length > 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
        </div>

        {/* Desktop View Header (hidden sm:flex) */}
        <div className="hidden sm:flex items-center justify-between gap-4">
          {/* Left: Day Badge, Title & Metadata Badges */}
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-2xl bg-white text-black font-black text-sm flex items-center justify-center flex-shrink-0 shadow-sm">
              {log.day_number}
            </div>

            <div className="min-w-0 flex-1">
              <h4 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                {log.title || `Day ${log.day_number}`}
              </h4>

              {/* Metadata Pills */}
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-[#A1A1AA]">
                {shortDate && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1C1C1F] border border-[#27272A]">
                    <Calendar className="w-3 h-3 text-[#71717A]" />
                    <span>{shortDate}</span>
                  </div>
                )}

                {notes.length > 0 && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1C1C1F] border border-[#27272A]">
                    <FileText className="w-3 h-3 text-blue-400" />
                    <span>{notes.length} Notes</span>
                  </div>
                )}

                {snippets.length > 0 && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1C1C1F] border border-[#27272A]">
                    <Code className="w-3 h-3 text-emerald-400" />
                    <span>{snippets.length} Snippet{snippets.length > 1 ? 's' : ''}</span>
                  </div>
                )}

                {attachments.length > 0 && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1C1C1F] border border-[#27272A]">
                    <Paperclip className="w-3 h-3 text-amber-400" />
                    <span>{attachments.length} File{attachments.length > 1 ? 's' : ''}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Quick Action Buttons & Accordion Toggle */}
          <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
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

            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-8 h-8 rounded-full bg-[#1C1C1F] text-[#71717A] hover:text-white flex items-center justify-center transition-colors"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Expanded Content Area */}
      {isExpanded && (
        <div className="px-4 sm:px-5 pb-5 sm:pb-6 pt-2 border-t border-[#1C1C1F] space-y-4 sm:space-y-5 animate-fadeIn">
          {/* Full Date Line */}
          {fullDate && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#71717A] pt-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>{fullDate}</span>
            </div>
          )}

          {/* Description Segment with Show More / Show Less */}
          <div>
            {!log.description ? (
              <p className="text-xs text-[#71717A] italic">
                No description provided.
              </p>
            ) : (
              <div className="bg-[#18181B] border border-[#222226] p-3.5 rounded-2xl">
                <p className={`text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap ${!showFullDesc && isLongDesc ? 'line-clamp-2' : ''}`}>
                  {log.description}
                </p>
                {isLongDesc && (
                  <button
                    type="button"
                    onClick={() => setShowFullDesc(!showFullDesc)}
                    className="mt-2 text-[11px] font-bold text-white hover:underline flex items-center gap-1"
                  >
                    <span>{showFullDesc ? 'Show less' : 'Show more'}</span>
                    {showFullDesc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Short Notes Segment */}
          {notes.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <FileText className="w-3.5 h-3.5 text-zinc-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                  Short Notes ({notes.length})
                </span>
              </div>

              <div className="bg-[#18181B] border border-[#222226] rounded-2xl p-3 sm:p-4 space-y-2 overflow-hidden">
                {notes.map((note) => (
                  <div
                    key={note.id}
                    className="flex items-start gap-2.5 text-xs text-zinc-200 leading-relaxed min-w-0"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-500 mt-0.5 flex-shrink-0" />
                    <span className="select-text break-words [overflow-wrap:anywhere] min-w-0 flex-1">{note.content}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Code Snippets Segment with Show Code / Hide Code Toggle */}
          {snippets.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowCode(!showCode)}
                className="inline-flex items-center gap-2 text-xs font-bold text-white hover:text-zinc-200 transition-colors py-1 group"
              >
                <Code className="w-4 h-4 text-emerald-400" />
                <span>{showCode ? 'Hide Code ↑' : `Show Code (${snippets.length}) ↓`}</span>
              </button>

              {/* Live Interactive Monaco Compiler */}
              {showCode && (
                <div className="mt-3 space-y-4 -mx-1 sm:mx-0 animate-fadeIn">
                  {snippets.map((snippet) => (
                    <LTCodeSnippet
                      key={snippet.id}
                      snippet={snippet}
                      onUpdate={handleSnippetUpdate}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Attachments & Links Segment */}
          {attachments.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <Paperclip className="w-3.5 h-3.5 text-zinc-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                  Attachments ({attachments.length})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {attachments.map((att) => {
                  const targetUrl = att.file_url || att.link_url || '';
                  const fileName = att.file_name || targetUrl;
                  const isImg = isImageAttachment(att);
                  const isYT = att.attachment_type === 'YOUTUBE' || targetUrl.includes('youtube.com') || targetUrl.includes('youtu.be');

                  if (isImg) {
                    return (
                      <div
                        key={att.id}
                        onClick={() => setPreviewImage({ url: targetUrl, name: fileName })}
                        className="flex items-center justify-between p-2.5 rounded-2xl bg-[#18181B] hover:bg-[#202024] border border-[#222226] hover:border-zinc-500/40 transition-all cursor-pointer group shadow-sm"
                        title="Click to preview image full screen"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {/* Image Thumbnail */}
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#131315] border border-[#27272A] flex-shrink-0 relative group-hover:scale-105 transition-transform">
                            <img
                              src={targetUrl}
                              alt={fileName}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.style.display = 'none';
                                if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                            <div className="hidden w-full h-full items-center justify-center bg-[#1C1C1F] text-zinc-400">
                              <ImageIcon className="w-4 h-4" />
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white truncate group-hover:text-zinc-100 flex items-center gap-1.5">
                              <span>{fileName}</span>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                Image
                              </span>
                            </p>
                            <p className="text-[11px] text-[#71717A] truncate mt-0.5">
                              Click to preview full screen
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 flex-shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setPreviewImage({ url: targetUrl, name: fileName })}
                            className="p-1.5 rounded-xl hover:bg-[#27272A] text-zinc-400 hover:text-white transition-colors"
                            title="Preview image"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <a
                            href={targetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={fileName}
                            className="p-1.5 rounded-xl hover:bg-[#27272A] text-zinc-400 hover:text-white transition-colors"
                            title="Open full resolution"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </div>
                    );
                  }

                  // Non-image links/files
                  return (
                    <a
                      key={att.id}
                      href={targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-2.5 rounded-2xl bg-[#18181B] hover:bg-[#202024] border border-[#222226] hover:border-[#333338] transition-all group shadow-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#131315] border border-[#27272A] flex items-center justify-center flex-shrink-0">
                          {isYT ? (
                            <Video className="w-4 h-4 text-rose-500" />
                          ) : (
                            <LinkIcon className="w-4 h-4 text-emerald-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate group-hover:text-zinc-200">
                            {fileName}
                          </p>
                          <p className="text-[11px] text-[#71717A] truncate">
                            {targetUrl}
                          </p>
                        </div>
                      </div>

                      <ExternalLink className="w-3.5 h-3.5 text-[#71717A] group-hover:text-white transition-colors flex-shrink-0 ml-3" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Action Buttons (View / Edit Log & Delete) */}
          <div className="pt-3 border-t border-[#1E1E22] flex items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenEdit(log)}
              className="py-2 px-4 rounded-xl bg-[#1C1C1F] hover:bg-white hover:text-black text-white font-bold text-xs flex items-center gap-2 transition-all active:scale-95"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>View / Edit Log</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="py-2 px-3.5 rounded-xl hover:bg-rose-500/10 text-[#71717A] hover:text-rose-400 font-semibold text-xs flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div 
          className="absolute inset-0 bg-[#000000]/95 backdrop-blur-md rounded-2xl p-6 z-10 flex flex-col justify-center items-center text-center animate-fadeIn"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center mb-2">
            <Trash2 className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-bold text-white mb-1">Delete Day {log.day_number}?</h4>
          <p className="text-xs text-[#71717A] mb-4">
            This will permanently remove this day log, notes, and code snippets.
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
