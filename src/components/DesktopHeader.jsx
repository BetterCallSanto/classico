import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Presentation, 
  SlidersHorizontal, 
  Layers, 
  BookOpen, 
  ChevronRight, 
  Video, 
  ExternalLink, 
  Edit2, 
  LogOut, 
  LogIn,
  GraduationCap,
  X
} from 'lucide-react';
import { getGlobalSearchResults } from '../utils/searchUtils';

export default function DesktopHeader({ 
  currentTab, 
  searchQuery, 
  setSearchQuery, 
  subjects = [], 
  topics = [], 
  onNavigateToTechnology, 
  onNavigateToTopic, 
  onNavigateToHome,
  onNavigateToSettings,
  onOpenAddSubject,
  user,
  onSignOut,
  onOpenAuth,
  onOpenProfile
}) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  
  const searchContainerRef = useRef(null);
  const userMenuRef = useRef(null);

  const displayName = user?.name || localStorage.getItem('classico_user_name') || 'Santo';
  const displayAvatar = user?.avatar_url || localStorage.getItem('classico_user_avatar') || '/trainers/sharath.png';

  const menuTitles = {
    subjects: 'Dashboard',
    settings: 'Settings'
  };

  const currentTitle = menuTitles[currentTab] || 'Dashboard';

  // Compute live smart search results
  const searchResults = getGlobalSearchResults(subjects, topics, searchQuery);

  // Close dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
        setIsUserMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <header className="hidden md:flex items-center justify-between px-6 lg:px-8 py-4 lg:py-5 border-b border-[#1C1C1F] bg-[#000000]/95 backdrop-blur-md sticky top-0 z-30 transition-all duration-300">
      
      {/* Top Left: Professional Classico Branding (Logo & Name only, clean & professional) */}
      <div className="flex items-center gap-4 min-w-0">
        <button
          type="button"
          onClick={onNavigateToHome}
          className="flex items-center gap-3 group text-left transition-transform active:scale-[0.98] focus:outline-none flex-shrink-0"
          title="Classico — Return to Technologies Dashboard"
        >
          <div className="w-10 h-10 rounded-2xl bg-white text-black flex items-center justify-center font-black shadow-[0_0_20px_rgba(255,255,255,0.18)] group-hover:scale-105 group-hover:shadow-[0_0_25px_rgba(255,255,255,0.25)] transition-all">
            <Video className="w-5 h-5 fill-black stroke-black" />
          </div>
          <span className="text-xl font-black text-white tracking-tight group-hover:text-zinc-200 transition-colors">
            Classico
          </span>
        </button>

        {/* Subtle Vertical Divider */}
        <div className="hidden lg:block h-6 w-[1px] bg-[#222226]" />

        {/* Active Menu Title (Only menu title, no explanation) */}
        <div className="hidden lg:block min-w-0">
          <h2 className="text-sm font-bold text-white tracking-tight truncate">
            {currentTitle}
          </h2>
        </div>
      </div>

      {/* Right-Side Header Components in exact order: 1. Search -> 2. Presentation -> 3. Trainer Icon -> 4. User Icon */}
      <div className="flex items-center gap-3">
        {/* 1. Global Search Bar - Only on Curriculum tab */}
        {currentTab === 'subjects' && (
          <div ref={searchContainerRef} className="relative w-64 lg:w-80">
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
            className="w-full pl-10 pr-8 py-2 bg-[#131315] border border-[#222226] focus:border-white rounded-full text-xs text-white placeholder-[#71717A] focus:outline-none transition-all shadow-inner"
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

          {/* Smart Live Global Search Results Popover */}
          {isDropdownOpen && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-[#131315] border border-[#27272A] rounded-2xl shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto animate-fadeIn">
              <div className="p-3 border-b border-[#1E1E22] flex items-center justify-between text-[11px] text-[#71717A]">
                <span>Global Search: <strong className="text-white">"{searchQuery}"</strong></span>
                <span className="font-semibold text-zinc-400">{searchResults.totalCount} matches</span>
              </div>

              {searchResults.totalCount === 0 ? (
                <div className="p-6 text-center text-xs text-[#71717A]">
                  No matching technologies, topics, notes, or trainers found.
                </div>
              ) : (
                <div className="py-2 space-y-3">
                  {/* Matching Technologies */}
                  {searchResults.technologies.length > 0 && (
                    <div className="px-2">
                      <span className="px-2 text-[10px] uppercase font-bold text-[#71717A] tracking-wider block mb-1">
                        Technologies ({searchResults.technologies.length})
                      </span>
                      <div className="space-y-1">
                        {searchResults.technologies.map(tech => (
                          <div
                            key={tech.id}
                            onClick={() => {
                              setIsDropdownOpen(false);
                              if (onNavigateToTechnology) onNavigateToTechnology(tech.id);
                            }}
                            className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#1C1C1F] cursor-pointer transition-colors group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-6 h-6 rounded-lg bg-[#27272A] flex items-center justify-center text-white flex-shrink-0">
                                <Layers className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-xs font-bold text-white group-hover:text-zinc-100 truncate">
                                {tech.name}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#71717A] flex items-center gap-1">
                              <span>Open Track</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matching Topics */}
                  {searchResults.topics.length > 0 && (
                    <div className="px-2">
                      <span className="px-2 text-[10px] uppercase font-bold text-[#71717A] tracking-wider block mb-1">
                        Topics ({searchResults.topics.length})
                      </span>
                      <div className="space-y-1">
                        {searchResults.topics.slice(0, 8).map(({ topic, technology, matchType, snippet }) => (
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
                            className="flex flex-col px-3 py-2 rounded-xl hover:bg-[#1C1C1F] cursor-pointer transition-colors group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <BookOpen className="w-3.5 h-3.5 text-[#71717A] flex-shrink-0" />
                                <span className="text-xs font-bold text-white group-hover:text-zinc-100 truncate">
                                  {topic.title}
                                </span>
                              </div>
                              {technology && (
                                <span className="text-[10px] font-semibold text-zinc-400 bg-[#222226] px-2 py-0.5 rounded-full flex-shrink-0">
                                  {technology.name}
                                </span>
                              )}
                            </div>

                            {/* Match Reason Snippet */}
                            {snippet && matchType !== 'Title' && (
                              <div className="text-[11px] text-[#8E8E93] pl-5.5 mt-0.5 truncate flex items-center gap-1.5">
                                <span className="text-[9px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                                  {matchType}
                                </span>
                                <span className="truncate">{snippet}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

        {/* 2. Presentation Icon (teach.thetapacademy.com) */}
        <a 
          href="https://teach.thetapacademy.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-10 h-10 rounded-full bg-[#131315] hover:bg-[#1C1C1F] border border-[#222226] hover:border-white/40 flex items-center justify-center text-[#A1A1AA] hover:text-white transition-colors flex-shrink-0"
          title="TAP Academy Presentation Portal (teach.thetapacademy.com)"
        >
          <Presentation className="w-4 h-4 stroke-[1.8]" />
        </a>

        {/* 3. Settings & Security Logo / Icon (Just icon, no text) */}
        <button
          type="button"
          onClick={onNavigateToSettings}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
            currentTab === 'settings'
              ? 'bg-white text-black shadow-white-button'
              : 'bg-[#131315] hover:bg-[#1C1C1F] border border-[#222226] text-[#A1A1AA] hover:text-white hover:border-[#333338]'
          }`}
          title="Settings & Security Preferences"
        >
          <SlidersHorizontal className="w-4 h-4 stroke-[1.8]" />
        </button>

        {/* 5. User Logo / Icon (Just icon, no text, opens user detail popup) */}
        <div ref={userMenuRef} className="relative flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsUserMenuOpen(prev => !prev)}
            className={`w-10 h-10 rounded-full overflow-hidden transition-all flex items-center justify-center border ${
              isUserMenuOpen 
                ? 'border-white ring-2 ring-white/20' 
                : 'border-[#27272A] hover:border-white/60 bg-[#131315]'
            }`}
            title="User Profile & Quick Actions"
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

          {/* User Detail Dropdown Popover */}
          {isUserMenuOpen && (
            <div className="absolute right-0 top-full mt-2.5 w-80 bg-[#131315] border border-[#27272A] rounded-3xl shadow-2xl p-5 z-50 text-left animate-fadeIn backdrop-blur-xl">
              {/* Header with Avatar & Identity */}
              <div className="flex items-center gap-3.5 pb-4 border-b border-[#1E1E22]">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#2E2E33] bg-black flex-shrink-0">
                  <img
                    src={displayAvatar}
                    alt={displayName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23FFFFFF"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>';
                    }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-white truncate">
                    {displayName}
                  </h4>
                  <p className="text-[11px] text-[#71717A] truncate">
                    {user?.email || 'santhoshthiruganasekaran@gmail.com'}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[10px] font-semibold text-emerald-400">Classico Admin • Active</span>
                  </div>
                </div>
              </div>

              {/* Quick Stats Summary */}
              <div className="grid grid-cols-2 gap-2 my-3">
                <div className="bg-[#1C1C1F] rounded-2xl p-2.5 border border-[#27272A] text-center">
                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">Curriculum</span>
                  <span className="text-xs font-bold text-white">{subjects.length} Tracks</span>
                </div>
                <div className="bg-[#1C1C1F] rounded-2xl p-2.5 border border-[#27272A] text-center">
                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">Topics</span>
                  <span className="text-xs font-bold text-white">{topics.length} Mapped</span>
                </div>
              </div>

              {/* Navigation & Action Items */}
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onNavigateToHome();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1F] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4 text-[#71717A]" />
                    <span>Technologies Dashboard</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#52525B]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onNavigateToSettings();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1F] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <SlidersHorizontal className="w-4 h-4 text-[#71717A]" />
                    <span>Settings &amp; Security</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#52525B]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    if (onOpenAddSubject) onOpenAddSubject();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1F] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <GraduationCap className="w-4 h-4 text-[#71717A]" />
                    <span>Add Technology</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#52525B]" />
                </button>

                <a
                  href="https://teach.thetapacademy.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsUserMenuOpen(false)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1F] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Presentation className="w-4 h-4 text-[#71717A]" />
                    <span>TAP Academy Portal</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#52525B]" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    if (onOpenProfile) onOpenProfile();
                    else onOpenAuth();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1F] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Edit2 className="w-4 h-4 text-[#71717A]" />
                    <span>Edit Profile</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#52525B]" />
                </button>
              </div>

              {/* Sign Out / Sign In Footer */}
              <div className="pt-3 mt-2 border-t border-[#1E1E22]">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </span>
                    <span className="text-[10px] text-[#71717A]">Leave session</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      onOpenAuth();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-white hover:bg-[#1C1C1F] transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign In with InsForge</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#71717A]" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

    </header>
  );
}
