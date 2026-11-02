import React, { useState } from 'react';
import { 
  FolderTree, 
  Layers, 
  ChevronsUpDown, 
  Plus, 
  Sparkles, 
  BookOpen, 
  FilterX
} from 'lucide-react';
import TopicTreeItem from './TopicTreeItem';

export default function TopicTreeView({ 
  topics = [], 
  subjects = [], 
  activeSubjectId, 
  onSelectSubject, 
  onPlayVideo, 
  onEditTopic, 
  onDeleteTopic, 
  onOpenAddTopic,
  onQuickAddVideo,
  onUpdateFlow,
  onUpdateCodeSnippets,
  onReorderTopics,
  isSecureNotesLocked = false,
  onPromptUnlock
}) {
  // Set of currently expanded topic IDs (by default shrinked/collapsed on mobile UI)
  const [expandedTopicIds, setExpandedTopicIds] = useState(() => {
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 768 : true;
    if (isMobile) {
      // By default on mobile, all topics start shrinked/collapsed
      return new Set();
    }
    const initial = new Set();
    subjects.forEach(sub => {
      const firstTopic = topics.find(t => t.subject_id === sub.id);
      if (firstTopic) initial.add(firstTopic.id);
    });
    return initial;
  });

  // Group topics by subject
  const groupedBySubject = subjects.map(sub => {
    const subTopics = topics.filter(t => t.subject_id === sub.id);
    return {
      subject: sub,
      topics: subTopics
    };
  }).filter(group => {
    if (activeSubjectId !== 'all') {
      return group.subject.id === activeSubjectId;
    }
    return group.topics.length > 0;
  });

  const toggleTopic = (topicId) => {
    setExpandedTopicIds(prev => {
      const next = new Set(prev);
      if (next.has(topicId)) {
        next.delete(topicId);
      } else {
        next.add(topicId);
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">

      {/* Subject Tree Branches */}
      {groupedBySubject.length > 0 ? (
        <div className="space-y-8">
          {groupedBySubject.map(({ subject, topics: subTopics }) => {
            const allSubTopicIds = subTopics.map(t => t.id);
            const isAllExpanded = allSubTopicIds.length > 0 && allSubTopicIds.every(id => expandedTopicIds.has(id));

            const toggleAllForSubject = () => {
              setExpandedTopicIds(prev => {
                const next = new Set(prev);
                if (isAllExpanded) {
                  allSubTopicIds.forEach(id => next.delete(id));
                } else {
                  allSubTopicIds.forEach(id => next.add(id));
                }
                return next;
              });
            };

            return (
              <div key={subject.id} className="space-y-3">
                
                {/* Module Header (Tree Parent Node) */}
                <div className="flex items-center justify-between gap-2 px-1 sm:px-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-white text-black flex items-center justify-center flex-shrink-0 shadow-sm font-bold">
                      <BookOpen className="w-4 h-4 fill-black stroke-black" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider truncate">
                        <span>{subject.name} Tree</span>
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={toggleAllForSubject}
                      className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#1C1C1F] hover:bg-[#25252A] text-[10px] sm:text-[11px] font-semibold text-[#A1A1AA] hover:text-white border border-[#27272A] transition-colors whitespace-nowrap shadow-sm"
                      title={isAllExpanded ? 'Collapse All Topics' : 'Expand All Topics'}
                    >
                      <ChevronsUpDown className="w-3.5 h-3.5 text-[#A1A1AA] flex-shrink-0" />
                      <span>{isAllExpanded ? 'Collapse All' : 'Expand All'}</span>
                    </button>
                    <span className="text-[10px] sm:text-[11px] font-bold text-[#8E8E93] bg-[#131315] px-2.5 sm:px-3 py-1.5 rounded-full border border-[#1E1E22] whitespace-nowrap">
                      {subTopics.length} {subTopics.length === 1 ? 'Topic' : 'Topics'}
                    </span>
                  </div>
                </div>

                {/* Tree Items (Collapsible Children with branch styling) */}
                <div className="space-y-3 pl-1 sm:pl-3 border-l sm:border-l-2 border-[#1E1E22] ml-1 sm:ml-4">
                  {subTopics.length > 0 ? (
                    subTopics.map((topic, index) => (
                      <TopicTreeItem
                        key={topic.id}
                        topic={topic}
                        index={index}
                        subject={subject}
                        isExpanded={expandedTopicIds.has(topic.id)}
                        onToggleExpand={() => toggleTopic(topic.id)}
                        onPlayVideo={onPlayVideo}
                        onEditTopic={onEditTopic}
                        onDeleteTopic={onDeleteTopic}
                        onQuickAddVideo={onQuickAddVideo}
                        onUpdateFlow={onUpdateFlow}
                        onUpdateCodeSnippets={onUpdateCodeSnippets}
                        isSecureNotesLocked={isSecureNotesLocked}
                        onPromptUnlock={onPromptUnlock}
                        isFirst={index === 0}
                        isLast={index === subTopics.length - 1}
                        onMoveUp={onReorderTopics && index > 0 ? () => {
                          const reordered = [...subTopics];
                          [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
                          onReorderTopics(reordered);
                        } : undefined}
                        onMoveDown={onReorderTopics && index < subTopics.length - 1 ? () => {
                          const reordered = [...subTopics];
                          [reordered[index], reordered[index + 1]] = [reordered[index + 1], reordered[index]];
                          onReorderTopics(reordered);
                        } : undefined}
                      />
                    ))
                  ) : (
                    <div className="p-6 rounded-2xl bg-[#161619] border border-[#222226] text-center">
                      <p className="text-xs text-[#71717A] mb-3">No topics added to {subject.name} yet.</p>
                      <button
                        type="button"
                        onClick={onOpenAddTopic}
                        className="btn-white px-4 py-2 text-xs font-bold shadow-white-button"
                      >
                        + Add First Topic
                      </button>
                    </div>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#131315] rounded-3xl p-12 text-center border border-[#1E1E22]">
          <BookOpen className="w-10 h-10 text-[#52525B] mx-auto mb-3" />
          <h4 className="text-base font-bold text-white mb-1">No Topics in this Learning Journey</h4>
          <p className="text-xs text-[#71717A] max-w-sm mx-auto mb-5">
            Start organizing your classes by adding your first topic and video recordings.
          </p>
          <button
            type="button"
            onClick={onOpenAddTopic}
            className="btn-white px-6 py-2.5 text-xs font-bold shadow-white-button"
          >
            + Add First Topic
          </button>
        </div>
      )}

    </div>
  );
}
