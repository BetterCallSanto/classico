import React, { useRef, useEffect } from 'react';
import { Plus } from 'lucide-react';

export default function SubjectBar({ 
  subjects = [], 
  activeSubjectId = 'all', 
  onSelectSubject, 
  onOpenAddSubject 
}) {
  const containerRef = useRef(null);
  const activePillRef = useRef(null);

  // Auto-scroll the active pill into view with smooth centering whenever activeSubjectId changes
  useEffect(() => {
    if (activePillRef.current) {
      activePillRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest'
      });
    }
  }, [activeSubjectId]);

  const handlePillClick = (id) => {
    onSelectSubject(id);
  };

  return (
    <div className="px-4 md:px-8 py-2 md:py-3 max-w-lg md:max-w-7xl mx-auto w-full border-b border-transparent md:border-[#1C1C1F]/60">
      <div 
        ref={containerRef}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1"
      >
        {/* All Pill */}
        <button
          ref={activeSubjectId === 'all' ? activePillRef : null}
          onClick={() => handlePillClick('all')}
          className={`px-4 py-1.5 rounded-full text-xs transition-all whitespace-nowrap border ${
            activeSubjectId === 'all'
              ? 'bg-white text-black font-bold border-white shadow-[0_0_15px_rgba(255,255,255,0.2)]'
              : 'bg-[#131315] text-[#8E8E93] font-medium border-[#1E1E22] hover:text-white hover:bg-[#1C1C1F]'
          }`}
        >
          All
        </button>

        {/* Individual Subject Pills */}
        {subjects.map((sub) => {
          const isActive = activeSubjectId === sub.id;
          return (
            <button
              key={sub.id}
              ref={isActive ? activePillRef : null}
              onClick={() => handlePillClick(sub.id)}
              className={`px-4 py-1.5 rounded-full text-xs transition-all whitespace-nowrap border ${
                isActive
                  ? 'bg-white text-black font-bold border-white shadow-[0_0_15px_rgba(255,255,255,0.2)]'
                  : 'bg-[#131315] text-[#8E8E93] font-medium border-[#1E1E22] hover:text-white hover:bg-[#1C1C1F]'
              }`}
            >
              {sub.name}
            </button>
          );
        })}

        {/* Add Technology Pill */}
        <button
          onClick={onOpenAddSubject}
          className="px-3.5 py-1.5 rounded-full text-xs bg-[#131315] text-[#71717A] hover:text-white hover:bg-[#1C1C1F] border border-[#1E1E22] flex items-center gap-1.5 transition-all whitespace-nowrap flex-shrink-0"
          title="Add New Technology"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Technology</span>
        </button>
      </div>
    </div>
  );
}
