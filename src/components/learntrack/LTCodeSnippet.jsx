import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { 
  Play, 
  Maximize2, 
  Minimize2, 
  Trash2, 
  Copy, 
  Check, 
  FileCode, 
  Terminal, 
  RotateCcw,
  Loader2 
} from 'lucide-react';
import { executeCode } from '../../lib/learntrack';

const TEMPLATES = {
  java: `public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello from LearnTrack Java!");\n  }\n}`,
  python: `print("Hello from LearnTrack Python!")`,
  javascript: `console.log("Hello from LearnTrack JavaScript!");`,
  c: `#include <stdio.h>\n\nint main() {\n  printf("Hello from LearnTrack C!\\n");\n  return 0;\n}`,
  cpp: `#include <iostream>\n\nint main() {\n  std::cout << "Hello from LearnTrack C++!" << std::endl;\n  return 0;\n}`,
  sql: `CREATE TABLE learners (id INT, name TEXT);\nINSERT INTO learners VALUES (1, 'Santo');\nSELECT * FROM learners;`,
  html: `<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    body { font-family: sans-serif; background: #000; color: #fff; text-align: center; padding: 40px; }\n  </style>\n</head>\n<body>\n  <h1>Hello from LearnTrack!</h1>\n</body>\n</html>`
};

export default function LTCodeSnippet({
  snippet,
  onUpdate,
  onDelete
}) {
  const [title, setTitle] = useState(snippet.title || 'untitled');
  const [language, setLanguage] = useState(snippet.language || 'java');
  const [code, setCode] = useState(snippet.code || TEMPLATES[snippet.language || 'java'] || '');
  const [stdin, setStdin] = useState('');
  const [activeTab, setActiveTab] = useState('output'); // 'output' | 'stdin'
  const [output, setOutput] = useState('');
  const [isCompiling, setIsCompiling] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editorHeight, setEditorHeight] = useState(snippet.editor_height || 280);

  useEffect(() => {
    setTitle(snippet.title || 'untitled');
    setLanguage(snippet.language || 'java');
    setCode(snippet.code || TEMPLATES[snippet.language || 'java'] || '');
    if (snippet.editor_height) setEditorHeight(snippet.editor_height);
  }, [snippet.id, snippet.code, snippet.language, snippet.title]);

  const handleTitleChange = (newTitle) => {
    setTitle(newTitle);
    if (onUpdate) onUpdate({ ...snippet, title: newTitle, language, code, editor_height: editorHeight });
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    // If code is empty or matching previous template, load new template
    if (!code.trim() || Object.values(TEMPLATES).includes(code.trim())) {
      const template = TEMPLATES[newLang] || '';
      setCode(template);
      if (onUpdate) onUpdate({ ...snippet, title, language: newLang, code: template, editor_height: editorHeight });
    } else {
      if (onUpdate) onUpdate({ ...snippet, title, language: newLang, code, editor_height: editorHeight });
    }
  };

  const handleCodeChange = (newCode) => {
    setCode(newCode || '');
    if (onUpdate) onUpdate({ ...snippet, title, language, code: newCode || '', editor_height: editorHeight });
  };

  const handleResetTemplate = () => {
    const template = TEMPLATES[language] || '';
    setCode(template);
    if (onUpdate) onUpdate({ ...snippet, title, language, code: template, editor_height: editorHeight });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRun = async () => {
    setIsCompiling(true);
    setActiveTab('output');
    setOutput('Compiling and executing...');

    try {
      if (language === 'html') {
        const previewWin = window.open();
        if (previewWin) {
          previewWin.document.open();
          previewWin.document.write(code);
          previewWin.document.close();
          setOutput('HTML preview rendered in new browser tab.');
        } else {
          setOutput('Popup blocked. Please allow popups to view HTML preview.');
        }
        setIsCompiling(false);
        return;
      }

      const res = await executeCode({ language, code, stdin });
      if (res.stdout) {
        setOutput(res.stdout);
      } else if (res.stderr) {
        setOutput(`[Error]:\n${res.stderr}`);
      } else {
        setOutput('Program executed successfully with no output.');
      }
    } catch (err) {
      setOutput(`Execution failed: ${err.message}`);
    } finally {
      setIsCompiling(false);
    }
  };

  return (
    <div
      className={`bg-[#131315] border border-[#27272A] rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-300 shadow-xl ${
        isFullScreen ? 'fixed inset-2 sm:inset-4 z-50 flex flex-col bg-[#000000]' : 'mb-4 sm:mb-6'
      }`}
    >
      {/* Snippet Header Toolbar */}
      <div className="px-3.5 sm:px-4 py-2.5 sm:py-3 bg-[#18181B] border-b border-[#222226]">
        {/* Mobile Toolbar (sm:hidden) */}
        <div className="sm:hidden space-y-2">
          {/* Row 1: File icon + Title + Language select */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <FileCode className="w-4 h-4 text-zinc-400 flex-shrink-0" />
              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Solution.java"
                className="bg-transparent border-none text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-white/20 rounded px-1.5 py-0.5 flex-1 min-w-0"
              />
            </div>

            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-[#1C1C1F] border border-[#27272A] text-xs font-semibold text-zinc-200 rounded-xl px-2.5 py-1 focus:outline-none focus:border-white/50 flex-shrink-0"
            >
              <option value="java">Java</option>
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="c">C</option>
              <option value="cpp">C++</option>
              <option value="sql">SQL</option>
              <option value="html">HTML</option>
            </select>
          </div>

          {/* Row 2: Secondary buttons on Left, Run button on Right */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#222226]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetTemplate}
                className="p-1.5 rounded-xl hover:bg-[#27272A] text-[#71717A] hover:text-white transition-colors"
                title="Load starter template"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 rounded-xl hover:bg-[#27272A] text-[#71717A] hover:text-white transition-colors flex items-center gap-1 text-xs font-semibold"
                title="Copy code"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setIsFullScreen(!isFullScreen)}
                className="p-1.5 rounded-xl hover:bg-[#27272A] text-[#71717A] hover:text-white transition-colors"
                title={isFullScreen ? 'Exit fullscreen' : 'Fullscreen'}
              >
                {isFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>

              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(snippet.id)}
                  className="p-1.5 rounded-xl hover:bg-rose-500/20 text-[#71717A] hover:text-rose-400 transition-colors"
                  title="Delete snippet"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Prominent Run Button */}
            <button
              type="button"
              onClick={handleRun}
              disabled={isCompiling}
              className="px-4 py-1.5 rounded-xl bg-white text-black hover:bg-zinc-200 font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50 transition-all whitespace-nowrap"
            >
              {isCompiling ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-black stroke-black" />
              )}
              <span>{isCompiling ? 'Running' : 'Run'}</span>
            </button>
          </div>
        </div>

        {/* Desktop Toolbar (hidden sm:flex) */}
        <div className="hidden sm:flex items-center justify-between gap-3">
          {/* Left: Title & Language */}
          <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
            <FileCode className="w-4 h-4 text-zinc-400 flex-shrink-0" />
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Solution.java"
              className="bg-transparent border-none text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-white/20 rounded px-1.5 py-0.5 w-48"
            />

            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-[#1C1C1F] border border-[#27272A] text-xs font-semibold text-zinc-200 rounded-xl px-2.5 py-1 focus:outline-none focus:border-white/50"
            >
              <option value="java">Java</option>
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="c">C</option>
              <option value="cpp">C++</option>
              <option value="sql">SQL</option>
              <option value="html">HTML</option>
            </select>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetTemplate}
              className="p-1.5 rounded-xl hover:bg-[#27272A] text-[#71717A] hover:text-white transition-colors"
              title="Load starter template"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="px-2.5 py-1.5 rounded-xl hover:bg-[#27272A] text-[#71717A] hover:text-white transition-colors flex items-center gap-1.5 text-xs font-semibold"
              title="Copy code"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="p-1.5 rounded-xl hover:bg-[#27272A] text-[#71717A] hover:text-white transition-colors"
              title={isFullScreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(snippet.id)}
                className="p-1.5 rounded-xl hover:bg-rose-500/20 text-[#71717A] hover:text-rose-400 transition-colors ml-1"
                title="Delete snippet"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            {/* RUN BUTTON */}
            <button
              type="button"
              onClick={handleRun}
              disabled={isCompiling}
              className="ml-2 px-3.5 py-1.5 rounded-xl bg-white text-black hover:bg-zinc-200 font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50 transition-all whitespace-nowrap"
            >
              {isCompiling ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-black stroke-black" />
              )}
              <span>{isCompiling ? 'Running' : 'Run'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Monaco Code Editor */}
      <div 
        id={`editor-area-${snippet.id}`}
        style={{ height: isFullScreen ? 'calc(100% - 240px)' : `${editorHeight}px` }} 
        className="w-full relative bg-[#0E0E10]"
      >
        <Editor
          height="100%"
          language={language === 'c' || language === 'cpp' ? 'cpp' : language}
          value={code}
          onChange={handleCodeChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 12.5,
            lineNumbers: 'on',
            lineNumbersMinChars: 3,
            lineDecorationsWidth: 12,
            glyphMargin: false,
            folding: false,
            wordWrap: 'off',
            scrollBeyondLastColumn: 4,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            fontFamily: "'Fira Code', 'JetBrains Mono', Consolas, monospace",
            padding: { top: 10, bottom: 10 },
            scrollbar: {
              horizontal: 'auto',
              horizontalScrollbarSize: 6,
              vertical: 'auto',
              verticalScrollbarSize: 6
            },
            overviewRulerBorder: false,
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true
          }}
        />
      </div>

      {/* Terminal / Output Console */}
      <div className="border-t border-[#222226] bg-[#0E0E10]">
        {/* Terminal Header Tabs */}
        <div className="flex items-center justify-between px-4 py-2 bg-[#141416] border-b border-[#1E1E22]">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('output')}
              className={`text-xs font-semibold flex items-center gap-1.5 transition-all pb-1.5 border-b-2 ${
                activeTab === 'output' ? 'text-white font-bold border-white' : 'text-[#71717A] hover:text-white border-transparent'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Output</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('stdin')}
              className={`text-xs font-semibold flex items-center gap-1.5 transition-all pb-1.5 border-b-2 ${
                activeTab === 'stdin' ? 'text-white font-bold border-white' : 'text-[#71717A] hover:text-white border-transparent'
              }`}
            >
              <span>Stdin (Input)</span>
            </button>
          </div>

          {output && (
            <button
              type="button"
              onClick={() => setOutput('')}
              className="text-[11px] text-[#71717A] hover:text-white pb-1"
            >
              Clear
            </button>
          )}
        </div>

        {/* Tab Body */}
        <div className="p-3 text-xs font-mono max-h-48 overflow-y-auto">
          {activeTab === 'output' ? (
            <pre className="whitespace-pre-wrap text-zinc-300 select-text leading-relaxed">
              {output || 'Click "Run" above to compile and view execution output.'}
            </pre>
          ) : (
            <div>
              <textarea
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="e.g. 5 10"
                rows={3}
                className="w-full bg-[#18181B] border border-[#27272A] rounded-xl p-2.5 text-xs font-mono text-white focus:outline-none focus:border-white/40 resize-none"
              />
              <p className="text-[11px] text-[#71717A] mt-1">
                Each line represents one input entry.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
