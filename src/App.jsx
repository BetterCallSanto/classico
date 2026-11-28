import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  getSubjects, 
  getTrainers, 
  getTopics, 
  createTopicWithReferences, 
  updateTopicWithReferences, 
  updateTopicLearningFlow,
  updateTopicCodeSnippets,
  deleteTopic,
  deleteSubject,
  reorderTopics,
  getCurrentUser,
  signOut,
  getUserProfile,
  saveUserProfile
} from './lib/insforge';

import Navbar from './components/Navbar';
import DesktopHeader from './components/DesktopHeader';
import SubjectBar from './components/SubjectBar';
import VideoModal from './components/VideoModal';
import TopicModal from './components/TopicModal';
import SubjectModal from './components/SubjectModal';
import AuthModal from './components/AuthModal';
import UserProfileModal from './components/UserProfileModal';
import MobileBottomNav from './components/MobileBottomNav';
import TopicTreeView from './components/TopicTreeView';
import TopicCard from './components/TopicCard';
import QuickAddVideoModal from './components/QuickAddVideoModal';
import SecurePinModal from './components/SecurePinModal';
import LTModule from './components/learntrack/LTModule';
import { getOrCreateJourneyForSubject, getJourneysSummaryMap } from './lib/learntrack';
import { matchTopic, matchTechnology } from './utils/searchUtils';

import { 
  Plus, 
  Users, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Sparkles,
  Edit2,
  Trash2,
  ArrowLeft,
  FolderTree,
  LayoutGrid,
  Video,
  Lock,
  Layers,
  FileSpreadsheet,
  ChevronRight,
  GraduationCap,
  Presentation,
  Heart,
  Check
} from 'lucide-react';

export default function App() {
  const [subjects, setSubjects] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active navigation tab: 'subjects' (New Primary Dashboard) | 'trainers'
  const [currentTab, setCurrentTab] = useState('subjects');

  // Technology Deep Dive Focus: null for dashboard, or ID of selected technology
  const [focusedTechnologyId, setFocusedTechnologyId] = useState(null);
  const [techViewMode, setTechViewMode] = useState('tree'); // 'tree' | 'grid'
  const [techMode, setTechMode] = useState('trainer'); // 'trainer' | 'learner' | 'revision'
  const [journeysMap, setJourneysMap] = useState({});
  const [activeJourney, setActiveJourney] = useState(null);
  const [loadingTechJourney, setLoadingTechJourney] = useState(false);

  // Filters
  const [activeSubjectId, setActiveSubjectId] = useState('all');
  const [selectedTrainerId, setSelectedTrainerId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [activeVideo, setActiveVideo] = useState(null);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [deletingTech, setDeletingTech] = useState(null);
  const [quickAddVideoTopic, setQuickAddVideoTopic] = useState(null);

  // Auth & User
  const [user, setUser] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Settings toggles & Privacy Lock
  const [secureNotes, setSecureNotes] = useState(() => {
    const saved = localStorage.getItem('classico_secure_notes');
    return saved !== null ? saved === 'true' : true; // Default to locked for security
  });
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState('unlock'); // 'unlock' | 'lock'
  const [autoCapture, setAutoCapture] = useState(false);
  const [lightTheme, setLightTheme] = useState(false);
  const [screenLock, setScreenLock] = useState(false);
  const [ltPlusTitle, setLtPlusTitle] = useState('Log New Day');
  const handleRegisterPlusAction = useCallback((_, title) => {
    if (title) {
      setLtPlusTitle(prev => (prev === title ? prev : title));
    }
  }, []);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handlePromptUnlock = () => {
    setPinModalMode('unlock');
    setIsPinModalOpen(true);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [subsData, trainersData, topicsData, currentUser, jMap] = await Promise.all([
        getSubjects(),
        getTrainers(),
        getTopics('all'),
        getCurrentUser(),
        getJourneysSummaryMap()
      ]);

      setSubjects(subsData);
      setTrainers(trainersData);
      setTopics(topicsData);
      setJourneysMap(jMap || {});

      // 7-day persistent session key
      const SESSION_KEY = 'classico_session_v2';
      const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

      // Helper: load a valid persisted session (not expired, correct email)
      const loadPersistedSession = () => {
        try {
          const stored = localStorage.getItem(SESSION_KEY);
          if (!stored) return null;
          const parsed = JSON.parse(stored);
          if (parsed?.email?.toLowerCase() !== 'santhoshthiruganasekaran@gmail.com') return null;
          if (Date.now() - (parsed.savedAt || 0) > SESSION_MAX_AGE_MS) {
            localStorage.removeItem(SESSION_KEY);
            return null;
          }
          return parsed;
        } catch (e) {
          return null;
        }
      };

      // Dedicated single-user security restriction
      if (currentUser?.email) {
        const cleanEmail = currentUser.email.toLowerCase();
        if (cleanEmail !== 'santhoshthiruganasekaran@gmail.com') {
          await signOut();
          localStorage.removeItem(SESSION_KEY);
          localStorage.removeItem('classico_fallback_session');
          setUser(null);
          showToast(`Access Denied: Account ${currentUser.email} is not authorized.`, 'error');
        } else {
          // Persist live InsForge/Supabase session for 7 days
          const sessionToSave = { ...currentUser, savedAt: Date.now() };
          localStorage.setItem(SESSION_KEY, JSON.stringify(sessionToSave));
          setUser(currentUser);
        }
      } else {
        // Try the new 7-day persistent session first
        const persisted = loadPersistedSession();
        if (persisted) {
          setUser(persisted);
        } else {
          // Legacy fallback session support
          const legacyStored = localStorage.getItem('classico_fallback_session');
          if (legacyStored) {
            try {
              const parsed = JSON.parse(legacyStored);
              if (parsed?.email?.toLowerCase() === 'santhoshthiruganasekaran@gmail.com') {
                // Migrate to new session format
                localStorage.setItem(SESSION_KEY, JSON.stringify({ ...parsed, savedAt: Date.now() }));
                setUser(parsed);
              } else {
                setUser(null);
              }
            } catch (e) {
              setUser(null);
            }
          } else {
            setUser(null);
          }
        }
      }

      // Synchronize latest profile avatar & name from database
      try {
        const dbProfile = await getUserProfile('santhoshthiruganasekaran@gmail.com');
        if (dbProfile) {
          if (dbProfile.name) localStorage.setItem('classico_user_name', dbProfile.name);
          if (dbProfile.avatar_url) localStorage.setItem('classico_user_avatar', dbProfile.avatar_url);
          setUser(prev => {
            if (!prev) return null;
            return {
              ...prev,
              name: dbProfile.name || prev.name || 'Santo',
              avatar_url: dbProfile.avatar_url || prev.avatar_url || '/trainers/sharath.png'
            };
          });
        }
      } catch (profileErr) {
        console.warn('Profile fetch warning:', profileErr);
      }
    } catch (err) {
      console.error('Failed to load initial data:', err);
      showToast('Could not load data from InsForge', 'error');
    } finally {
      setLoading(false);
    }

  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute stats
  const { topicCounts, trainerCounts, totalVideosCount, likedVideosCount } = useMemo(() => {
    const tCounts = {};
    const trCounts = {};
    let totalVids = 0;
    let likedVids = 0;

    for (const t of topics) {
      tCounts[t.subject_id] = (tCounts[t.subject_id] || 0) + 1;
      const refs = t.video_references || [];
      for (const r of refs) {
        totalVids++;
        if (r.is_liked || r.priority === 'liked') likedVids++;
        if (r.trainer_id) {
          trCounts[r.trainer_id] = (trCounts[r.trainer_id] || 0) + 1;
        }
      }
    }
    return { 
      topicCounts: tCounts, 
      trainerCounts: trCounts, 
      totalVideosCount: totalVids, 
      likedVideosCount: likedVids 
    };
  }, [topics]);

  // Total days logged across all technology learning journeys
  const totalDaysLogged = useMemo(() => {
    return Object.values(journeysMap || {}).reduce((sum, j) => sum + (Number(j?.days_logged) || 0), 0);
  }, [journeysMap]);

  // Filtered topics
  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      if (activeSubjectId !== 'all' && t.subject_id !== activeSubjectId) {
        return false;
      }
      if (selectedTrainerId !== 'all') {
        const hasTrainer = (t.video_references || []).some(
          (r) => r.trainer_id === selectedTrainerId
        );
        if (!hasTrainer) return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const titleMatch = t.title?.toLowerCase().includes(query);
        const descMatch = t.description?.toLowerCase().includes(query);
        const notesMatch = t.notes?.toLowerCase().includes(query);
        const sub = subjects.find(s => s.id === t.subject_id);
        const subMatch = sub?.name.toLowerCase().includes(query);
        const refMatch = (t.video_references || []).some(r => {
          const trainerName = r.trainers?.name?.toLowerCase() || '';
          return trainerName.includes(query);
        });
        if (!titleMatch && !descMatch && !notesMatch && !subMatch && !refMatch) {
          return false;
        }
      }
      return true;
    });
  }, [topics, activeSubjectId, selectedTrainerId, searchQuery, subjects]);

  const subjectMap = useMemo(() => {
    const map = {};
    for (const s of subjects) map[s.id] = s;
    return map;
  }, [subjects]);

  // Filtered subjects for Curriculum Dashboard (Smart Global Search)
  const displayedSubjects = useMemo(() => {
    return subjects.filter((sub) => {
      if (activeSubjectId !== 'all' && sub.id !== activeSubjectId) {
        return false;
      }
      const { matches } = matchTechnology(sub, topics, searchQuery);
      return matches;
    });
  }, [subjects, topics, activeSubjectId, searchQuery]);

  // Focused Technology and its filtered topics (Smart Deep Matching)
  const focusedTechnology = useMemo(() => {
    return subjects.find(s => s.id === focusedTechnologyId) || null;
  }, [subjects, focusedTechnologyId]);

  const focusedTopics = useMemo(() => {
    if (!focusedTechnologyId) return [];
    return topics.filter((t) => {
      if (t.subject_id !== focusedTechnologyId) return false;
      if (selectedTrainerId !== 'all') {
        const hasTrainer = (t.video_references || []).some(
          (r) => r.trainer_id === selectedTrainerId
        );
        if (!hasTrainer) return false;
      }
      const { matches } = matchTopic(t, searchQuery, focusedTechnology?.name);
      return matches;
    });
  }, [topics, focusedTechnologyId, selectedTrainerId, searchQuery, focusedTechnology]);

  // Technology Mode Handlers (Trainer vs Learner vs Revision)
  const handleOpenTrainerMode = (sub) => {
    setFocusedTechnologyId(sub.id);
    setActiveSubjectId(sub.id);
    setTechMode('trainer');
  };

  const handleOpenLearnerMode = async (sub) => {
    setFocusedTechnologyId(sub.id);
    setActiveSubjectId(sub.id);
    setTechMode('learner');
    setLoadingTechJourney(true);
    try {
      const journey = await getOrCreateJourneyForSubject(sub.name, sub.description, user?.id);
      setActiveJourney(journey);
    } catch (err) {
      console.error('Failed to get/create journey:', err);
      showToast('Failed to load learning track for ' + sub.name, 'error');
    } finally {
      setLoadingTechJourney(false);
    }
  };

  const handleOpenRevisionMode = async (sub) => {
    setFocusedTechnologyId(sub.id);
    setActiveSubjectId(sub.id);
    setTechMode('revision');
    setLoadingTechJourney(true);
    try {
      const journey = await getOrCreateJourneyForSubject(sub.name, sub.description, user?.id);
      setActiveJourney(journey);
    } catch (err) {
      console.error('Failed to get/create journey:', err);
      showToast('Failed to load revision for ' + sub.name, 'error');
    } finally {
      setLoadingTechJourney(false);
    }
  };

  const handleSwitchTechMode = async (mode) => {
    setTechMode(mode);
    if ((mode === 'learner' || mode === 'revision') && (!activeJourney || activeJourney.name?.trim().toLowerCase() !== focusedTechnology?.name?.trim().toLowerCase())) {
      if (focusedTechnology) {
        setLoadingTechJourney(true);
        try {
          const journey = await getOrCreateJourneyForSubject(focusedTechnology.name, focusedTechnology.description, user?.id);
          setActiveJourney(journey);
        } catch (err) {
          console.error('Failed to switch mode journey:', err);
        } finally {
          setLoadingTechJourney(false);
        }
      }
    }
  };

  // Seamless shifting handler for Top Technology Badges (SubjectBar)
  const handleBadgeSelectSubject = async (id) => {
    if (id === 'all') {
      setFocusedTechnologyId(null);
      setActiveSubjectId('all');
      return;
    }

    const targetSub = subjects.find(s => s.id === id);

    // If currently on main dashboard overview, filter and focus
    if (!focusedTechnologyId) {
      setActiveSubjectId(id);
      setTimeout(() => {
        const el = document.getElementById('curriculum-categories-section');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
      return;
    }

    // If inside a technology deep-dive, switch technology cleanly
    setFocusedTechnologyId(id);
    setActiveSubjectId(id);

    // If in learner or revision mode, smoothly load journey for the new technology
    if (techMode === 'learner' || techMode === 'revision') {
      if (targetSub) {
        setLoadingTechJourney(true);
        try {
          const journey = await getOrCreateJourneyForSubject(targetSub.name, targetSub.description, user?.id);
          setActiveJourney(journey);
        } catch (err) {
          console.error('Failed to switch journey for badge:', err);
          showToast(`Could not load learning journey for ${targetSub.name}`, 'error');
        } finally {
          setLoadingTechJourney(false);
        }
      }
    }
  };

  // Direct navigation handlers for Global Search
  const handleNavigateToTechnology = (techId, mode = 'trainer') => {
    setFocusedTechnologyId(techId);
    setActiveSubjectId(techId);
    handleSwitchTechMode(mode);
  };

  const handleNavigateToTopic = (techId, topicId) => {
    setFocusedTechnologyId(techId);
    setActiveSubjectId(techId);
    setTechMode('trainer');
    setTimeout(() => {
      const el = document.getElementById(`topic-${topicId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 250);
  };

  // Synchronize browser history for native mobile device back button support
  useEffect(() => {
    if (focusedTechnologyId) {
      window.history.pushState({ focusedTechnologyId }, '', window.location.pathname);
    }

    const handlePopState = () => {
      if (focusedTechnologyId) {
        setFocusedTechnologyId(null);
        setActiveSubjectId('all');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [focusedTechnologyId]);

  const focusedVideoCount = useMemo(() => {
    return focusedTopics.reduce((acc, t) => acc + (t.video_references || []).length, 0);
  }, [focusedTopics]);

  // Delete technology completely with cascade
  const handleDeleteTechnology = async (techId, techName) => {
    try {
      // Optimistic state updates
      setSubjects(prev => prev.filter(s => s.id !== techId));
      setTopics(prev => prev.filter(t => t.subject_id !== techId));
      if (focusedTechnologyId === techId) {
        setFocusedTechnologyId(null);
      }
      if (activeSubjectId === techId) {
        setActiveSubjectId('all');
      }

      await deleteSubject(techId);
      showToast(`Technology "${techName}" permanently deleted`);
    } catch (err) {
      console.error('Failed to delete technology:', err);
      showToast('Failed to delete technology', 'error');
      loadData();
    }
  };

  // CRUD Handlers
  const handleVideoReferenceAdded = (topicId, newRef) => {
    const trainerObj = trainers.find(t => t.id === newRef.trainer_id);
    const enrichedRef = {
      ...newRef,
      trainers: trainerObj || null
    };

    setTopics(prev => prev.map(t => {
      if (t.id === topicId) {
        const existingRefs = t.video_references || [];
        return {
          ...t,
          video_references: [...existingRefs, enrichedRef]
        };
      }
      return t;
    }));
    showToast('Video reference added successfully!');
  };

  const handleSaveTopic = async (topicData) => {
    if (topicData.id) {
      await updateTopicWithReferences(topicData.id, topicData);
      showToast('Topic updated!');
    } else {
      await createTopicWithReferences(topicData);
      showToast('New topic created!');
    }
    const fresh = await getTopics('all');
    setTopics(fresh);
  };

  const handleDeleteTopic = async (topicId) => {
    if (window.confirm('Delete this topic and all its references?')) {
      try {
        await deleteTopic(topicId);
        setTopics(prev => prev.filter(t => t.id !== topicId));
        showToast('Topic deleted');
      } catch (err) {
        showToast('Failed to delete', 'error');
      }
    }
  };

  const handleReorderTopics = async (reorderedTopics) => {
    // Assign new display_order values based on array position
    const withOrder = reorderedTopics.map((t, i) => ({ ...t, display_order: i }));
    // Optimistic update: replace those topics in state
    setTopics(prev => {
      const ids = new Set(withOrder.map(t => t.id));
      const others = prev.filter(t => !ids.has(t.id));
      return [...others, ...withOrder];
    });
    try {
      await reorderTopics(withOrder);
    } catch (err) {
      showToast('Failed to reorder topics', 'error');
      const fresh = await getTopics('all');
      setTopics(fresh);
    }
  };

  const handleUpdateLearningFlow = async (topicId, points) => {
    try {
      // Optimistic update so UI is immediately responsive
      setTopics(prev => prev.map(t => t.id === topicId ? { ...t, learning_flow: points } : t));
      await updateTopicLearningFlow(topicId, points);
      showToast('Trainer notes saved');
    } catch (err) {
      console.error('Failed to update learning flow:', err);
      showToast('Failed to save notes', 'error');
      const fresh = await getTopics('all');
      setTopics(fresh);
    }
  };

  const handleUpdateCodeSnippets = async (topicId, { code_snippets_enabled, code_snippets }) => {
    try {
      // Optimistic update so UI is immediately responsive
      setTopics(prev => prev.map(t => {
        if (t.id !== topicId) return t;
        const updated = { ...t };
        if (code_snippets_enabled !== undefined) updated.code_snippets_enabled = code_snippets_enabled;
        if (code_snippets !== undefined) updated.code_snippets = code_snippets;
        return updated;
      }));
      await updateTopicCodeSnippets(topicId, { code_snippets_enabled, code_snippets });
      showToast('Code snippets saved');
    } catch (err) {
      console.error('Failed to update code snippets:', err);
      showToast('Failed to save code snippets', 'error');
      const fresh = await getTopics('all');
      setTopics(fresh);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (e) {
      console.warn('Sign out error:', e);
    }
    localStorage.removeItem('classico_session_v2');
    localStorage.removeItem('classico_fallback_session');
    setUser(null);
    showToast('Signed out of Classico');
  };

  // 1. Loading Splash Screen
  if (loading) {
    return (
      <div className="min-h-screen bg-[#000000] text-white flex flex-col items-center justify-center p-6 selection:bg-white selection:text-black">
        <div className="w-14 h-14 rounded-3xl bg-white text-black flex items-center justify-center font-black shadow-2xl mb-4 animate-pulse">
          <Video className="w-7 h-7 fill-black stroke-black" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white mb-2">Classico</h1>
        <div className="flex items-center gap-2.5 text-xs text-[#71717A]">
          <Loader2 className="w-4 h-4 animate-spin text-white" />
          <span>Verifying security session...</span>
        </div>
      </div>
    );
  }

  // 2. Strict Authentication Gateway (Incognito & New Browser Protection)
  if (!user) {
    return (
      <div className="min-h-screen bg-[#000000] text-white selection:bg-white selection:text-black">
        {toast && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1C1C1F] border border-[#2E2E33] shadow-2xl text-xs font-semibold animate-slideDown">
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        <AuthModal
          isOpen={true}
          isGatewayMode={true}
          onClose={() => {}}
          onAuthSuccess={(u) => {
            if (u?.email?.toLowerCase() !== 'santhoshthiruganasekaran@gmail.com') {
              signOut();
              localStorage.removeItem('classico_session_v2');
              localStorage.removeItem('classico_fallback_session');
              setUser(null);
              showToast('Access Denied: Only santhoshthiruganasekaran@gmail.com is permitted.', 'error');
            } else {
              // Persist session for 7 days
              localStorage.setItem('classico_session_v2', JSON.stringify({ ...u, savedAt: Date.now() }));
              setUser(u);
              showToast('Welcome back, Santo');
            }
          }}
        />
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col md:flex-row font-sans selection:bg-white selection:text-black">
      
      {/* Toast Alert */}
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1C1C1F] border border-[#2E2E33] shadow-2xl text-xs font-semibold animate-slideDown">
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Main Content Area (Full-width desktop layout without side panel) */}
      <div className="flex-1 flex flex-col w-full min-h-screen pb-safe-bottom md:pb-12">
        
        {/* Mobile Header (matches Image 4) */}
        <Navbar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          subjects={subjects}
          topics={topics}
          onNavigateToTechnology={handleNavigateToTechnology}
          onNavigateToTopic={handleNavigateToTopic}
          onNavigateToSettings={() => {
            setCurrentTab('settings');
            setFocusedTechnologyId(null);
          }}
          user={user}
          onSignOut={handleSignOut}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onOpenProfile={() => setIsProfileModalOpen(true)}
          activeTab={currentTab}
        />

        {/* Desktop Top Header Bar (Full-page desktop design with smart global search & logo branding) */}
        <DesktopHeader
          currentTab={currentTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          subjects={subjects}
          topics={topics}
          onNavigateToTechnology={handleNavigateToTechnology}
          onNavigateToTopic={handleNavigateToTopic}
          onNavigateToHome={() => {
            setCurrentTab('subjects');
            setFocusedTechnologyId(null);
            setActiveSubjectId('all');
          }}
          onNavigateToSettings={() => {
            setCurrentTab('settings');
            setFocusedTechnologyId(null);
          }}
          onOpenAddSubject={() => setIsSubjectModalOpen(true)}
          user={user}
          onSignOut={handleSignOut}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />

        {/* Subject Filter & Direct Technology Focus Pills */}
        {currentTab === 'subjects' && (
          <SubjectBar
            subjects={subjects}
            activeSubjectId={focusedTechnologyId ? focusedTechnologyId : activeSubjectId}
            onSelectSubject={handleBadgeSelectSubject}
            onOpenAddSubject={() => setIsSubjectModalOpen(true)}
          />
        )}

        {/* Content Container: max-w-lg on mobile, unrestricted max-w-7xl on desktop */}
        <main className="w-full max-w-lg md:max-w-7xl mx-auto px-4 md:px-8 py-3 md:py-6 flex-1">
          {loading ? (
            <div className="space-y-6 animate-fadeIn py-2">
              {/* Sleek Skeleton Hero Banner */}
              <div className="bg-[#131315] rounded-3xl p-6 lg:p-8 border border-[#1E1E22] skeleton-shimmer space-y-4">
                <div className="h-3 w-28 bg-[#27272A] rounded-full" />
                <div className="h-9 w-64 bg-[#27272A] rounded-2xl" />
                <div className="h-4 w-80 max-w-full bg-[#1C1C1F] rounded-lg" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-[#1C1C1E]">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="space-y-2">
                      <div className="h-2.5 w-16 bg-[#27272A] rounded-full" />
                      <div className="h-5 w-20 bg-[#1C1C1F] rounded-lg" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Skeleton Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-[#131315] rounded-3xl p-6 border border-[#1E1E22] skeleton-shimmer space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-2xl bg-[#27272A]" />
                      <div className="h-6 w-20 rounded-full bg-[#27272A]" />
                    </div>
                    <div className="h-6 w-32 bg-[#27272A] rounded-xl" />
                    <div className="h-4 w-48 bg-[#1C1C1F] rounded-lg" />
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#1C1C1F]">
                      <div className="h-9 rounded-2xl bg-[#1C1C1F]" />
                      <div className="h-9 rounded-2xl bg-[#1C1C1F]" />
                      <div className="h-9 rounded-2xl bg-[#1C1C1F]" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Status Indicator */}
              <div className="flex items-center justify-center gap-2 py-4">
                <Loader2 className="w-4 h-4 text-[#8E8E93] animate-spin" />
                <span className="text-xs text-[#71717A] font-medium tracking-tight">Syncing technical modules with InsForge...</span>
              </div>
            </div>
          ) : (
            <>
              {/* ========================================================= */}
              {/* PRIMARY CURRICULUM DASHBOARD (Technologies & Modules) */}
              {/* ========================================================= */}
              {currentTab === 'subjects' && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* If focusedTechnology is active, show the Dedicated Technology Curriculum Page */}
                  {focusedTechnology ? (
                    <div className="space-y-6 animate-fadeIn">
                      
                      {/* Navigation Bar: All Tech Back Button, 3-Mode Switcher, View Options */}
                      <div className="sticky top-[69px] z-20 py-2.5 -mx-4 md:-mx-8 px-4 md:px-8 bg-[#000000]/95 backdrop-blur-md border-b border-[#1C1C1F]/80 flex flex-wrap items-center justify-between gap-3 transition-all">
                        {/* Left: Back to All Technologies + 3-Mode Switcher */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              setFocusedTechnologyId(null);
                              setActiveSubjectId('all');
                            }}
                            className="p-2 sm:px-3 sm:py-1.5 rounded-full bg-[#131315] hover:bg-[#1C1C1F] text-[#A1A1AA] hover:text-white border border-[#1E1E22] flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95"
                            title="Return to all technologies"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span className="hidden sm:inline">All Tech</span>
                          </button>

                          {/* 3-Mode Switcher Pills */}
                          <div className="flex items-center p-1 rounded-full bg-[#131315] border border-[#1E1E22] gap-1">
                            <button
                              type="button"
                              onClick={() => handleSwitchTechMode('learner')}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 ${
                                techMode === 'learner'
                                  ? 'bg-blue-600 text-white shadow-sm'
                                  : 'text-[#8E8E93] hover:text-white'
                              }`}
                            >
                              <GraduationCap className="w-3.5 h-3.5" />
                              <span>Learner</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSwitchTechMode('trainer')}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 ${
                                techMode === 'trainer'
                                  ? 'bg-amber-400 text-black shadow-sm font-extrabold'
                                  : 'text-[#8E8E93] hover:text-white'
                              }`}
                            >
                              <Presentation className="w-3.5 h-3.5" />
                              <span>Trainer</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSwitchTechMode('revision')}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 ${
                                techMode === 'revision'
                                  ? 'bg-purple-600 text-white shadow-sm'
                                  : 'text-[#8E8E93] hover:text-white'
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Revision</span>
                            </button>
                          </div>
                        </div>

                        {/* Right: Mode-Specific Actions (Trainer has Tree/Grid + Add Topic) */}
                        {techMode === 'trainer' && (
                          <div className="flex items-center gap-2">
                            {/* View Mode Toggle: Tree vs Card Grid */}
                            <div className="flex items-center p-1 rounded-full bg-[#131315] border border-[#1E1E22]">
                              <button
                                type="button"
                                onClick={() => setTechViewMode('tree')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                                  techViewMode === 'tree'
                                    ? 'bg-white text-black shadow-sm'
                                    : 'text-[#8E8E93] hover:text-white'
                                }`}
                              >
                                <FolderTree className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Tree</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setTechViewMode('grid')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                                  techViewMode === 'grid'
                                    ? 'bg-white text-black shadow-sm'
                                    : 'text-[#8E8E93] hover:text-white'
                                }`}
                              >
                                <LayoutGrid className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Grid</span>
                              </button>
                            </div>

                            {/* Add Topic in this Technology */}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTopic(null);
                                setIsTopicModalOpen(true);
                              }}
                              className="btn-white py-2 px-3.5 text-xs font-bold flex items-center gap-1.5 shadow-white-button whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Add Topic</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Mode Content: Trainer Mode */}
                      {techMode === 'trainer' && (
                        <div className="space-y-6">
                          {/* Technology Top Summary Card (With Delete button inside card) */}
                          <div className="bg-[#131315] rounded-3xl p-5 sm:p-6 lg:p-8 border border-[#1E1E22] relative">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="flex-1 min-w-0 pr-12 sm:pr-0">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="vyaya-section-header">TECHNOLOGY FOCUS • TRAINER MODE</span>
                                  {/* Mobile Delete Button inside the card */}
                                  <button
                                    type="button"
                                    onClick={() => setDeletingTech({ id: focusedTechnology.id, name: focusedTechnology.name })}
                                    className="absolute top-5 right-5 sm:static p-2.5 rounded-2xl bg-[#1C1C1F] hover:bg-rose-500/20 text-[#71717A] hover:text-rose-400 border border-[#27272A] hover:border-rose-500/30 transition-colors md:hidden shadow-sm"
                                    title={`Delete ${focusedTechnology.name} technology`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                                <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight my-1 truncate">
                                  {focusedTechnology.name}
                                </h2>
                                <p className="text-xs md:text-sm text-[#71717A] max-w-2xl leading-relaxed">
                                  {focusedTechnology.description || 'Core technical training curriculum module.'}
                                </p>
                              </div>

                              <div className="flex items-center gap-3 pt-2 md:pt-0 flex-wrap">
                                <div className="bg-[#1C1C1F] px-4 py-2.5 rounded-2xl border border-[#27272A] text-center">
                                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">Topics</span>
                                  <span className="text-base font-extrabold text-white">{focusedTopics.length} Topics</span>
                                </div>
                                <div className="bg-[#1C1C1F] px-4 py-2.5 rounded-2xl border border-[#27272A] text-center">
                                  <span className="text-[10px] text-[#71717A] uppercase font-bold block">Video Refs</span>
                                  <span className="text-base font-extrabold text-white">{focusedVideoCount} Videos</span>
                                </div>
                                {/* Desktop Delete Button inside the card */}
                                <button
                                  type="button"
                                  onClick={() => setDeletingTech({ id: focusedTechnology.id, name: focusedTechnology.name })}
                                  className="hidden md:flex p-3 rounded-2xl bg-[#1C1C1F] hover:bg-rose-500/20 text-[#71717A] hover:text-rose-400 border border-[#27272A] hover:border-rose-500/30 transition-colors items-center justify-center self-center"
                                  title={`Delete ${focusedTechnology.name} technology`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Tree View or Grid View */}
                          {techViewMode === 'tree' ? (
                            <TopicTreeView
                              topics={focusedTopics}
                              subjects={[focusedTechnology]}
                              activeSubjectId={focusedTechnology.id}
                              onPlayVideo={setActiveVideo}
                              onEditTopic={(t) => {
                                setEditingTopic(t);
                                setIsTopicModalOpen(true);
                              }}
                              onDeleteTopic={handleDeleteTopic}
                              onOpenAddTopic={() => {
                                setEditingTopic(null);
                                setIsTopicModalOpen(true);
                              }}
                              onQuickAddVideo={(t) => setQuickAddVideoTopic(t)}
                              onUpdateFlow={handleUpdateLearningFlow}
                              onUpdateCodeSnippets={handleUpdateCodeSnippets}
                              onReorderTopics={handleReorderTopics}
                              isSecureNotesLocked={secureNotes}
                              onPromptUnlock={handlePromptUnlock}
                            />
                          ) : (
                            <div>
                              {focusedTopics.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                                {focusedTopics.map((topic, idx) => (
                                    <TopicCard
                                      key={topic.id}
                                      topic={topic}
                                      subject={focusedTechnology}
                                      onPlayVideo={setActiveVideo}
                                      onEditTopic={(t) => {
                                        setEditingTopic(t);
                                        setIsTopicModalOpen(true);
                                      }}
                                      onDeleteTopic={handleDeleteTopic}
                                      onQuickAddVideo={(t) => setQuickAddVideoTopic(t)}
                                      onUpdateFlow={handleUpdateLearningFlow}
                                      onUpdateCodeSnippets={handleUpdateCodeSnippets}
                                      isSecureNotesLocked={secureNotes}
                                      onPromptUnlock={handlePromptUnlock}
                                      isFirst={idx === 0}
                                      isLast={idx === focusedTopics.length - 1}
                                      onMoveUp={idx > 0 ? () => {
                                        const reordered = [...focusedTopics];
                                        [reordered[idx - 1], reordered[idx]] = [reordered[idx], reordered[idx - 1]];
                                        handleReorderTopics(reordered);
                                      } : undefined}
                                      onMoveDown={idx < focusedTopics.length - 1 ? () => {
                                        const reordered = [...focusedTopics];
                                        [reordered[idx], reordered[idx + 1]] = [reordered[idx + 1], reordered[idx]];
                                        handleReorderTopics(reordered);
                                      } : undefined}
                                    />
                                  ))}
                                </div>
                              ) : (
                                <div className="bg-[#131315] rounded-3xl p-12 text-center border border-[#1E1E22]">
                                  <p className="text-sm text-[#8E8E93] mb-4">No topics found for {focusedTechnology.name}.</p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTopic(null);
                                      setIsTopicModalOpen(true);
                                    }}
                                    className="btn-white px-6 py-2.5 text-xs font-bold shadow-white-button"
                                  >
                                    + Add First Topic
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Mode Content: Learner Mode */}
                      {techMode === 'learner' && (
                        <div className="space-y-4">
                          {loadingTechJourney ? (
                            <div className="flex flex-col items-center justify-center py-24 text-center">
                              <Loader2 className="w-8 h-8 text-white animate-spin mb-3" />
                              <p className="text-xs text-[#71717A]">Opening Learner Track for {focusedTechnology.name}...</p>
                            </div>
                          ) : (
                            <LTModule
                              key={`learner-${focusedTechnology.id}`}
                              user={user}
                              showToast={showToast}
                              onRegisterPlusAction={handleRegisterPlusAction}
                              forcedJourney={activeJourney}
                              initialPage="journeyDetail"
                              onBackToHome={() => {
                                setFocusedTechnologyId(null);
                                setActiveSubjectId('all');
                              }}
                            />
                          )}
                        </div>
                      )}

                      {/* Mode Content: Revision Mode */}
                      {techMode === 'revision' && (
                        <div className="space-y-4">
                          {loadingTechJourney ? (
                            <div className="flex flex-col items-center justify-center py-24 text-center">
                              <Loader2 className="w-8 h-8 text-white animate-spin mb-3" />
                              <p className="text-xs text-[#71717A]">Opening Revision Track for {focusedTechnology.name}...</p>
                            </div>
                          ) : (
                            <LTModule
                              key={`revision-${focusedTechnology.id}`}
                              user={user}
                              showToast={showToast}
                              onRegisterPlusAction={handleRegisterPlusAction}
                              forcedJourney={activeJourney}
                              initialPage="revision"
                              onBackToHome={() => {
                                setFocusedTechnologyId(null);
                                setActiveSubjectId('all');
                              }}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* PRIMARY TECHNOLOGIES DASHBOARD */
                    <>
                      {/* Header with Add Technology button (No date) */}
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <span className="vyaya-section-header">CURRICULUM OVERVIEW</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsSubjectModalOpen(true)}
                          className="btn-white py-2 px-4 text-xs font-bold flex items-center justify-center gap-1.5 self-start sm:self-auto shadow-white-button"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                          <span>Add Tech</span>
                        </button>
                      </div>

                      {/* Top Summary Banner */}
                      <div className="bg-[#131315] rounded-3xl p-6 lg:p-8 border border-[#1E1E22]">
                        <span className="vyaya-section-header">TOTAL TECHNOLOGIES</span>
                        <h2 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight my-2">
                          {subjects.length} Technologies
                        </h2>
                        <p className="text-xs md:text-sm text-[#71717A] mb-6">
                          {topics.length} technical topics mapped with {totalVideosCount} reference recordings &amp; {totalDaysLogged} days logged
                        </p>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-[#1C1C1E]">
                          <div>
                            <span className="vyaya-section-header text-[10px]">TECHNOLOGIES</span>
                            <p className="text-base font-bold text-white">{subjects.length} Active</p>
                          </div>
                          <div>
                            <span className="vyaya-section-header text-[10px]">DAYS LOGGED</span>
                            <p className="text-base font-bold text-amber-400">{totalDaysLogged} Days</p>
                          </div>
                          <div>
                            <span className="vyaya-section-header text-[10px]">RECORDINGS</span>
                            <p className="text-base font-bold text-white flex items-center gap-1.5">
                              <span>{totalVideosCount} Videos</span>
                              {likedVideosCount > 0 && (
                                <span className="text-xs text-rose-400 font-semibold flex items-center gap-0.5">
                                  • <Heart className="w-3 h-3 fill-rose-500 text-rose-500 inline" /> {likedVideosCount}
                                </span>
                              )}
                            </p>
                          </div>
                          <div>
                            <span className="vyaya-section-header text-[10px]">STATUS</span>
                            <p className="text-base font-bold text-emerald-400 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <span>Ready</span>
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Responsive Grid of Technologies */}
                      <div id="curriculum-categories-section">
                        <div className="flex items-center justify-between mb-3">
                          <span className="vyaya-section-header">CURRICULUM CATEGORIES ({displayedSubjects.length})</span>
                          {activeSubjectId !== 'all' && (
                            <button
                              type="button"
                              onClick={() => setActiveSubjectId('all')}
                              className="text-xs text-[#8E8E93] hover:text-white underline font-semibold transition-colors"
                            >
                              Show all technologies
                            </button>
                          )}
                        </div>

                        {displayedSubjects.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
                            {displayedSubjects.map((sub) => {
                              const count = topicCounts[sub.id] || 0;
                              const subTopics = topics.filter(t => t.subject_id === sub.id);
                              const jData = journeysMap[sub.name?.trim().toLowerCase()];
                              const daysLogged = jData?.days_logged || 0;
                              return (
                                <div
                                  key={sub.id}
                                  onClick={() => handleOpenTrainerMode(sub)}
                                  className="bg-[#131315] rounded-3xl p-6 border border-[#1E1E22] hover:border-[#2C2C32] transition-all flex flex-col justify-between card-hover-lift cursor-pointer group/card"
                                >
                                  <div>
                                    <div className="flex items-center justify-between mb-4">
                                      <div className="w-10 h-10 rounded-2xl bg-[#1C1C1F] border border-[#27272A] flex items-center justify-center text-white group-hover/card:border-zinc-500/40 transition-colors">
                                        <Layers className="w-5 h-5" />
                                      </div>
                                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                        <span className="text-[11px] font-bold text-white bg-[#1C1C1F] px-2.5 py-1 rounded-full border border-[#27272A] flex items-center gap-1">
                                          <Presentation className="w-3 h-3 text-amber-400" />
                                          <span>{count} Topics</span>
                                        </span>
                                        {daysLogged > 0 && (
                                          <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 flex items-center gap-1">
                                            <GraduationCap className="w-3 h-3 text-emerald-400" />
                                            <span>{daysLogged}d Logged</span>
                                          </span>
                                        )}
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setDeletingTech({ id: sub.id, name: sub.name });
                                          }}
                                          className="w-8 h-8 rounded-full bg-[#1C1C1F] hover:bg-rose-500/20 border border-[#27272A] hover:border-rose-500/30 flex items-center justify-center text-[#71717A] hover:text-rose-400 transition-colors"
                                          title={`Delete ${sub.name} technology`}
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>

                                    <h4 className="text-lg font-bold text-white mb-1 group-hover/card:text-zinc-100 transition-colors">{sub.name}</h4>
                                    <p className="text-xs text-[#71717A] leading-relaxed mb-4">
                                      {sub.description || 'Core technical training curriculum module.'}
                                    </p>

                                    {/* Preview of first 2 topics in this technology */}
                                    {subTopics.length > 0 && (
                                      <div className="space-y-1.5 mb-4 pt-3 border-t border-[#1C1C1F]">
                                        {subTopics.slice(0, 2).map(st => (
                                          <div key={st.id} className="text-[11px] text-[#A1A1AA] truncate flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-white flex-shrink-0" />
                                            <span className="truncate">{st.title}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  {/* 3 Action Buttons: Learner, Trainer, Revision */}
                                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#1C1C1F]">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenLearnerMode(sub);
                                      }}
                                      className="btn-tactile flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl bg-[#1C1C1F] hover:bg-white hover:text-black text-white text-xs font-bold border border-[#27272A] hover:border-blue-400/40 group shadow-sm"
                                      title={`Learner Mode for ${sub.name}`}
                                    >
                                      <GraduationCap className="w-3.5 h-3.5 text-blue-400 group-hover:text-black transition-colors" />
                                      <span>Learner</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenTrainerMode(sub);
                                      }}
                                      className="btn-tactile flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl bg-[#1C1C1F] hover:bg-white hover:text-black text-white text-xs font-bold border border-[#27272A] hover:border-amber-400/40 group shadow-sm"
                                      title={`Trainer Mode for ${sub.name}`}
                                    >
                                      <Presentation className="w-3.5 h-3.5 text-amber-400 group-hover:text-black transition-colors" />
                                      <span>Trainer</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenRevisionMode(sub);
                                      }}
                                      className="btn-tactile flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl bg-[#1C1C1F] hover:bg-white hover:text-black text-white text-xs font-bold border border-[#27272A] hover:border-purple-400/40 group shadow-sm"
                                      title={`Revision Mode for ${sub.name}`}
                                    >
                                      <Sparkles className="w-3.5 h-3.5 text-purple-400 group-hover:text-black transition-colors" />
                                      <span>Revision</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="bg-[#131315] rounded-3xl p-12 text-center border border-[#1E1E22]">
                            <p className="text-sm text-[#8E8E93] mb-4">No technologies match your search or filter.</p>
                            <button
                              type="button"
                              onClick={() => { setActiveSubjectId('all'); setSearchQuery(''); }}
                              className="btn-white px-6 py-2.5 text-xs font-bold"
                            >
                              View All Technologies
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                </div>
              )}

              {/* ========================================================= */}
              {/* 4. SETTINGS & PROFILE TAB */}
              {/* ========================================================= */}
              {currentTab === 'settings' && (
                <div className="space-y-8 animate-fadeIn">
                  
                  {/* Top Profile Card */}
                  <div className="bg-[#131315] rounded-3xl p-6 border border-[#1E1E22] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#2E2E33] bg-black flex-shrink-0">
                        <img
                          src={user?.avatar_url || localStorage.getItem('classico_user_avatar') || '/trainers/sharath.png'}
                          alt="Profile"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23FFFFFF"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>';
                          }}
                        />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-white">
                          {user?.name || localStorage.getItem('classico_user_name') || 'Santo'}
                        </h3>
                        <p className="text-xs text-[#71717A]">
                          {user?.email || 'santhoshthiruganasekaran@gmail.com'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => setIsProfileModalOpen(true)}
                        className="btn-white py-2 px-4 text-xs font-bold flex items-center gap-1.5"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit Profile</span>
                      </button>
                      <button 
                        onClick={handleSignOut}
                        className="py-2 px-4 rounded-full bg-[#1C1C1F] hover:bg-rose-500/20 text-xs font-bold text-[#A1A1AA] hover:text-rose-400 transition-colors"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>

                  {/* Settings & Preferences Columns */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Preferences Card */}
                    <div className="bg-[#131315] rounded-3xl p-6 border border-[#1E1E22] space-y-4">
                      <span className="vyaya-section-header block">PREFERENCES</span>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                            secureNotes ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' : 'bg-[#1C1C1F] text-[#8E8E93] border border-[#27272A]'
                          }`}>
                            <Lock className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span>Secure Notes</span>
                              {secureNotes && (
                                <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.2 rounded-full border border-amber-500/20">
                                  Active
                                </span>
                              )}
                            </h4>
                            <p className="text-[11px] text-[#71717A]">
                              {secureNotes 
                                ? "All notes blurred & locked • PIN required to turn off" 
                                : "Notes visible • Tap toggle to re-lock"}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            if (secureNotes) {
                              setPinModalMode('unlock');
                              setIsPinModalOpen(true);
                            } else {
                              setPinModalMode('lock');
                              setIsPinModalOpen(true);
                            }
                          }}
                          className={`w-12 h-6 rounded-full transition-colors relative flex-shrink-0 ${secureNotes ? 'bg-white' : 'bg-[#27272A]'}`}
                          title={secureNotes ? "Turn off Secure Notes (PIN required)" : "Turn on Secure Notes (PIN required)"}
                        >
                          <div className={`w-5 h-5 rounded-full transition-transform ${secureNotes ? 'translate-x-6 bg-black' : 'translate-x-0.5 bg-white'}`} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-white">Auto-Capture Video Notes</h4>
                          <p className="text-[11px] text-[#71717A]">Extract timestamps from YouTube links</p>
                        </div>
                        <button
                          onClick={() => setAutoCapture(!autoCapture)}
                          className={`w-12 h-6 rounded-full transition-colors relative ${autoCapture ? 'bg-white' : 'bg-[#27272A]'}`}
                        >
                          <div className={`w-5 h-5 rounded-full transition-transform ${autoCapture ? 'translate-x-6 bg-black' : 'translate-x-0.5 bg-white'}`} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-white">Pitch Black OLED Theme</h4>
                          <p className="text-[11px] text-[#71717A]">Active across mobile & desktop</p>
                        </div>
                        <button
                          onClick={() => setLightTheme(!lightTheme)}
                          className={`w-12 h-6 rounded-full transition-colors relative ${!lightTheme ? 'bg-white' : 'bg-[#27272A]'}`}
                        >
                          <div className={`w-5 h-5 rounded-full transition-transform ${!lightTheme ? 'translate-x-6 bg-black' : 'translate-x-0.5 bg-white'}`} />
                        </button>
                      </div>
                    </div>

                    {/* Data & Security Card */}
                    <div className="bg-[#131315] rounded-3xl p-6 border border-[#1E1E22] space-y-4">
                      <span className="vyaya-section-header block">DATA & BACKUP</span>

                      <div 
                        onClick={() => {
                          const jsonStr = JSON.stringify(topics, null, 2);
                          const blob = new Blob([jsonStr], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'class_references_backup.json';
                          a.click();
                          showToast('Exported references JSON');
                        }}
                        className="flex items-center justify-between p-3 rounded-2xl bg-[#1C1C1F] hover:bg-[#25252A] cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <FileSpreadsheet className="w-4 h-4 text-[#8E8E93]" />
                          <span className="text-xs font-bold text-white">Export Reference Links (JSON)</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#71717A]" />
                      </div>

                      <div 
                        onClick={() => setIsAuthModalOpen(true)}
                        className="flex items-center justify-between p-3 rounded-2xl bg-[#1C1C1F] hover:bg-[#25252A] cursor-pointer transition-colors"
                      >
                        <div>
                          <h4 className="text-xs font-bold text-white">InsForge Auth Session</h4>
                          <p className="text-[11px] text-[#71717A]">PostgreSQL + OAuth connection</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#71717A]" />
                      </div>

                      {/* System Overview */}
                      <div className="pt-2 border-t border-[#1E1E22] grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-2xl bg-[#18181B] border border-[#222226]">
                          <span className="text-[10px] text-[#71717A] uppercase font-bold block">Total Days Logged</span>
                          <span className="text-sm font-bold text-amber-400">{totalDaysLogged} Days</span>
                        </div>
                        <div className="p-3 rounded-2xl bg-[#18181B] border border-[#222226]">
                          <span className="text-[10px] text-[#71717A] uppercase font-bold block">Technologies</span>
                          <span className="text-sm font-bold text-white">{subjects.length} Active</span>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>
              )}
            </>
          )}
        </main>

      </div>

      {/* Video Modal Player with Live Notes Sync */}
      {activeVideo && (
        <VideoModal
          videoData={activeVideo}
          onClose={() => setActiveVideo(null)}
          onUpdateFlow={handleUpdateLearningFlow}
          isSecureNotesLocked={secureNotes}
          onPromptUnlock={handlePromptUnlock}
        />
      )}

      {/* Add / Edit Topic Modal Bottom Sheet */}
      <TopicModal
        isOpen={isTopicModalOpen}
        onClose={() => {
          setIsTopicModalOpen(false);
          setEditingTopic(null);
        }}
        onSave={handleSaveTopic}
        editingTopic={editingTopic}
        subjects={subjects}
        defaultSubjectId={focusedTechnologyId || activeSubjectId}
      />

      {/* Add Technology Modal */}
      <SubjectModal
        isOpen={isSubjectModalOpen}
        onClose={() => setIsSubjectModalOpen(false)}
        onSubjectCreated={(s) => {
          setSubjects(prev => [...prev, s]);
          setActiveSubjectId(s.id);
          showToast(`Technology ${s.name} created!`);
        }}
      />

      {/* Auth Modal with Dedicated Admin Whitelist */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(u) => {
          if (u?.email?.toLowerCase() !== 'santhoshthiruganasekaran@gmail.com') {
            signOut();
            setUser(null);
            showToast('Access Denied: Only santhoshthiruganasekaran@gmail.com is permitted.', 'error');
          } else {
            setUser(u);
            showToast(`Logged in as Santo`);
          }
        }}
      />

      {/* Secure Notes PIN & Mobile Biometric Unlock Modal (PIN / Face ID) */}
      <SecurePinModal
        isOpen={isPinModalOpen}
        mode={pinModalMode}
        onClose={() => setIsPinModalOpen(false)}
        onSuccess={() => {
          if (pinModalMode === 'lock') {
            setSecureNotes(true);
            localStorage.setItem('classico_secure_notes', 'true');
            showToast('Secure Notes locked');
          } else {
            setSecureNotes(false);
            localStorage.setItem('classico_secure_notes', 'false');
            showToast('Secure Notes unlocked');
          }
        }}
      />

      {/* Quick Prompt Warning Modal for Deleting Technology */}
      {deletingTech && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div 
            className="fixed inset-0 -z-10" 
            onClick={() => setDeletingTech(null)} 
          />
          <div className="w-full max-w-md bg-[#131315] border border-[#27272A] rounded-3xl p-6 shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 flex-shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Delete "{deletingTech.name}"?
                </h3>
                <p className="text-xs text-[#71717A]">
                  Quick Warning & Confirmation
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 leading-relaxed flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>
                Permanently deletes this technology track and ALL associated topics, YouTube recordings, notes, and trainer history. This action cannot be undone.
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTech(null)}
                className="px-5 py-2.5 rounded-full bg-[#1C1C1F] hover:bg-[#25252A] text-xs font-bold text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = deletingTech;
                  setDeletingTech(null);
                  await handleDeleteTechnology(target.id, target.name);
                }}
                className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white transition-colors shadow-lg shadow-rose-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Permanently Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Video Reference Modal */}
      <QuickAddVideoModal
        isOpen={Boolean(quickAddVideoTopic)}
        onClose={() => setQuickAddVideoTopic(null)}
        topic={quickAddVideoTopic}
        onAdded={handleVideoReferenceAdded}
      />

      {/* 100% Exact Clone Bottom Navigation Bar (Mobile Only: md:hidden) */}
      <MobileBottomNav
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isInsideTechnology={Boolean(focusedTechnologyId)}
        techMode={techMode}
        onOpenAddSubject={() => setIsSubjectModalOpen(true)}
        onOpenAddTopic={() => {
          setEditingTopic(null);
          setIsTopicModalOpen(true);
        }}
        learnTrackActionTitle={ltPlusTitle}
      />

      {/* User Profile Modal (Avatar upload, edit username, view locked email, sign out) */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        user={user}
        onUpdateUser={(updated) => {
          setUser(updated);
          showToast('Profile updated');
        }}
        onSignOut={handleSignOut}
      />

    </div>
  );
}

