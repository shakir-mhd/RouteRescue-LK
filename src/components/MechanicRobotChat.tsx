'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, Trash2, X } from 'lucide-react';
import { Message } from './ui';

interface MechanicRobotChatProps {
  userRole: 'driver' | 'mechanic';
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

const HELP = {
  driver: {
    intro: 'Tell me what is wrong with your vehicle, and I will give you safe first steps.',
    questions: ['My engine is overheating', 'How do I change a flat tyre safely?', 'My battery is dead', 'I ran out of fuel on the highway'],
  },
  mechanic: {
    intro: 'Ask me about finding faults, repairs and workshop safety.',
    questions: ['How do I diagnose code P0300?', 'How do I test an alternator?', 'Jack and stand safety checklist', 'Steps to replace brake pads'],
  },
};

// The AI writes **bold** words; show them as real bold text
const formatText = (text: string) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );

export default function MechanicRobotChat({ userRole }: MechanicRobotChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const help = HELP[userRole];

  useEffect(() => {
    if (isOpen) endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, isOpen, isLoading, error]);

  const ask = async (conversation: ChatMessage[]) => {
    const answerId = nextId.current++;
    setMessages(conversation);
    setIsLoading(true);
    setError('');
    let answer = '';
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: conversation.map(({ role, content }) => ({ role, content })), userRole }),
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Rescue AI is not available right now. Please try again.');
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        answer += decoder.decode(value, { stream: !done });
        if (answer.trim()) setMessages([...conversation, { id: answerId, role: 'assistant', content: answer }]);
        if (done) break;
      }
      if (!answer.trim()) throw new Error('No answer arrived. Please try again.');
    } catch (err) {
      console.error('Rescue AI error:', err);
      const message = err instanceof Error ? err.message : '';
      setError(message === 'Failed to fetch' || !message ? 'No internet connection. Please try again.' : message);
    } finally {
      setIsLoading(false);
    }
  };

  const send = (question: string) => {
    const content = question.trim();
    if (!content || isLoading) return;
    setText('');
    ask([...messages, { id: nextId.current++, role: 'user', content }]);
  };

  const retry = () => {
    const lastQuestion = messages.findLastIndex((m) => m.role === 'user');
    if (lastQuestion >= 0) ask(messages.slice(0, lastQuestion + 1));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close Rescue AI' : 'Open Rescue AI'}
        className={`fixed right-4 z-[1050] grid h-14 w-14 cursor-pointer place-items-center rounded-full border border-accent-orange/60 bg-slate-900 text-accent-orange shadow-xl shadow-slate-950/60 transition hover:bg-slate-800 active:scale-95 sm:bottom-6 sm:right-6 ${
          userRole === 'driver' ? 'bottom-40' : 'bottom-24'
        }`}
      >
        {isOpen ? (
          <X size={24} />
        ) : (
          <span className="flex flex-col items-center">
            <Bot size={24} />
            <span className="text-xs font-bold leading-none">AI</span>
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label="Rescue AI"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onKeyDown={(e) => e.key === 'Escape' && setIsOpen(false)}
            className="fixed inset-x-3 bottom-3 top-16 z-[1060] flex flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl sm:inset-x-auto sm:bottom-24 sm:right-6 sm:top-auto sm:h-[36rem] sm:max-h-[calc(100dvh-8rem)] sm:w-96"
          >
            <header className="flex items-center gap-2 border-b border-slate-800 p-3 pl-4">
              <Bot size={22} className="text-accent-orange" />
              <h2 className="flex-grow text-base font-bold">Rescue AI</h2>
              {messages.length > 0 && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setMessages([]);
                    setError('');
                  }}
                  aria-label="Clear chat"
                  title="Clear chat"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  <Trash2 size={18} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-slate-300 hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </header>

            <div aria-live="polite" className="flex-grow space-y-3 overflow-y-auto p-4 text-sm leading-relaxed">
              {messages.length === 0 && (
                <>
                  <p className="text-slate-300">{help.intro}</p>
                  <p className="text-xs text-slate-400">AI can make mistakes. In an emergency, call first: ambulance 1990, fire 110, police 119.</p>
                  <div className="space-y-2 pt-2">
                    {help.questions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => send(q)}
                        className="min-h-11 w-full cursor-pointer rounded-xl border border-slate-700 px-4 py-2 text-left font-medium hover:border-accent-orange hover:bg-slate-800"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 ${
                    m.role === 'user' ? 'ml-auto bg-accent-orange font-medium text-slate-950' : 'bg-slate-800'
                  }`}
                >
                  {formatText(m.content)}
                </div>
              ))}
              {isLoading && messages.at(-1)?.role === 'user' && <p role="status" className="text-slate-400">Rescue AI is thinking...</p>}
              {error && (
                <Message kind="error">
                  {error}
                  <button type="button" onClick={retry} className="mt-1 block cursor-pointer font-semibold text-amber-400 hover:underline">Try again</button>
                </Message>
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(text);
              }}
              className="flex gap-2 border-t border-slate-800 p-3"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={1000}
                aria-label="Your question"
                placeholder="Type your question"
                className="min-w-0 flex-grow rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-base placeholder:text-slate-500 focus:border-accent-orange focus:outline-none"
              />
              <button
                type="submit"
                disabled={!text.trim() || isLoading}
                aria-label="Send"
                className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-xl bg-accent-orange text-slate-950 hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={18} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
