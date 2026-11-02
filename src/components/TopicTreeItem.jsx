import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Play,
  ExternalLink,
  Copy,
  Check,
  Clock,
  MoreVertical,
  Edit3,
  Trash2,
  Video,
  Sparkles,
  Heart,
  Plus,
  Lock,
  Code
} from 'lucide-react';
import { getYouTubeThumbnail, getYouTubeAppUrl } from '../utils/youtube';
import LikeButton from './LikeButton';
import LearningFlowNotes from './LearningFlowNotes';
import TrainerCodeSnippets from './TrainerCodeSnippets';
import { toggleVideoReferenceLike } from '../lib/insforge';

export default function TopicTreeItem({
  topic,
  index = 0,
  subject,
  isExpanded: propIsExpanded,
  onToggleExpand,
  isExpandedDefault = false,
  onPlayVideo,
  onEditTopic,
  onDeleteTopic,
  onQuickAddVideo,
  onUpdateFlow,
  onUpdateCodeSnippets,
  isSecureNotesLocked = false,
  onPromptUnlock,
  onMoveUp,
  onMoveDown,
  isFirst = false,
  isLast = false
}) {
  const [localExpanded, setLocalExpanded] = useState(isExpandedDefault);
  const isExpanded = propIsExpanded !== undefined ? propIsExpanded : localExpanded;

  const handleToggle = () => {
    if (onToggleExpand) {
      onToggleExpand();
    } else {
      setLocalExpanded(!localExpanded);
    }
  };
  const [selectedVideoIndex, setSelectedVideoIndex] = useState(0);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [likedMap, setLikedMap] = useState({});

  const references = topic.video_references || [];
  const currentRef = references[selectedVideoIndex] || references[0];
  const currentTrainer = currentRef?.trainers;

  const handleCopy = (url, idx) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleToggleLike = async (refId) => {
    if (!refId) return;
    const isCurrentlyLiked = likedMap[refId] !== undefined
      ? likedMap[refId]
      : Boolean(currentRef?.is_liked || currentRef?.priority === 'liked');

    // Optimistic UI update
    setLikedMap(prev => ({ ...prev, [refId]: !isCurrentlyLiked }));
    try {
      await toggleVideoReferenceLike(refId, isCurrentlyLiked);
    } catch (err) {
      console.error('Failed to toggle like:', err);
      // Revert on error
      setLikedMap(prev => ({ ...prev, [refId]: isCurrentlyLiked }));
    }
  };

  const isCurrentRefLiked = currentRef
    ? (likedMap[currentRef.id] !== undefined ? likedMap[currentRef.id] : Boolean(currentRef.is_liked || currentRef.priority === 'liked'))
    : false;

  const hasAnyLikedVideo = references.some(r =>
    likedMap[r.id] !== undefined ? likedMap[r.id] : Boolean(r.is_liked || r.priority === 'liked')
  );

  const videoId = currentRef?.youtube_video_id;
  const thumbnailUrl = videoId ? getYouTubeThumbnail(videoId, 'mq') : null;
  const learningPoints = topic.learning_flow || [];

  return (
    <div
      id={`topic-${topic.id}`}
      className={`rounded-3xl border transition-all duration-300 overflow-hidden ${isExpanded
          ? 'bg-[#131315] border-[#2A2A30] shadow-2xl ring-1 ring-white/10'
          : 'bg-[#131315]/80 border-[#1E1E22] hover:border-[#2C2C32]'
        }`}
    >

      {/* ========================================================================= */}
      {/* COLLAPSIBLE TREE HEADER (Always Visible) */}
      {/* ========================================================================= */}
      <div
        onClick={handleToggle}
        className="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer select-none group"
      >
        <div className="flex items-center gap-3 min-w-0">
          {/* Chevron indicator rotating smoothly */}
          <div className={`w-8 h-8 rounded-full bg-[#1C1C1F] border border-[#27272A] flex items-center justify-center text-[#8E8E93] group-hover:text-white group-hover:border-white transition-transform duration-300 flex-shrink-0 ${isExpanded ? 'rotate-90 bg-white text-black' : ''
            }`}>
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </div>

          {/* Index badge */}
          <span className="text-[11px] font-mono font-bold text-[#71717A] bg-[#1C1C1F] px-2 py-0.5 rounded-md hidden xs:inline-block">
            {String(index + 1).padStart(2, '0')}
          </span>

          {/* Topic Title & Subtitle */}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight truncate group-hover:text-zinc-100">
                {topic.title}
              </h3>
            </div>
            {topic.description && (
              <p className="text-xs text-[#71717A] truncate max-w-xs sm:max-w-md mt-0.5">
                {topic.description}
              </p>
            )}
          </div>
        </div>

        {/* Collapsed State Meta Badges */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Video count badge */}
          <span className="text-[10px] font-bold text-[#A1A1AA] bg-[#1C1C1F] px-2.5 py-1 rounded-full border border-[#27272A] whitespace-nowrap">
            {references.length} {references.length === 1 ? 'recording' : 'recordings'}
          </span>

          {/* Prep points count & Notes Locked badge */}
          {learningPoints.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                if (isSecureNotesLocked) {
                  e.stopPropagation();
                  onPromptUnlock();
                }
              }}
              className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap transition-all shadow-sm ${isSecureNotesLocked
                  ? 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 cursor-pointer active:scale-95'
                  : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20 cursor-default'
                }`}
              title={isSecureNotesLocked ? "Notes Locked • Tap to unlock with Face ID or PIN" : `${learningPoints.length} prep points`}
            >
              {isSecureNotesLocked ? (
                <>
                  <Lock className="w-2.5 h-2.5 text-amber-400 stroke-[2.5]" />
                  <span>Notes Locked</span>
                </>
              ) : (
                `${learningPoints.length} prep points`
              )}
            </button>
          )}

          {/* Code Snippets Count Badge */}
          {(topic.code_snippets_enabled || (topic.code_snippets || []).length > 0) && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 whitespace-nowrap">
              <Code className="w-3 h-3 text-emerald-400" />
              <span>{(topic.code_snippets || []).length} code</span>
            </span>
          )}

          {/* Liked Indicator */}
          {hasAnyLikedVideo && (
            <div className="hidden xs:flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold">
              <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
              <span>Liked</span>
            </div>
          )}

          {/* Move Up / Down reorder buttons */}
          {(onMoveUp || onMoveDown) && (
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onMoveUp && onMoveUp(); }}
                disabled={isFirst || !onMoveUp}
                className="p-1.5 rounded-xl bg-[#1C1C1F] text-[#8E8E93] hover:text-white border border-[#27272A] hover:border-zinc-500 transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                title="Move Up"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onMoveDown && onMoveDown(); }}
                disabled={isLast || !onMoveDown}
                className="p-1.5 rounded-xl bg-[#1C1C1F] text-[#8E8E93] hover:text-white border border-[#27272A] hover:border-zinc-500 transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                title="Move Down"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* EXPANDED TREE BODY */}
      {/* ========================================================================= */}
      {isExpanded && (
        <div className="px-2.5 sm:px-6 pb-6 pt-3 border-t border-[#1E1E22] space-y-3.5 animate-fadeIn">

          {/* Header Row: Title & Action Buttons (+ Add Video, Edit, Delete) - No empty gap */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] uppercase font-bold text-[#71717A] tracking-wider">
              Reference Recordings ({references.length})
            </span>

            {/* Actions: + Add Video, Edit Topic, Delete Topic */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => onQuickAddVideo && onQuickAddVideo(topic)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-black hover:bg-zinc-200 text-xs font-bold transition-all shadow-sm active:scale-95"
                title="Add New Video Reference"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden xs:inline">Add Video</span>
              </button>

              <button
                type="button"
                onClick={() => onEditTopic(topic)}
                className="p-1.5 rounded-xl bg-[#1C1C1F] text-[#8E8E93] hover:text-white border border-[#27272A] hover:border-zinc-500 transition-colors"
                title="Edit Topic"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onDeleteTopic(topic.id)}
                className="p-1.5 rounded-xl bg-[#1C1C1F] text-rose-400 hover:text-rose-300 border border-[#27272A] hover:border-rose-500/30 transition-colors"
                title="Delete Topic"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Multiple Video References Selector Pills with Instagram Heart Likes */}
          {references.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                {references.map((ref, idx) => {
                  const isSelected = (selectedVideoIndex === idx) || (!references[selectedVideoIndex] && idx === 0);
                  const isRefLiked = likedMap[ref.id] !== undefined
                    ? likedMap[ref.id]
                    : Boolean(ref.is_liked || ref.priority === 'liked');

                  return (
                    <button
                      key={ref.id || idx}
                      type="button"
                      onClick={() => setSelectedVideoIndex(idx)}
                      className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap flex items-center gap-2 ${isSelected
                          ? 'bg-white text-black font-bold shadow-md'
                          : 'bg-[#1C1C1F] text-[#8E8E93] font-medium hover:text-white border border-[#27272A]'
                        }`}
                    >
                      <span>Recording {idx + 1}</span>
                      {isRefLiked && (
                        <Heart className={`w-3.5 h-3.5 ${isSelected ? 'fill-black text-black' : 'fill-rose-500 text-rose-500'
                          }`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Active Reference Details Grid (Video + Trainer) */}
          {currentRef ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 rounded-2xl bg-[#161619] border border-[#222226]">

              {/* Left / Thumbnail (5 cols on desktop) */}
              <div className="lg:col-span-5 space-y-3">
                {thumbnailUrl ? (
                  <div
                    onClick={() => onPlayVideo({ topic, ref: currentRef, trainer: currentTrainer })}
                    className="group relative aspect-video w-full rounded-2xl overflow-hidden bg-black cursor-pointer border border-[#27272A] hover:border-white transition-all shadow-xl"
                  >
                    <img
                      src={thumbnailUrl}
                      alt={topic.title}
                      className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                    {/* White Play Button */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-black stroke-black ml-0.5" />
                      </div>
                    </div>

                    <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-black/90 text-white border border-[#333338] flex items-center gap-1.5">
                      <span>Recording {selectedVideoIndex + 1}</span>
                    </div>
                  </div>
                ) : null}

                {/* Buttons */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => onPlayVideo({ topic, ref: currentRef })}
                    className="btn-white flex-1 min-w-0 py-2.5 px-3 sm:px-4 text-xs flex items-center justify-center gap-1.5 sm:gap-2 flex-shrink"
                  >
                    <Play className="w-3.5 h-3.5 fill-black stroke-black flex-shrink-0" />
                    <span className="truncate">Watch</span>
                  </button>

                  <a
                    href={getYouTubeAppUrl(currentRef.youtube_video_id, currentRef.youtube_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1C1C1F] border border-[#27272A] flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors flex-shrink-0"
                    title="Open in YouTube App"
                  >
                    <ExternalLink className="w-4 h-4 stroke-[1.8] flex-shrink-0" />
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(currentRef.youtube_url, selectedVideoIndex)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1C1C1F] border border-[#27272A] flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors flex-shrink-0"
                    title="Copy Video Link"
                  >
                    {copiedIndex === selectedVideoIndex ? (
                      <Check className="w-4 h-4 text-emerald-400 stroke-[2.5] flex-shrink-0" />
                    ) : (
                      <Copy className="w-4 h-4 stroke-[1.8] flex-shrink-0" />
                    )}
                  </button>

                  <LikeButton
                    isLiked={isCurrentRefLiked}
                    onToggle={() => handleToggleLike(currentRef.id)}
                    compact={true}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1C1C1F] border border-[#27272A] flex items-center justify-center text-[#A1A1AA] hover:text-rose-400 transition-colors flex-shrink-0"
                  />
                </div>
              </div>

              {/* Right / Recording Meta & Timestamp (7 cols on desktop) */}
              <div className="lg:col-span-7 space-y-3 flex flex-col justify-between">

                {/* Recording Detail Box */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#1C1C1F] border border-[#27272A]">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-2xl bg-[#242428] border border-[#2E2E33] flex items-center justify-center text-white flex-shrink-0">
                      <Video className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] text-[#71717A] uppercase font-semibold block tracking-wider">Video Reference</span>
                      <h4 className="text-sm font-bold text-white truncate">Recording #{selectedVideoIndex + 1}</h4>
                      <p className="text-[11px] text-[#8E8E93] truncate">{topic.title}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#27272A]/80 w-full sm:w-auto justify-between sm:justify-end min-w-0 flex-shrink-0">
                    {currentRef.timestamp_hint && (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#27272A] px-2.5 sm:px-3 py-1.5 rounded-full min-w-0 max-w-[200px] sm:max-w-none flex-shrink">
                        <Clock className="w-3.5 h-3.5 text-[#A1A1AA] flex-shrink-0" />
                        <span className="truncate">{currentRef.timestamp_hint}</span>
                      </div>
                    )}
                    <LikeButton
                      isLiked={isCurrentRefLiked}
                      onToggle={() => handleToggleLike(currentRef.id)}
                      className="flex-shrink-0"
                    />
                  </div>
                </div>

                {/* Subtitle / Context note if exists */}
                {topic.description && (
                  <div
                    onClick={isSecureNotesLocked ? onPromptUnlock : undefined}
                    className={`p-3 rounded-2xl bg-[#1C1C1F]/60 border border-[#27272A]/80 text-xs transition-all ${isSecureNotesLocked
                        ? 'filter blur-sm opacity-40 select-none cursor-pointer hover:border-amber-500/40'
                        : 'text-[#A1A1AA]'
                      }`}
                  >
                    <span className="text-[#71717A] font-semibold text-[10px] uppercase block mb-0.5">Topic Details:</span>
                    {topic.description}
                  </div>
                )}

              </div>

            </div>
          ) : (
            <div className="py-6 px-4 rounded-2xl border border-dashed border-[#27272A] text-center bg-[#18181B]/50">
              <Video className="w-6 h-6 text-[#52525B] mx-auto mb-1.5" />
              <p className="text-xs text-[#71717A] mb-2">No reference recordings added yet.</p>
              <button
                type="button"
                onClick={() => onEditTopic(topic)}
                className="text-xs font-bold text-white hover:underline"
              >
                + Add video reference
              </button>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TRAINER'S CLASS FLOW & PREPARATION NOTES (Completely hidden when notes are locked) */}
          {/* ========================================================================= */}
          {!isSecureNotesLocked && (
            <LearningFlowNotes
              topicId={topic.id}
              learningFlow={learningPoints}
              onUpdateFlow={onUpdateFlow}
              isSecureNotesLocked={false}
              onPromptUnlock={onPromptUnlock}
            />
          )}

          {/* ========================================================================= */}
          {/* TRAINER'S INTERACTIVE CODE SNIPPETS (Monaco Editor & Multi-language Runner) */}
          {/* ========================================================================= */}
          <TrainerCodeSnippets
            topicId={topic.id}
            codeSnippetsEnabled={Boolean(topic.code_snippets_enabled)}
            codeSnippets={topic.code_snippets || []}
            onUpdateSnippets={onUpdateCodeSnippets}
            isSecureNotesLocked={isSecureNotesLocked}
            onPromptUnlock={onPromptUnlock}
          />

        </div>
      )}

    </div>
  );
}
