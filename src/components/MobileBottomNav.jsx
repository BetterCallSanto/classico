import React from 'react';
import { Layers, SlidersHorizontal, Plus } from 'lucide-react';

export default function MobileBottomNav({ 
  currentTab, 
  onSelectTab, 
  onOpenAddSubject,
  onOpenAddTopic,
  isInsideTechnology = false,
  techMode = 'trainer',
  onLearnTrackPlusAction,
  learnTrackActionTitle
}) {
  const handlePlusClick = () => {
    if (isInsideTechnology) {
      if (techMode === 'learner' || techMode === 'revision') {
        if (onLearnTrackPlusAction) {
          onLearnTrackPlusAction();
        } else {
          window.dispatchEvent(new CustomEvent('lt-mobile-plus'));
        }
        return;
      }
      if (onOpenAddTopic) onOpenAddTopic();
      return;
    }

    if (onOpenAddSubject) onOpenAddSubject();
  };

  return (
    <>
      {/* Bottom Navigation Bar - Mobile Only */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#000000] border-t border-[#1C1C1E] pb-[env(safe-area-inset-bottom,0px)]">
        <div className="max-w-md mx-auto flex items-center justify-around h-16 px-6">
          
          {/* 1. Unified Technologies Dashboard (Layers Icon) */}
          <button
            onClick={() => onSelectTab('subjects')}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
              currentTab === 'subjects' ? 'text-white' : 'text-[#71717A] hover:text-[#A1A1AA]'
            }`}
          >
            <Layers className="w-5 h-5 mb-1 stroke-[1.8]" />
            <span className="text-[10px] font-medium tracking-tight">Technologies</span>
          </button>

          {/* 2. Center Prominent Solid White Floating Plus Button */}
          <div className="flex-1 flex justify-center -mt-4">
            <button
              onClick={handlePlusClick}
              className="w-12 h-12 rounded-full bg-white text-black shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
              title={
                isInsideTechnology
                  ? (techMode === 'learner' || techMode === 'revision'
                      ? (learnTrackActionTitle || 'Log New Day')
                      : 'Add New Topic')
                  : 'Add New Technology'
              }
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>

          {/* 3. Settings & Security (SlidersHorizontal Icon) */}
          <button
            onClick={() => onSelectTab('settings')}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
              currentTab === 'settings' ? 'text-white' : 'text-[#71717A] hover:text-[#A1A1AA]'
            }`}
          >
            <SlidersHorizontal className="w-5 h-5 mb-1 stroke-[1.8]" />
            <span className="text-[10px] font-medium tracking-tight">Settings</span>
          </button>

        </div>
      </nav>
    </>
  );
}
