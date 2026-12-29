import { useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { sampleChat } from '@/data/samples';
import type { ChatMessage } from '@/types';

const suggestions = [
  'What should I focus on today?',
  'Summarize my week',
  'Break down my Mobile App MVP into next steps',
];

export function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(sampleChat);
  const [input, setInput] = useState('');

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { id: `u${Date.now()}`, role: 'user', text: trimmed },
      {
        id: `a${Date.now()}`,
        role: 'assistant',
        text: 'The assistant is not connected yet — this is a preview of the interface. Once the AI integration is complete in a later phase, I will answer using your real tasks, projects and notes.',
      },
    ]);
    setInput('');
  };

  return (
    <div className="flex h-[calc(100vh-11rem)] animate-fade-up flex-col lg:h-[calc(100vh-10rem)]">
      <PageHeader
        title="AI Assistant"
        subtitle="Ask anything about your projects, tasks and plans."
        actions={
          <Badge tone="accent">
            <Sparkles size={12} />
            Preview mode
          </Badge>
        }
      />

      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  msg.role === 'user'
                    ? 'bg-white/[0.08] text-ink-muted'
                    : 'bg-accent/15 text-accent shadow-glow'
                }`}
              >
                {msg.role === 'user' ? <User size={15} /> : <Bot size={15} />}
              </span>
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'rounded-tr-sm bg-accent/15 text-ink'
                    : 'rounded-tl-sm bg-white/[0.05] text-ink-muted'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-white/[0.06] p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-ink-muted transition-colors duration-200 hover:border-accent/30 hover:text-accent"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask your assistant anything…"
              className="flex-1 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm text-ink placeholder:text-ink-faint focus:border-accent/40 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-navy-deep shadow-glow transition-all duration-200 hover:brightness-110 active:scale-95"
            >
              <Send size={17} />
            </button>
          </form>
        </div>
      </Card>
    </div>
  );
}
