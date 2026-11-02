import React, { useState } from 'react';
import { 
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
  ChevronDown,
  ChevronUp,
  Lock,
  Code
} from 'lucide-react';
import { getYouTubeThumbnail, getYouTubeAppUrl } from '../utils/youtube';
import LikeButton from './LikeButton';
import LearningFlowNotes from './LearningFlowNotes';
import TrainerCodeSnippets from './TrainerCodeSnippets';
import { toggleVideoReferenceLike } from '../lib/insforge';

export default function TopicCard({ 
  topic, 
  subject, 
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
  const [selectedVideoIndex, setSelectedVideoIndex] = useState(0);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [showFlowNotes, setShowFlowNotes] = useState(false);
  const [showCodeSnippets, setShowCodeSnippets] = useState(() => Boolean(topic.code_snippets_enabled));
  const [showMenu, setShowMenu] = useState(false);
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
    
    setLikedMap(prev => ({ ...prev, [refId]: !isCurrentlyLiked }));
    try {
      await toggleVideoReferenceLike(refId, isCurrentlyLiked);
    } catch (err) {
      console.error('Failed to toggle like:', err);
      setLikedMap(prev => ({ ...prev, [refId]: isCurrentlyLiked }));
    }
  };

  const isCurrentRefLiked = currentRef 
    ? (likedMap[currentRef.id] !== undefined ? likedMap[currentRef.id] : Boolean(currentRef.is_liked || currentRef.priority === 'liked'))
    : false;

  const videoId = currentRef?.youtube_video_id;
  const thumbnailUrl = videoId ? getYouTubeThumbnail(videoId, 'mq') : null;
  const flowNotesCount = (topic.learning_flow || []).length;
  const snippetsCount = (topic.code_snippets || []).length;

  return (
    <div className="bg-[#131315] rounded-3xl p-5 border border-[#1E1E22] hover:border-[#2C2C32] transition-all flex flex-col justify-between h-full">
      
      {/* Top Meta, Title & Description */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-semibold tracking-[0.14em] text-[#71717A] uppercase truncate">
              {subject?.name || 'TECHNOLOGY'} • TOPIC
            </span>
            {isSecureNotesLocked && flowNotesCount > 0 && (
              <button
                type="button"
                onClick={onPromptUnlock}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[10px] font-bold text-amber-400 whitespace-nowrap cursor-pointer transition-all active:scale-95 shadow-sm flex-shrink-0"
                title="Notes Locked • Tap to unlock with Face ID or PIN"
              >
                <Lock className="w-2.5 h-2.5 text-amber-400 stroke-[2.5]" />
                <span>Notes Locked</span>
              </button>
            )}
          </div>

          {/* Reorder + More options */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {/* Move Up / Down buttons */}
            {(onMoveUp || onMoveDown) && (
              <>
                <button
                  type="button"
                  onClick={onMoveUp}
                  disabled={isFirst || !onMoveUp}
                  className="w-7 h-7 rounded-xl bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#71717A] hover:text-white transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                  title="Move Up"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onMoveDown}
                  disabled={isLast || !onMoveDown}
                  className="w-7 h-7 rounded-xl bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#71717A] hover:text-white transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                  title="Move Down"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            {/* More options menu */}
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="w-8 h-8 rounded-full bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#71717A] hover:text-white transition-colors"
              >
                <MoreVertical className="w-3.5 h-3.5" />
              </button>
              {showMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                <div className="absolute right-0 top-full mt-1 w-36 bg-[#18181B] border border-[#2E2E33] rounded-2xl shadow-2xl z-20 py-1 text-xs overflow-hidden">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onQuickAddVideo && onQuickAddVideo(topic);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-[#222226] text-left font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Video</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onEditTopic(topic);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-white hover:bg-[#222226] text-left font-medium"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Topic</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      onDeleteTopic(topic.id);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-rose-400 hover:bg-[#222226] text-left font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </>
            )}
          </div>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-base sm:text-lg font-bold text-white tracking-tight leading-snug mb-1 line-clamp-2">
          {topic.title}
        </h3>

        {/* Summary Description */}
        {topic.description && (
          <p className="text-xs text-[#8E8E93] leading-relaxed mb-3 line-clamp-2">
            {topic.description}
          </p>
        )}

        {/* Multiple Video Selector Pills */}
        {references.length > 0 && (
          <div className="flex items-center gap-1.5 mb-3 overflow-x-auto no-scrollbar">
            {references.map((ref, idx) => {
              const isSelected = selectedVideoIndex === idx || (!references[selectedVideoIndex] && idx === 0);
              const isRefLiked = likedMap[ref.id] !== undefined 
                ? likedMap[ref.id] 
                : Boolean(ref.is_liked || ref.priority === 'liked');

              return (
                <button
                  key={ref.id || idx}
                  onClick={() => setSelectedVideoIndex(idx)}
                  className={`px-3 py-1.5 rounded-full text-xs transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-white text-black font-bold shadow-sm'
                      : 'bg-[#1C1C1F] text-[#8E8E93] font-medium hover:text-white border border-[#27272A]'
                  }`}
                >
                  <span>Recording {idx + 1}</span>
                  {isRefLiked && (
                    <Heart className={`w-3 h-3 ${isSelected ? 'fill-black text-black' : 'fill-rose-500 text-rose-500'}`} />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Hero Video & Recording Details */}
        {currentRef ? (
          <div className="space-y-3">
            {/* Video Thumbnail */}
            {thumbnailUrl ? (
              <div 
                onClick={() => onPlayVideo({ topic, ref: currentRef })}
                className="group relative aspect-video w-full rounded-2xl overflow-hidden bg-black cursor-pointer border border-[#222226] hover:border-[#333338] transition-all shadow-md"
              >
                <img
                  src={thumbnailUrl}
                  alt={topic.title}
                  className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                
                {/* Center Play Button: Solid White Circle with Black Arrow */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                    <Play className="w-4 h-4 fill-black stroke-black ml-0.5" />
                  </div>
                </div>

                <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-black/90 text-white border border-[#333338] flex items-center gap-1.5">
                  <span>Recording {selectedVideoIndex + 1}</span>
                </div>
              </div>
            ) : null}

            {/* Recording Info Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-[#1C1C1F] border border-[#26262A]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#242428] border border-[#333338] flex items-center justify-center text-white flex-shrink-0">
                  <Video className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-white truncate">
                    Recording #{selectedVideoIndex + 1}
                  </h4>
                  <p className="text-[10px] text-[#71717A] truncate">
                    Reference Video
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#26262A]/80 w-full sm:w-auto justify-between sm:justify-end min-w-0 flex-shrink-0">
                {currentRef.timestamp_hint && (
                  <div className="inline-flex items-center gap-1 text-[10px] font-medium text-white bg-[#27272A] px-2.5 py-1 rounded-full min-w-0 max-w-[180px] sm:max-w-none flex-shrink">
                    <Clock className="w-3 h-3 text-[#A1A1AA] flex-shrink-0" />
                    <span className="truncate">{currentRef.timestamp_hint}</span>
                  </div>
                )}
                <LikeButton 
                  isLiked={isCurrentRefLiked} 
                  onToggle={() => handleToggleLike(currentRef.id)} 
                  compact={true}
                  className="flex-shrink-0"
                />
              </div>
            </div>

            {/* Action Row */}
            <div className="flex items-center gap-2 pt-1">
              {/* Watch Now White Pill Button */}
              <button
                type="button"
                onClick={() => onPlayVideo({ topic, ref: currentRef })}
                className="btn-white flex-1 py-2 px-3 text-xs flex items-center justify-center gap-2 shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-black stroke-black" />
                <span>Watch</span>
              </button>

              {/* Open in YouTube App */}
              <a
                href={getYouTubeAppUrl(currentRef.youtube_video_id, currentRef.youtube_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#1C1C1F] border border-[#27272A] flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors flex-shrink-0"
                title="Open in YouTube App"
              >
                <ExternalLink className="w-3.5 h-3.5 stroke-[1.8]" />
              </a>

              {/* Copy Link */}
              <button
                type="button"
                onClick={() => handleCopy(currentRef.youtube_url, selectedVideoIndex)}
                className="w-9 h-9 rounded-full bg-[#1C1C1F] border border-[#27272A] flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors flex-shrink-0"
                title="Copy Video Link"
              >
                {copiedIndex === selectedVideoIndex ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 stroke-[1.8]" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="py-6 px-4 rounded-2xl border border-dashed border-[#27272A] text-center bg-[#18181B]/50">
            <Video className="w-7 h-7 text-[#52525B] mx-auto mb-1.5" />
            <p className="text-xs text-[#71717A] mb-2">
              No reference recording added yet.
            </p>
            <button
              onClick={() => onEditTopic(topic)}
              className="text-xs font-bold text-white hover:underline"
            >
              + Add video reference
            </button>
          </div>
        )}
      </div>

      {/* Class Prep & Flow Notes (Collapsible at bottom - completely hidden when notes are locked) */}
      {!isSecureNotesLocked && (
        <div className="mt-4 pt-3 border-t border-[#1C1C1E]">
          <button
            type="button"
            onClick={() => setShowFlowNotes(!showFlowNotes)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#18181B] hover:bg-[#222226] border border-[#27272A] text-xs font-semibold text-[#A1A1AA] hover:text-white transition-all"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Class Flow Notes ({flowNotesCount})</span>
            </div>
            {showFlowNotes ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#A1A1AA]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA]" />
            )}
          </button>

          {showFlowNotes && (
            <div className="mt-2.5 max-h-64 overflow-y-auto no-scrollbar">
              <LearningFlowNotes
                topicId={topic.id}
                learningFlow={topic.learning_flow || []}
                onUpdateFlow={onUpdateFlow}
                isSecureNotesLocked={false}
                onPromptUnlock={onPromptUnlock}
              />
            </div>
          )}
        </div>
      )}

      {/* Interactive Code Snippets (Collapsible at bottom) */}
      <div className="mt-3 pt-3 border-t border-[#1C1C1E]">
        <button
          type="button"
          onClick={() => setShowCodeSnippets(!showCodeSnippets)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#18181B] hover:bg-[#222226] border border-[#27272A] text-xs font-semibold text-[#A1A1AA] hover:text-white transition-all"
        >
          <div className="flex items-center gap-2">
            <Code className="w-3.5 h-3.5 text-emerald-400" />
            <span>Interactive Code ({topic.code_snippets_enabled ? snippetsCount : 'Off'})</span>
          </div>
          {showCodeSnippets ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#A1A1AA]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA]" />
          )}
        </button>

        {showCodeSnippets && (
          <div className="mt-2.5 animate-fadeIn">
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

    </div>
  );
}
