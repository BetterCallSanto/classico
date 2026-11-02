import React, { useState, useRef, useEffect } from 'react';
import { Presentation, Search, SlidersHorizontal, LogIn, LogOut, Video, Layers, BookOpen, ChevronRight, Users, X } from 'lucide-react';
import { getGlobalSearchResults } from '../utils/searchUtils';

export default function Navbar({ 
  searchQuery, 
  setSearchQuery, 
  subjects = [],
  topics = [],
  onNavigateToTechnology,
  onNavigateToTopic,
  onNavigateToSettings,
  user,
  onSignOut,
  onOpenAuth,
  onOpenProfile,
  activeTab
}) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const containerRef = useRef(null);

  const searchResults = getGlobalSearchResults(subjects, topics, searchQuery);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayName = user?.name || localStorage.getItem('classico_user_name') || 'Santo';
  const displayAvatar = user?.avatar_url || localStorage.getItem('classico_user_avatar') || '/trainers/sharath.png';

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      return 'Good morning';
    } else if (hour >= 12 && hour < 17) {
      return 'Good afternoon';
    } else {
      return 'Good evening';
    }
  };

  return (
    <header className="md:hidden sticky top-0 z-30 bg-[#000000] border-b border-[#1C1C1E]/50 px-4 pt-3 pb-2 max-w-lg mx-auto w-full">
      {/* Top Greeting & Circular Action Icons */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[11px] font-medium text-[#71717A] tracking-tight">
            {getGreeting()}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
            <span>{displayName}</span>
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          {/* TAP Academy Presentation Portal Link */}
          <a 
            href="https://teach.thetapacademy.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 rounded-full bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#A1A1AA] hover:text-white hover:border-white/50 transition-colors"
            title="TAP Academy Presentation Portal (teach.thetapacademy.com)"
          >
            <Presentation className="w-4 h-4 stroke-[1.8]" />
          </a>

          {/* Settings Trigger (Near to Presentations Icon) */}
          <button
            type="button"
            onClick={onNavigateToSettings}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
              activeTab === 'settings'
                ? 'bg-white text-black shadow-white-button'
                : 'bg-[#18181B] border border-[#27272A] text-[#A1A1AA] hover:text-white'
            }`}
            title="Settings & Security Preferences"
          >
            <SlidersHorizontal className="w-4 h-4 stroke-[1.8]" />
          </button>

          {/* Circular Avatar / Profile Popover Trigger */}
          {user ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="w-10 h-10 rounded-full border-2 border-white/20 bg-black overflow-hidden flex items-center justify-center shadow-md active:scale-95 transition-transform"
              title={`${displayName} (${user.email}) • Tap to edit profile / sign out`}
            >
              <img
                src={displayAvatar}
                alt={displayName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23FFFFFF"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>';
                }}
              />
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="w-10 h-10 rounded-full bg-[#18181B] border border-[#27272A] flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors"
              title="Sign In with InsForge"
            >
              <LogIn className="w-4 h-4 stroke-[1.8]" />
            </button>
          )}
        </div>
      </div>

      {/* Smart Search Input Bar - Only present on Curriculum tab */}
      {activeTab === 'subjects' && (
        <div ref={containerRef} className="relative">
          <div className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="e.g. React, Loops, Promises"
                value={searchQuery}
                onFocus={() => setIsDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsDropdownOpen(true);
                }}
                className="w-full pl-10 pr-8 py-2.5 bg-[#131315] border border-[#1E1E22] rounded-2xl text-[13px] text-white placeholder-[#71717A] focus:outline-none focus:border-[#3F3F46] transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setIsDropdownOpen(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#71717A] hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="w-10 h-10 rounded-2xl bg-[#131315] border border-[#1E1E22] flex items-center justify-center text-[#A1A1AA] flex-shrink-0">
              <SlidersHorizontal className="w-4 h-4 stroke-[1.8]" />
            </div>
          </div>

          {/* Mobile Smart Search Results Popover */}
          {isDropdownOpen && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-[#131315] border border-[#27272A] rounded-2xl shadow-2xl overflow-hidden z-50 max-h-80 overflow-y-auto animate-fadeIn">
              <div className="p-2.5 border-b border-[#1E1E22] flex items-center justify-between text-[11px] text-[#71717A]">
                <span>Results for "{searchQuery}"</span>
                <span className="font-semibold text-zinc-400">{searchResults.totalCount} matches</span>
              </div>

              {searchResults.totalCount === 0 ? (
                <div className="p-4 text-center text-xs text-[#71717A]">
                  No matching technologies, topics, or notes found.
                </div>
              ) : (
                <div className="py-2 space-y-2">
                  {searchResults.technologies.length > 0 && (
                    <div className="px-2">
                      <span className="px-2 text-[10px] uppercase font-bold text-[#71717A] tracking-wider block mb-1">
                        Technologies
                      </span>
                      {searchResults.technologies.map(tech => (
                        <div
                          key={tech.id}
                          onClick={() => {
                            setIsDropdownOpen(false);
                            if (onNavigateToTechnology) onNavigateToTechnology(tech.id);
                          }}
                          className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#1C1C1F] cursor-pointer"
                        >
                          <span className="text-xs font-bold text-white truncate">{tech.name}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
                        </div>
                      ))}
                    </div>
                  )}

                  {searchResults.topics.length > 0 && (
                    <div className="px-2">
                      <span className="px-2 text-[10px] uppercase font-bold text-[#71717A] tracking-wider block mb-1">
                        Topics
                      </span>
                      {searchResults.topics.slice(0, 6).map(({ topic, technology, matchType, snippet }) => (
                        <div
                          key={topic.id}
                          onClick={() => {
                            setIsDropdownOpen(false);
                            if (onNavigateToTopic) {
                              onNavigateToTopic(topic.subject_id, topic.id);
                            } else if (onNavigateToTechnology) {
                              onNavigateToTechnology(topic.subject_id);
                            }
                          }}
                          className="flex flex-col px-3 py-2 rounded-xl hover:bg-[#1C1C1F] cursor-pointer"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white truncate">{topic.title}</span>
                            {technology && (
                              <span className="text-[9px] text-zinc-400 bg-[#222226] px-1.5 py-0.5 rounded-full">
                                {technology.name}
                              </span>
                            )}
                          </div>
                          {snippet && matchType !== 'Title' && (
                            <span className="text-[10px] text-emerald-400 truncate mt-0.5">
                              {matchType}: {snippet}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
