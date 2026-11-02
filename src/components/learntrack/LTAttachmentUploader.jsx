import React, { useState } from 'react';
import { 
  FileText, 
  Image as ImageIcon, 
  Link as LinkIcon, 
  Video, 
  Upload, 
  Trash2, 
  ExternalLink, 
  Loader2, 
  Plus, 
  Check 
} from 'lucide-react';
import { uploadAttachmentFile, createAttachment, deleteAttachment } from '../../lib/learntrack';
import { extractYouTubeId } from '../../utils/youtube';

export default function LTAttachmentUploader({
  logId,
  attachments = [],
  onAttachmentsChange
}) {
  const [activeType, setActiveType] = useState('FILE'); // 'FILE' | 'LINK' | 'YOUTUBE'
  const [isUploading, setIsUploading] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);

  // File upload to InsForge Storage
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      setErrorMsg(null);

      const publicUrl = await uploadAttachmentFile(file);
      const isImg = file.type.startsWith('image/');
      const type = isImg ? 'IMAGE' : 'FILE';

      if (logId) {
        const created = await createAttachment({
          log_id: logId,
          attachment_type: type,
          file_name: file.name,
          file_url: publicUrl
        });
        onAttachmentsChange([...attachments, created]);
      } else {
        // Draft mode
        onAttachmentsChange([
          ...attachments,
          {
            id: `draft-${Date.now()}`,
            attachment_type: type,
            file_name: file.name,
            file_url: publicUrl
          }
        ]);
      }
    } catch (err) {
      console.error('File upload error:', err);
      setErrorMsg('Failed to upload file to storage');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  // Add Link
  const handleAddLink = async () => {
    if (!linkUrl.trim()) return;

    try {
      setErrorMsg(null);
      let formattedUrl = linkUrl.trim();
      if (!/^https?:\/\//i.test(formattedUrl)) {
        formattedUrl = `https://${formattedUrl}`;
      }

      const name = linkTitle.trim() || formattedUrl;

      if (logId) {
        const created = await createAttachment({
          log_id: logId,
          attachment_type: 'LINK',
          file_name: name,
          link_url: formattedUrl
        });
        onAttachmentsChange([...attachments, created]);
      } else {
        onAttachmentsChange([
          ...attachments,
          {
            id: `draft-${Date.now()}`,
            attachment_type: 'LINK',
            file_name: name,
            link_url: formattedUrl
          }
        ]);
      }

      setLinkTitle('');
      setLinkUrl('');
    } catch (err) {
      setErrorMsg('Failed to add link');
    }
  };

  // Add YouTube Video
  const handleAddYouTube = async () => {
    if (!youtubeUrl.trim()) return;

    try {
      setErrorMsg(null);
      const url = youtubeUrl.trim();
      const videoId = extractYouTubeId(url);

      if (!videoId) {
        setErrorMsg('Invalid YouTube URL. Please provide a valid YouTube link.');
        return;
      }

      if (logId) {
        const created = await createAttachment({
          log_id: logId,
          attachment_type: 'YOUTUBE',
          file_name: `YouTube: ${videoId}`,
          link_url: url
        });
        onAttachmentsChange([...attachments, created]);
      } else {
        onAttachmentsChange([
          ...attachments,
          {
            id: `draft-${Date.now()}`,
            attachment_type: 'YOUTUBE',
            file_name: `YouTube: ${videoId}`,
            link_url: url
          }
        ]);
      }

      setYoutubeUrl('');
    } catch (err) {
      setErrorMsg('Failed to add YouTube reference');
    }
  };

  // Delete Attachment
  const handleDelete = async (attId) => {
    try {
      if (logId && !String(attId).startsWith('draft-')) {
        await deleteAttachment(attId);
      }
      onAttachmentsChange(attachments.filter(a => a.id !== attId));
    } catch (err) {
      console.error('Failed to delete attachment:', err);
    }
  };

  return (
    <div className="space-y-4">
      {/* Type Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-[#18181B] border border-[#27272A] rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setActiveType('FILE')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeType === 'FILE'
              ? 'bg-white text-black font-bold shadow-sm'
              : 'text-[#71717A] hover:text-white'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>File / Image</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveType('LINK')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeType === 'LINK'
              ? 'bg-white text-black font-bold shadow-sm'
              : 'text-[#71717A] hover:text-white'
          }`}
        >
          <LinkIcon className="w-3.5 h-3.5" />
          <span>Web Link</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveType('YOUTUBE')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            activeType === 'YOUTUBE'
              ? 'bg-white text-black font-bold shadow-sm'
              : 'text-[#71717A] hover:text-white'
          }`}
        >
          <Video className="w-3.5 h-3.5 text-rose-500" />
          <span>YouTube</span>
        </button>
      </div>

      {errorMsg && (
        <p className="text-xs text-rose-400 font-medium">{errorMsg}</p>
      )}

      {/* Input panel depending on activeType */}
      {activeType === 'FILE' && (
        <div className="relative border-2 border-dashed border-[#27272A] hover:border-[#3F3F46] rounded-2xl p-6 text-center transition-colors bg-[#131315]">
          <input
            type="file"
            onChange={handleFileUpload}
            disabled={isUploading}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
          <div className="flex flex-col items-center justify-center gap-2">
            {isUploading ? (
              <Loader2 className="w-6 h-6 text-white animate-spin" />
            ) : (
              <div className="w-10 h-10 rounded-2xl bg-[#1C1C1F] border border-[#27272A] flex items-center justify-center text-zinc-300">
                <Upload className="w-5 h-5" />
              </div>
            )}
            <div>
              <p className="text-xs font-bold text-white">
                {isUploading ? 'Uploading to InsForge Storage...' : 'Click or drop file to upload'}
              </p>
              <p className="text-[11px] text-[#71717A]">
                Supports images, documents, PDFs up to 10MB
              </p>
            </div>
          </div>
        </div>
      )}

      {activeType === 'LINK' && (
        <div className="space-y-2 bg-[#131315] p-3 rounded-2xl border border-[#222226]">
          <input
            type="text"
            placeholder="e.g. Documentation"
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            className="w-full px-3 py-2 bg-[#1C1C1F] border border-[#27272A] rounded-xl text-xs text-white focus:outline-none focus:border-white/50"
          />
          <div className="flex items-center gap-2">
            <input
              type="url"
              placeholder="e.g. https://github.com"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="flex-1 px-3 py-2 bg-[#1C1C1F] border border-[#27272A] rounded-xl text-xs text-white focus:outline-none focus:border-white/50"
            />
            <button
              type="button"
              onClick={handleAddLink}
              disabled={!linkUrl.trim()}
              className="px-3.5 py-2 rounded-xl bg-white text-black hover:bg-zinc-200 font-bold text-xs disabled:opacity-40 transition-all flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>
      )}

      {activeType === 'YOUTUBE' && (
        <div className="flex items-center gap-2 bg-[#131315] p-3 rounded-2xl border border-[#222226]">
          <input
            type="url"
            placeholder="e.g. https://youtu.be/..."
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            className="flex-1 px-3 py-2 bg-[#1C1C1F] border border-[#27272A] rounded-xl text-xs text-white focus:outline-none focus:border-white/50"
          />
          <button
            type="button"
            onClick={handleAddYouTube}
            disabled={!youtubeUrl.trim()}
            className="px-3.5 py-2 rounded-xl bg-white text-black hover:bg-zinc-200 font-bold text-xs disabled:opacity-40 transition-all flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Attach
          </button>
        </div>
      )}

      {/* Attachment List */}
      {attachments.length > 0 && (
        <div className="space-y-2 pt-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A] block">
            Attached Resources ({attachments.length})
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {attachments.map((att) => {
              const isImage = att.attachment_type === 'IMAGE';
              const isYT = att.attachment_type === 'YOUTUBE';
              const isLink = att.attachment_type === 'LINK';
              const targetUrl = att.file_url || att.link_url;

              return (
                <div
                  key={att.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#1C1C1F] border border-[#27272A] hover:border-[#3F3F46] transition-all group"
                >
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 min-w-0 flex-1 hover:underline"
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#131315] flex items-center justify-center flex-shrink-0">
                      {isImage && <ImageIcon className="w-3.5 h-3.5 text-blue-400" />}
                      {isYT && <Video className="w-3.5 h-3.5 text-rose-500" />}
                      {isLink && <LinkIcon className="w-3.5 h-3.5 text-emerald-400" />}
                      {!isImage && !isYT && !isLink && <FileText className="w-3.5 h-3.5 text-amber-400" />}
                    </div>
                    <span className="text-xs text-white font-medium truncate">
                      {att.file_name || 'Attachment'}
                    </span>
                    <ExternalLink className="w-3 h-3 text-[#71717A] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDelete(att.id)}
                    className="p-1.5 rounded-lg text-[#71717A] hover:text-rose-400 hover:bg-rose-500/10 transition-colors ml-2"
                    title="Remove attachment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
