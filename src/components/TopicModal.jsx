import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Plus, Trash2, Heart, Edit2, Check, Code } from 'lucide-react';
import { extractYouTubeId, getYouTubeThumbnail } from '../utils/youtube';
import TrainerCodeSnippets from './TrainerCodeSnippets';

export default function TopicModal({ 
  isOpen, 
  onClose, 
  onSave, 
  editingTopic, 
  subjects = [], 
  trainers = [],
  defaultSubjectId
}) {
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Class Flow / Agenda bullet points (Enter-to-add)
  const [learningFlow, setLearningFlow] = useState([]);
  const [newFlowPoint, setNewFlowPoint] = useState('');
  const [editingFlowIndex, setEditingFlowIndex] = useState(null);
  const [editingFlowText, setEditingFlowText] = useState('');

  // Interactive code snippets toggle and list
  const [codeSnippetsEnabled, setCodeSnippetsEnabled] = useState(false);
  const [codeSnippets, setCodeSnippets] = useState([]);

  // Dynamic list of YouTube video references, each with a tagged trainer and Instagram like toggle
  const [videos, setVideos] = useState([
    {
      id: 'vid-1',
      youtube_url: '',
      trainer_id: '',
      is_liked: false,
      timestamp_hint: ''
    }
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (editingTopic) {
      setSubjectId(editingTopic.subject_id || '');
      setTitle(editingTopic.title || '');
      setDescription(editingTopic.description || '');
      setLearningFlow(Array.isArray(editingTopic.learning_flow) ? editingTopic.learning_flow : []);
      setCodeSnippetsEnabled(Boolean(editingTopic.code_snippets_enabled || editingTopic.code_snippets?.length > 0));
      setCodeSnippets(Array.isArray(editingTopic.code_snippets) ? editingTopic.code_snippets : []);
      setEditingFlowIndex(null);
      setEditingFlowText('');

      const refs = editingTopic.video_references || [];
      if (refs.length > 0) {
        setVideos(refs.map((r, i) => ({
          id: r.id || `vid-${i}`,
          youtube_url: r.youtube_url || '',
          trainer_id: null,
          is_liked: Boolean(r.is_liked || r.priority === 'liked'),
          timestamp_hint: r.timestamp_hint || ''
        })));
      } else {
        setVideos([
          {
            id: 'vid-1',
            youtube_url: '',
            trainer_id: null,
            is_liked: false,
            timestamp_hint: ''
          }
        ]);
      }
    } else {
      setSubjectId(defaultSubjectId && defaultSubjectId !== 'all' ? defaultSubjectId : subjects[0]?.id || '');
      setTitle('');
      setDescription('');
      setLearningFlow([]);
      setNewFlowPoint('');
      setCodeSnippetsEnabled(false);
      setCodeSnippets([]);
      setEditingFlowIndex(null);
      setEditingFlowText('');

      setVideos([
        {
          id: 'vid-1',
          youtube_url: '',
          trainer_id: null,
          is_liked: false,
          timestamp_hint: ''
        }
      ]);
    }
    setErrorMsg('');
  }, [editingTopic, isOpen, defaultSubjectId, subjects]);

  if (!isOpen) return null;

  // Video list management
  const addVideoRow = () => {
    setVideos(prev => [
      ...prev,
      {
        id: `vid-${Date.now()}`,
        youtube_url: '',
        trainer_id: null,
        is_liked: false,
        timestamp_hint: ''
      }
    ]);
  };

  const removeVideoRow = (index) => {
    if (videos.length <= 1) return;
    setVideos(prev => prev.filter((_, i) => i !== index));
  };

  const updateVideoRow = (index, field, value) => {
    setVideos(prev => prev.map((v, i) => i === index ? { ...v, [field]: value } : v));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter a topic title.');
      return;
    }
    if (!subjectId) {
      setErrorMsg('Please select a technology.');
      return;
    }

    const validVideos = videos.filter(v => v.youtube_url && v.youtube_url.trim());
    if (validVideos.length === 0) {
      setErrorMsg('Please enter at least one valid YouTube reference video.');
      return;
    }

    const references = validVideos.map((v, index) => ({
      tier: String(index + 1),
      is_liked: Boolean(v.is_liked),
      priority: v.is_liked ? 'liked' : 'normal',
      youtube_url: v.youtube_url.trim(),
      trainer_id: null,
      timestamp_hint: v.timestamp_hint?.trim() || null
    }));

    try {
      setIsSubmitting(true);
      setErrorMsg('');
      await onSave({
        id: editingTopic?.id,
        subject_id: subjectId,
        title,
        description,
        notes: null, // Paragraph notes replaced by learning_flow list
        learning_flow: learningFlow,
        code_snippets_enabled: codeSnippetsEnabled,
        code_snippets: codeSnippets,
        references
      });
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to save topic.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-md">
      <div className="fixed inset-0 -z-10" onClick={onClose} />

      <div className="w-full sm:max-w-2xl bg-[#131315] border-t sm:border border-[#26262A] rounded-t-[32px] sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[92vh] sm:h-auto sm:max-h-[90vh] animate-slideUp">
        
        {/* Drag Pill for Mobile */}
        <div className="pt-2.5 pb-1 sm:hidden">
          <div className="w-10 h-1 bg-[#3A3A40] rounded-full mx-auto" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1E1E22]">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">
              {editingTopic ? 'Edit Topic' : 'Add Topic Reference'}
            </h2>
            <p className="text-xs text-[#71717A]">
              Add YouTube recordings and configure class flow points
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1C1C1F] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Technology & Title */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="vyaya-section-header block mb-1.5">
                Technology *
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                required
                className="w-full px-3.5 py-3 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs sm:text-sm text-white focus:outline-none focus:border-white transition-colors"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="vyaya-section-header block mb-1.5">
                Topic Title *
              </label>
              <input
                type="text"
                placeholder="e.g. Loops & Arrays"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-4 py-3 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs sm:text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-white transition-colors"
              />
            </div>
          </div>

          {/* Summary */}
          <div>
            <label className="vyaya-section-header block mb-1.5">
              Topic Summary (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Core concepts"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs sm:text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-white transition-colors"
            />
          </div>

          {/* ================================================================= */}
          {/* TRAINER'S CLASS FLOW & PREP NOTES (Interactive Enter-to-Add List) */}
          {/* ================================================================= */}
          <div className="p-4 rounded-3xl bg-[#18181B] border border-[#222226] space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="vyaya-section-header block">
                Class Flow (Enter-to-Add)
              </label>
              <span className="text-[10px] text-[#71717A]">
                {learningFlow.length} points
              </span>
            </div>

            <div className="relative flex items-center gap-2">
              <input
                type="text"
                placeholder="e.g. Explain for-each syntax"
                value={newFlowPoint}
                onChange={(e) => setNewFlowPoint(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (newFlowPoint.trim()) {
                      setLearningFlow(prev => [...prev, newFlowPoint.trim()]);
                      setNewFlowPoint('');
                    }
                  }
                }}
                className="w-full pl-3.5 pr-14 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-xl text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-white transition-colors"
              />
              {newFlowPoint.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    if (newFlowPoint.trim()) {
                      setLearningFlow(prev => [...prev, newFlowPoint.trim()]);
                      setNewFlowPoint('');
                    }
                  }}
                  className="absolute right-1.5 px-2.5 py-1 rounded-lg bg-white text-black text-[10px] font-bold hover:bg-zinc-200 transition-colors"
                >
                  Add
                </button>
              )}
            </div>

            {learningFlow.length > 0 && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {learningFlow.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#1C1C1F] border border-[#27272A] text-xs text-zinc-200">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="w-5 h-5 rounded-md bg-[#27272A] text-[10px] font-mono flex items-center justify-center text-zinc-400 flex-shrink-0">
                        {idx + 1}
                      </span>
                      {editingFlowIndex === idx ? (
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <input
                            type="text"
                            value={editingFlowText}
                            onChange={(e) => setEditingFlowText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (editingFlowText.trim()) {
                                  setLearningFlow(prev => prev.map((p, i) => i === idx ? editingFlowText.trim() : p));
                                  setEditingFlowIndex(null);
                                  setEditingFlowText('');
                                }
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                setEditingFlowIndex(null);
                                setEditingFlowText('');
                              }
                            }}
                            autoFocus
                            className="w-full py-1 px-2 rounded-lg bg-[#27272A] border border-white/50 text-xs text-white focus:outline-none"
                            placeholder="Edit class note..."
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editingFlowText.trim()) {
                                setLearningFlow(prev => prev.map((p, i) => i === idx ? editingFlowText.trim() : p));
                                setEditingFlowIndex(null);
                                setEditingFlowText('');
                              }
                            }}
                            className="p-1 rounded-md text-emerald-400 hover:bg-emerald-500/20"
                            title="Save"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFlowIndex(null);
                              setEditingFlowText('');
                            }}
                            className="p-1 rounded-md text-[#71717A] hover:bg-[#25252A]"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span 
                          onDoubleClick={() => {
                            setEditingFlowIndex(idx);
                            setEditingFlowText(item);
                          }}
                          className="text-xs text-zinc-200 leading-relaxed break-words flex-1 cursor-text hover:text-white"
                          title="Double-click to edit note"
                        >
                          {item}
                        </span>
                      )}
                    </div>
                    {editingFlowIndex !== idx && (
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFlowIndex(idx);
                            setEditingFlowText(item);
                          }}
                          className="text-[#71717A] hover:text-white p-1"
                          title="Edit note"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setLearningFlow(prev => prev.filter((_, i) => i !== idx))}
                          className="text-[#71717A] hover:text-rose-400 p-1"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ================================================================= */}
          {/* INTERACTIVE CODE SNIPPETS (Toggle to Enable for this Topic) */}
          {/* ================================================================= */}
          <div className="pt-2">
            <TrainerCodeSnippets
              topicId={editingTopic?.id || 'new-topic'}
              codeSnippetsEnabled={codeSnippetsEnabled}
              codeSnippets={codeSnippets}
              onUpdateSnippets={(_, { code_snippets_enabled, code_snippets: updated }) => {
                setCodeSnippetsEnabled(code_snippets_enabled);
                setCodeSnippets(updated);
              }}
            />
          </div>

          {/* ================================================================= */}
          {/* REFERENCE VIDEOS (Multiple Videos with Tagged Trainer for Each) */}
          {/* ================================================================= */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="vyaya-section-header">
                Video Reference Recordings ({videos.length})
              </span>
              <button
                type="button"
                onClick={addVideoRow}
                className="text-xs font-bold text-white hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Video</span>
              </button>
            </div>

            <div className="space-y-4">
              {videos.map((vid, idx) => {
                const videoId = extractYouTubeId(vid.youtube_url);
                const thumb = videoId ? getYouTubeThumbnail(videoId, 'mq') : null;

                return (
                  <div 
                    key={vid.id || idx}
                    className="p-4 rounded-3xl bg-[#18181B] border border-[#222226] space-y-3.5"
                  >
                    {/* Row Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#1C1C1F] border border-[#27272A] text-white text-xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-bold text-white">
                          Video Recording #{idx + 1}
                        </span>
                      </div>

                      {videos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeVideoRow(idx)}
                          className="p-1 rounded-xl bg-[#1C1C1F] hover:bg-rose-500/20 text-[#71717A] hover:text-rose-400 transition-colors"
                          title="Remove video"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* YouTube URL */}
                    <div>
                      <label className="text-[11px] font-semibold text-[#8E8E93] block mb-1">
                        YouTube URL *
                      </label>
                      <input
                        type="url"
                        placeholder="e.g. https://youtu.be/..."
                        value={vid.youtube_url}
                        onChange={(e) => updateVideoRow(idx, 'youtube_url', e.target.value)}
                        required={idx === 0}
                        className="w-full px-3.5 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-white focus:outline-none focus:border-white transition-colors"
                      />
                    </div>

                    {/* Timestamp Hint & Like Toggle */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="text-[11px] font-semibold text-[#8E8E93] block mb-1">
                          Timestamp Hint (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 05:30 - 24:00"
                          value={vid.timestamp_hint}
                          onChange={(e) => updateVideoRow(idx, 'timestamp_hint', e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#1C1C1F] border border-[#27272A] rounded-2xl text-xs text-white focus:outline-none focus:border-white transition-colors"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-[#8E8E93] block mb-1">
                          Bookmark / Like
                        </label>
                        <button
                          type="button"
                          onClick={() => updateVideoRow(idx, 'is_liked', !vid.is_liked)}
                          className={`w-full py-2.5 px-3.5 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
                            vid.is_liked
                              ? 'bg-rose-500/15 border-rose-500/40 text-rose-400 shadow-sm'
                              : 'bg-[#1C1C1F] border-[#27272A] text-[#8E8E93] hover:text-white'
                          }`}
                        >
                          <Heart className={`w-4 h-4 transition-transform ${
                            vid.is_liked ? 'fill-rose-500 text-rose-500 scale-110' : 'text-[#71717A]'
                          }`} />
                          <span>{vid.is_liked ? 'Liked' : 'Like'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Thumbnail Preview */}
                    {thumb && (
                      <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#1C1C1F] border border-[#27272A]">
                        <img src={thumb} alt="Preview" className="w-16 aspect-video rounded-xl object-cover bg-black" />
                        <div className="text-xs">
                          <p className="text-white font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Valid YouTube Recording</span>
                          </p>
                          <p className="text-[#71717A] text-[10px] font-mono">ID: {videoId}</p>
                        </div>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>

            {/* Add Another Video Button */}
            <button
              type="button"
              onClick={addVideoRow}
              className="w-full py-3 rounded-2xl border border-dashed border-[#27272A] hover:border-white text-xs font-bold text-[#A1A1AA] hover:text-white flex items-center justify-center gap-2 transition-all bg-[#141416]/50"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Another Video Reference</span>
            </button>
          </div>

          {/* Sticky Full-Width White Submit Button */}
          <div className="pt-2 sticky bottom-0 bg-[#131315]/95 backdrop-blur-md pb-6 sm:pb-3 pb-[max(1.5rem,env(safe-area-inset-bottom,1.5rem))] z-10 border-t border-[#1C1C1F]/60">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-white w-full py-3.5 rounded-full text-xs font-bold tracking-tight shadow-lg transition-transform active:scale-98 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving Topic...' : editingTopic ? 'SAVE TOPIC' : 'ADD TOPIC'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
