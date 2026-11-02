import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Send, 
  RotateCcw, 
  X, 
  CheckCheck, 
  Loader2, 
  Sparkles, 
  Lightbulb, 
  Play, 
  ArrowRight, 
  ArrowLeft,
  CheckCircle2 
} from 'lucide-react';
import { chatWithPam } from '../../lib/learntrack';

export default function LTInterviewPage({
  journey,
  logs = [],
  onBack
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const formatTime = () => {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Fresh greeting on mount
  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        time: formatTime(),
        content: `(smiling) Hi there! I'm Pam Beesley, your technical interview partner. I see you've been revising "${journey?.name || 'this track'}" with your daily notes — that's fantastic!\n\nWhenever you're ready, just say "yes" or "let's start" and I'll begin asking you questions directly tailored to your revision notes. Don't worry, this is a friendly practice session!`
      }
    ]);
  }, [journey?.id, journey?.name]);

  // Auto scroll to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending]);

  // Focus input on mount
  useEffect(() => {
    const t = setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 150);
    return () => clearTimeout(t);
  }, []);

  // Handle mobile visual viewport resize so virtual keyboard doesn't push content offscreen
  useEffect(() => {
    const handleViewportChange = () => {
      if (chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    };
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewportChange);
      window.visualViewport.addEventListener('scroll', handleViewportChange);
    }
    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleViewportChange);
        window.visualViewport.removeEventListener('scroll', handleViewportChange);
      }
    };
  }, []);

  const handleSend = async (customText = null) => {
    const textToSend = customText !== null ? customText : input;
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    const userMessage = { 
      role: 'user', 
      content: trimmed,
      time: formatTime()
    };
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setInput('');
    setIsSending(true);

    try {
      const assistantReply = await chatWithPam({
        journeyName: journey?.name || 'Technical Track',
        logs,
        messages: updatedMessages
      });

      setMessages(prev => [
        ...prev,
        { 
          role: 'assistant', 
          content: assistantReply,
          time: formatTime()
        }
      ]);
    } catch (err) {
      console.error('Pam conversation error:', err);
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: "(thoughtful) Oh, my connection had a tiny hiccup! Could you please repeat that? I'm listening.",
          time: formatTime()
        }
      ]);
    } finally {
      setIsSending(false);
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 50);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleReset = () => {
    setMessages([
      {
        role: 'assistant',
        time: formatTime(),
        content: `(smiling) Fresh start! Ready whenever you are. Say "let's start" to begin a new round!`
      }
    ]);
  };

  const content = (
    <div className="fixed inset-0 z-[100] bg-[#09090B] flex flex-col h-[100dvh] max-h-[100dvh] w-full overflow-hidden select-none animate-fadeIn">
      {/* 
        Full-Face Top Header:
        - Back arrow & Exit icon to return to Revision Page
        - Pam avatar with green active LED indicator
        - Technology badge & online status
        - No global search bars or main headers
      */}
      <header className="bg-[#121215]/95 backdrop-blur-md border-b border-[#1E1E22] px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between shrink-0 pt-[max(0.6rem,env(safe-area-inset-top))]">
        {/* Left Side: Back button + Pam Avatar + Name */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 sm:p-2 rounded-full hover:bg-white/10 text-[#A1A1AA] hover:text-white transition-colors active:scale-95 shrink-0"
            title="Exit Interview and return to Revision Page"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="relative shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border border-white/20 bg-black shadow-md">
              <img 
                src="/pam2.png" 
                alt="Pam Beesley" 
                className="w-full h-full object-cover" 
              />
            </div>
            {/* Crisp glowing green LED light indicator */}
            <span className="absolute bottom-0 right-0 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-[#121215] shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            </span>
          </div>

          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-white truncate leading-tight flex items-center gap-2">
              <span>Pam Beesley</span>
              <span className="hidden xs:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 truncate max-w-[130px]">
                {journey?.name || 'Technical'}
              </span>
            </h2>
            <p className="text-[11px] text-emerald-400 font-medium truncate flex items-center gap-1.5 mt-0.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
              <span>online</span>
              <span className="text-zinc-600">•</span>
              <span className="text-[#8E8E93] font-normal truncate">
                Live Technical Interview
              </span>
            </p>
          </div>
        </div>

        {/* Right Side: Reset & Exit Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="w-8 h-8 rounded-full bg-[#1C1C1F] hover:bg-[#27272A] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors"
            title="Restart interview session"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C1F] hover:bg-rose-500/20 border border-[#2E2E35] hover:border-rose-500/40 text-xs font-bold text-zinc-300 hover:text-rose-300 transition-all active:scale-95 shadow-sm"
            title="Exit Interview to Revision Page"
          >
            <span>Exit</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* 
        Chat Messages Stream:
        - Independent scroll area
        - Crisp readable message bubbles
      */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-8 py-4 space-y-3.5 overscroll-contain bg-[#09090B]">
        {/* Date / Session Divider */}
        <div className="flex justify-center my-1.5">
          <div className="px-3 py-1 rounded-full bg-[#141417] border border-[#222226] text-[10px] font-semibold text-zinc-400 tracking-wider uppercase">
            Today • Mock Technical Interview
          </div>
        </div>

        {messages.map((msg, idx) => {
          const isPam = msg.role === 'assistant';
          return (
            <div
              key={idx}
              className={`flex items-end gap-2 ${
                isPam ? 'justify-start' : 'justify-end'
              }`}
            >
              {isPam && (
                <div className="w-7 h-7 rounded-full overflow-hidden border border-[#27272A] bg-black shrink-0 shadow-sm mb-1">
                  <img src="/pam2.png" alt="Pam" className="w-full h-full object-cover" />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed select-text shadow-md ${
                  isPam
                    ? 'bg-[#18181B] text-zinc-100 border border-[#27272A] rounded-bl-xs'
                    : 'bg-[#24242A] text-white border border-[#32323A] rounded-br-xs ml-auto'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>
                <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-zinc-400 select-none">
                  <span>{msg.time || formatTime()}</span>
                  {!isPam && (
                    <CheckCheck className="w-3.5 h-3.5 text-sky-400 inline" />
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Pam is typing indicator */}
        {isSending && (
          <div className="flex items-end gap-2 justify-start">
            <div className="w-7 h-7 rounded-full overflow-hidden border border-[#27272A] bg-black shrink-0 mb-1">
              <img src="/pam2.png" alt="Pam" className="w-full h-full object-cover" />
            </div>
            <div className="bg-[#18181B] border border-[#27272A] rounded-2xl rounded-bl-xs px-4 py-3 flex items-center gap-1.5 shadow-md">
              <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </main>

      {/* 
        Bottom Input Bar:
        - Quick prompt suggestions carousel
        - Full-width text input with high contrast and clear focus
        - Circular send button
        - Fixed above safe area bottom (never pushed offscreen)
      */}
      <footer className="bg-[#121215] border-t border-[#1E1E22] px-3 sm:px-6 py-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))] shrink-0 space-y-2 z-20 shadow-2xl">
        {/* Quick prompt suggestions chip carousel */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => handleSend("Yes, let's start!")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C1F] hover:bg-[#27272A] border border-[#27272A] text-[11px] font-semibold text-zinc-300 hover:text-white whitespace-nowrap transition-all active:scale-95 shrink-0"
          >
            <Play className="w-3 h-3 text-blue-400 fill-blue-400" />
            <span>"Yes, let's start!"</span>
          </button>
          <button
            type="button"
            onClick={() => handleSend("Can you explain that with an example?")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C1F] hover:bg-[#27272A] border border-[#27272A] text-[11px] font-semibold text-zinc-300 hover:text-white whitespace-nowrap transition-all active:scale-95 shrink-0"
          >
            <Lightbulb className="w-3 h-3 text-amber-400" />
            <span>"Give an example"</span>
          </button>
          <button
            type="button"
            onClick={() => handleSend("Ask another question based on my notes.")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C1F] hover:bg-[#27272A] border border-[#27272A] text-[11px] font-semibold text-zinc-300 hover:text-white whitespace-nowrap transition-all active:scale-95 shrink-0"
          >
            <ArrowRight className="w-3 h-3 text-emerald-400" />
            <span>"Next question"</span>
          </button>
          <button
            type="button"
            onClick={() => handleSend("End interview, how did I do?")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C1F] hover:bg-[#27272A] border border-[#27272A] text-[11px] font-semibold text-zinc-300 hover:text-white whitespace-nowrap transition-all active:scale-95 shrink-0"
          >
            <CheckCircle2 className="w-3 h-3 text-rose-400" />
            <span>"End interview"</span>
          </button>
        </div>

        {/* Text Input Row */}
        <div className="flex items-center gap-2">
          <div className="relative flex items-center bg-[#1C1C1F] border border-[#2A2A30] focus-within:border-white/60 rounded-full px-4 py-2 sm:py-2.5 flex-1 shadow-inner transition-colors">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your answer to Pam..."
              disabled={isSending}
              className="flex-1 bg-transparent border-none text-xs sm:text-sm text-white placeholder-[#71717A] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || isSending}
            className="w-10 h-10 rounded-full bg-white text-black hover:bg-zinc-200 disabled:opacity-30 disabled:hover:bg-white flex items-center justify-center transition-all shrink-0 active:scale-95 shadow-md cursor-pointer"
            title="Send Message"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin text-black" />
            ) : (
              <Send className="w-4 h-4 fill-black stroke-black -translate-x-0.5" />
            )}
          </button>
        </div>
      </footer>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(content, document.body);
}
