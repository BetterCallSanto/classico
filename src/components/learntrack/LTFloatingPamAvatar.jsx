import React, { useState } from 'react';
import { createPortal } from 'react-dom';

export default function LTFloatingPamAvatar({
  journeyName = 'Revision',
  onClick
}) {
  const [isHovered, setIsHovered] = useState(false);

  const content = (
    <div
      className="fixed bottom-24 sm:bottom-8 right-5 sm:right-8 z-40 flex items-center gap-3 group select-none pointer-events-auto"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Floating Tooltip Pill (Desktop only - appears to the left of the avatar) */}
      <div 
        className={`hidden sm:flex items-center px-3.5 py-1.5 rounded-full bg-[#131315]/95 backdrop-blur-md border border-[#27272A] text-xs font-semibold text-white shadow-2xl transition-all duration-200 pointer-events-none whitespace-nowrap ${
          isHovered ? 'translate-x-0 opacity-100 scale-100 border-white/40' : 'translate-x-2 opacity-0 scale-95'
        }`}
      >
        <span>Practice with Pam</span>
      </div>

      {/* Circular Floating Avatar Button Container */}
      <div className="relative">
        {/* Pink pulsing glow ring */}
        <div className="absolute -inset-1 rounded-full border-2 border-pink-400/60 animate-ping pointer-events-none opacity-40" />
        <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-pink-500/30 via-transparent to-rose-400/20 blur-sm pointer-events-none" />

        {/* Circular Avatar Button */}
        <button
          type="button"
          onClick={onClick}
          title={`Start mock interview with Pam for ${journeyName}`}
          className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border-2 border-pink-500/50 hover:border-pink-400 bg-[#131315] shadow-[0_8px_30px_rgba(244,114,182,0.3)] group-hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center p-0.5"
        >
          <img
            src="/pam2.png"
            alt="Pam Beesley"
            className="w-full h-full object-cover rounded-full"
          />
        </button>

        {/* Live Active Status Indicator - Pink glow */}
        <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#131315] border-2 border-[#1E1E22] flex items-center justify-center z-20 shadow-lg pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse shadow-[0_0_8px_#f472b6]" />
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(content, document.body);
}
