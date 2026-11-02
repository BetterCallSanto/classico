import React, { useState, useEffect } from 'react';
import { Code, Plus, Sparkles, Terminal } from 'lucide-react';
import LTCodeSnippet from './learntrack/LTCodeSnippet';

export default function TrainerCodeSnippets({
  topicId,
  codeSnippetsEnabled = false,
  codeSnippets = [],
  onUpdateSnippets,
  isSecureNotesLocked = false,
  onPromptUnlock
}) {
  const [enabled, setEnabled] = useState(Boolean(codeSnippetsEnabled));
  const [snippets, setSnippets] = useState(Array.isArray(codeSnippets) ? codeSnippets : []);

  useEffect(() => {
    setEnabled(Boolean(codeSnippetsEnabled));
    setSnippets(Array.isArray(codeSnippets) ? codeSnippets : []);
  }, [codeSnippetsEnabled, codeSnippets]);

  const handleToggle = (newEnabled) => {
    setEnabled(newEnabled);
    let updatedSnippets = snippets;
    if (newEnabled && snippets.length === 0) {
      updatedSnippets = [
        {
          id: `snip-${Date.now()}`,
          title: 'Solution.java',
          language: 'java',
          code: '',
          editor_height: 280
        }
      ];
      setSnippets(updatedSnippets);
    }
    if (onUpdateSnippets) {
      onUpdateSnippets(topicId, {
        code_snippets_enabled: newEnabled,
        code_snippets: updatedSnippets
      });
    }
  };

  const handleUpdateSnippet = (updatedSnippet) => {
    const updated = snippets.map(s => s.id === updatedSnippet.id ? updatedSnippet : s);
    setSnippets(updated);
    if (onUpdateSnippets) {
      onUpdateSnippets(topicId, {
        code_snippets_enabled: enabled,
        code_snippets: updated
      });
    }
  };

  const handleDeleteSnippet = (snippetId) => {
    const updated = snippets.filter(s => s.id !== snippetId);
    setSnippets(updated);
    if (onUpdateSnippets) {
      onUpdateSnippets(topicId, {
        code_snippets_enabled: enabled,
        code_snippets: updated
      });
    }
  };

  const handleAddSnippet = () => {
    const newSnippet = {
      id: `snip-${Date.now()}`,
      title: `Snippet_${snippets.length + 1}.java`,
      language: 'java',
      code: '',
      editor_height: 280
    };
    const updated = [...snippets, newSnippet];
    setSnippets(updated);
    if (onUpdateSnippets) {
      onUpdateSnippets(topicId, {
        code_snippets_enabled: true,
        code_snippets: updated
      });
    }
  };

  return (
    <div className="relative space-y-3 p-3 sm:p-4 rounded-2xl bg-[#161619] border border-[#222226] w-full overflow-hidden">
      {/* Header with Title and Toggle */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
            <Code className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-white tracking-tight truncate">
                Interactive Code Snippets
              </span>
              {enabled && (
                <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full whitespace-nowrap">
                  {snippets.length} {snippets.length === 1 ? 'snippet' : 'snippets'}
                </span>
              )}
            </div>
            <p className="text-[10px] sm:text-[11px] text-[#71717A] truncate">
              Full Monaco editor with multi-language execution & console
            </p>
          </div>
        </div>

        {/* Toggle Switch */}
        <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => handleToggle(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-[#27272A] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-white peer-checked:after:bg-black"></div>
        </label>
      </div>

      {/* Snippet Editor Body */}
      {enabled && (
        <div className="pt-2 border-t border-[#1E1E22] space-y-4 animate-fadeIn">
          {snippets.length > 0 ? (
            <div className="space-y-4 -mx-1 sm:mx-0">
              {snippets.map((snip) => (
                <LTCodeSnippet
                  key={snip.id}
                  snippet={snip}
                  onUpdate={handleUpdateSnippet}
                  onDelete={handleDeleteSnippet}
                />
              ))}

              <button
                type="button"
                onClick={handleAddSnippet}
                className="w-full py-2.5 rounded-2xl border border-dashed border-[#2E2E35] hover:border-white/40 text-xs font-bold text-zinc-300 hover:text-white flex items-center justify-center gap-2 bg-[#18181B] hover:bg-[#1E1E22] transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add Another Code Snippet</span>
              </button>
            </div>
          ) : (
            <div className="py-6 px-4 rounded-xl border border-dashed border-[#27272A] text-center bg-[#18181B]/50">
              <Terminal className="w-6 h-6 text-[#71717A] mx-auto mb-2" />
              <p className="text-xs text-[#71717A] mb-3">Code snippets enabled, but none added yet.</p>
              <button
                type="button"
                onClick={handleAddSnippet}
                className="btn-white px-4 py-2 text-xs font-bold shadow-white-button"
              >
                + Add First Code Snippet
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

