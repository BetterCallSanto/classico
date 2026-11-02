import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Video, Heart } from 'lucide-react';
import { extractYouTubeId, getYouTubeThumbnail } from '../utils/youtube';
import { addVideoReference } from '../lib/insforge';

export default function QuickAddVideoModal({
  isOpen,
  onClose,
  topic,
  onAdded
}) {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [timestampHint, setTimestampHint] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setYoutubeUrl('');
      setTimestampHint('');
      setIsLiked(false);
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen || !topic) return null;

  const videoId = extractYouTubeId(youtubeUrl);
  const thumb = videoId ? getYouTubeThumbnail(videoId, 'mq') : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!youtubeUrl.trim()) {
      setErrorMsg('Please enter a YouTube video URL.');
      return;
    }
    if (!videoId) {
      setErrorMsg('Please enter a valid YouTube video URL.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');

      const newRef = await addVideoReference({
        topic_id: topic.id,
        youtube_url: youtubeUrl.trim(),
        trainer_id: null,
        timestamp_hint: timestampHint?.trim() || null,
        is_liked: isLiked
      });

      if (onAdded) {
        onAdded(topic.id, newRef);
      }
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to add video reference.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fadeIn">
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      <div className="w-full max-w-lg bg-[#131315] border border-[#26262A] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-slideUp">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1E1E22]">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Video className="w-4 h-4 text-white" />
              <span>Add Video Reference</span>
            </h2>
            <p className="text-xs text-[#71717A] truncate max-w-sm mt-0.5">
              Topic: <span className="text-zinc-300 font-medium">{topic.title}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1C1C1F] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* YouTube URL */}
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
              YouTube Video URL *
            </label>
            <input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              required
              autoFocus
              className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs sm:text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-white transition-colors"
            />
          </div>

          {/* Thumbnail Preview if Valid */}
          {thumb && (
            <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#18181B] border border-[#27272A]">
              <img src={thumb} alt="Preview" className="w-16 aspect-video rounded-xl object-cover bg-black flex-shrink-0" />
              <div className="text-xs min-w-0">
                <p className="text-white font-bold flex items-center gap-1 truncate">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span>Valid YouTube Recording</span>
                </p>
                <p className="text-[#71717A] text-[10px] font-mono truncate">ID: {videoId}</p>
              </div>
            </div>
          )}

          {/* Timestamp Hint & Like Button */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                Timestamp Hint (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 05:30 - 24:00 (Key concept duration)"
                value={timestampHint}
                onChange={(e) => setTimestampHint(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-white transition-colors"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                Bookmark / Like
              </label>
              <button
                type="button"
                onClick={() => setIsLiked(!isLiked)}
                className={`w-full py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
                  isLiked
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400 shadow-sm'
                    : 'bg-[#1C1C1F] border-[#27272A] text-[#8E8E93] hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 transition-transform ${
                  isLiked ? 'fill-rose-500 text-rose-500 scale-110' : 'text-[#71717A]'
                }`} />
                <span>{isLiked ? 'Liked' : 'Like'}</span>
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-white w-full py-3 rounded-full text-xs font-bold tracking-tight shadow-lg transition-transform active:scale-98 disabled:opacity-50"
            >
              {isSubmitting ? 'Adding Video...' : 'ADD REFERENCE VIDEO'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
