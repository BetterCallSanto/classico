import React, { useState } from 'react';
import { Heart } from 'lucide-react';

export default function LikeButton({ 
  isLiked = false, 
  onToggle, 
  compact = false,
  interactive = true,
  className = '' 
}) {
  const [animating, setAnimating] = useState(false);

  const handleClick = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    setAnimating(true);
    setTimeout(() => setAnimating(false), 300);
    if (onToggle) {
      onToggle();
    }
  };

  const baseStyle = compact
    ? 'inline-flex items-center justify-center rounded-full hover:bg-white/5'
    : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1C1C1F] border border-[#27272A] hover:border-[#38383E]';

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!interactive}
      title={isLiked ? 'Liked recording' : 'Like recording'}
      className={`group transition-all select-none flex-shrink-0 ${
        interactive ? 'cursor-pointer active:scale-95' : 'cursor-default'
      } ${baseStyle} ${className}`}
    >
      <Heart
        className={`w-3.5 h-3.5 flex-shrink-0 transition-all duration-300 ${
          animating ? 'scale-125' : 'scale-100'
        } ${
          isLiked
            ? 'fill-rose-500 text-rose-500 filter drop-shadow-[0_0_6px_rgba(244,63,94,0.5)]'
            : 'text-[#71717A] group-hover:text-rose-400 stroke-[1.8]'
        }`}
      />
      {!compact && (
        <span className={`text-[10px] font-bold tracking-tight whitespace-nowrap flex-shrink-0 transition-colors ${
          isLiked ? 'text-rose-400' : 'text-[#8E8E93] group-hover:text-white'
        }`}>
          {isLiked ? 'Liked' : 'Like'}
        </span>
      )}
    </button>
  );
}
