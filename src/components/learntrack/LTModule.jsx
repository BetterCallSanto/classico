import React, { useState, useEffect } from 'react';
import LTHomePage from './LTHomePage';
import LTJourneyDetail from './LTJourneyDetail';
import LTCreateLog from './LTCreateLog';
import LTRevisionPage from './LTRevisionPage';
import LTInterviewPage from './LTInterviewPage';
import { 
  getJourneys, 
  createJourney, 
  updateJourney, 
  deleteJourney 
} from '../../lib/learntrack';

export default function LTModule({
  user,
  showToast = () => {},
  onRegisterPlusAction,
  forcedJourney = null,
  initialPage = 'home',
  onBackToHome = null
}) {
  const [viewState, setViewState] = useState({
    page: forcedJourney ? (initialPage || 'journeyDetail') : 'home', // 'home' | 'journeyDetail' | 'createLog' | 'revision' | 'interview'
    journey: forcedJourney || null,
    log: null,
    existingLogs: []
  });

  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (forcedJourney) {
      setViewState(prev => ({
        ...prev,
        page: initialPage || 'journeyDetail',
        journey: forcedJourney,
        log: null
      }));
    }
  }, [forcedJourney?.id, initialPage]);

  // Load journeys on mount
  const loadJourneys = async () => {
    try {
      setLoading(true);
      const data = await getJourneys();
      setJourneys(data);
    } catch (err) {
      console.error('Failed to load journeys:', err);
      showToast('Failed to load learning journeys', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJourneys();
  }, []);

  // Journey CRUD
  const handleCreateJourney = async ({ name, description }) => {
    try {
      const created = await createJourney({
        name,
        description,
        userId: user?.id || null
      });
      setJourneys(prev => [created, ...prev]);
      showToast(`Journey "${name}" created!`, 'success');
      return created;
    } catch (err) {
      showToast('Could not create journey', 'error');
      throw err;
    }
  };

  const handleRenameJourney = async (id, { name, description }) => {
    try {
      const updated = await updateJourney(id, { name, description });
      setJourneys(prev => prev.map(j => j.id === id ? { ...j, ...updated } : j));
      showToast('Journey updated', 'success');
    } catch (err) {
      showToast('Could not update journey', 'error');
    }
  };

  const handleDeleteJourney = async (id) => {
    try {
      await deleteJourney(id);
      setJourneys(prev => prev.filter(j => j.id !== id));
      showToast('Journey deleted', 'success');
    } catch (err) {
      showToast('Could not delete journey', 'error');
    }
  };

  // Internal Navigation Handlers
  const handleOpenLogs = (journey, initialFilter = '') => {
    setViewState({
      page: 'journeyDetail',
      journey,
      log: null,
      existingLogs: [],
      initialFilter
    });
  };

  const handleOpenRevision = (journey) => {
    setViewState({
      page: 'revision',
      journey,
      log: null,
      existingLogs: []
    });
  };

  const handleCreateLog = (journey, existingLogs = []) => {
    setViewState({
      page: 'createLog',
      journey,
      log: null,
      existingLogs
    });
  };

  const handleEditLog = (journey, log, existingLogs = []) => {
    setViewState({
      page: 'createLog',
      journey,
      log,
      existingLogs
    });
  };

  const handleOpenInterview = (journey, logs = [], returnPage = 'revision') => {
    setViewState(prev => ({
      ...prev,
      page: 'interview',
      journey,
      log: null,
      existingLogs: logs,
      returnPage: returnPage || 'revision',
      interviewSessionId: Date.now()
    }));
  };

  const handleBackToJourneys = () => {
    if (onBackToHome) {
      onBackToHome();
      return;
    }
    loadJourneys();
    setViewState({
      page: 'home',
      journey: null,
      log: null,
      existingLogs: []
    });
  };

  const handleBackToJourneyDetail = () => {
    setViewState(prev => ({
      ...prev,
      page: 'journeyDetail',
      log: null
    }));
  };

  const handleLogSaved = () => {
    showToast('Day log saved successfully!', 'success');
    handleBackToJourneyDetail();
  };

  // Dynamic Mobile Plus Action Handler based on active LearnTrack view
  useEffect(() => {
    const handleMobilePlus = () => {
      if (viewState.page === 'home') {
        window.dispatchEvent(new CustomEvent('lt-open-create-journey'));
      } else if (viewState.page === 'journeyDetail' && viewState.journey) {
        handleCreateLog(viewState.journey);
      } else if (viewState.page === 'revision' && viewState.journey) {
        handleCreateLog(viewState.journey);
      } else if (viewState.page === 'createLog') {
        window.dispatchEvent(new CustomEvent('lt-trigger-save-log'));
      }
    };

    window.addEventListener('lt-mobile-plus', handleMobilePlus);

    if (onRegisterPlusAction) {
      let title = 'Log New Day';
      if (viewState.page === 'home') title = 'New Learning Journey';
      else if (viewState.page === 'createLog') title = 'Save Day Log';
      else if (viewState.journey) title = `Log Day for ${viewState.journey.name}`;
      onRegisterPlusAction(null, title);
    }

    return () => {
      window.removeEventListener('lt-mobile-plus', handleMobilePlus);
    };
  }, [viewState.page, viewState.journey?.id, viewState.journey?.name]);

  // Render subpage based on internal view state
  if (viewState.page === 'journeyDetail' && viewState.journey) {
    return (
      <LTJourneyDetail
        journey={viewState.journey}
        initialFilter={viewState.initialFilter}
        onBack={handleBackToJourneys}
        onCreateLog={handleCreateLog}
        onEditLog={handleEditLog}
        onOpenRevision={handleOpenRevision}
        onOpenInterview={(j, l) => handleOpenInterview(j, l, 'journeyDetail')}
      />
    );
  }

  if (viewState.page === 'createLog' && viewState.journey) {
    return (
      <LTCreateLog
        journey={viewState.journey}
        log={viewState.log}
        existingLogs={viewState.existingLogs}
        onBack={handleBackToJourneyDetail}
        onSaved={handleLogSaved}
      />
    );
  }

  if (viewState.page === 'revision' && viewState.journey) {
    return (
      <LTRevisionPage
        journey={viewState.journey}
        onBack={handleBackToJourneys}
        onOpenInterview={(j, l) => handleOpenInterview(j, l, 'revision')}
      />
    );
  }

  if (viewState.page === 'interview' && viewState.journey) {
    return (
      <LTInterviewPage
        key={`interview-${viewState.interviewSessionId || 'default'}`}
        journey={viewState.journey}
        logs={viewState.existingLogs}
        onBack={() => {
          setViewState(prev => ({
            ...prev,
            page: prev.returnPage || 'revision',
            log: null
          }));
        }}
      />
    );
  }

  return (
    <LTHomePage
      journeys={journeys}
      onCreateJourney={handleCreateJourney}
      onOpenLogs={handleOpenLogs}
      onOpenRevision={handleOpenRevision}
      onRenameJourney={handleRenameJourney}
      onDeleteJourney={handleDeleteJourney}
      loading={loading}
    />
  );
}
