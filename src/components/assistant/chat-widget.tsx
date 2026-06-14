'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { ChatMessage } from './chat-message'
import { getStarterQuestions } from '@/lib/assistant/page-context'

interface Message {
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
}

interface UsageInfo {
  remaining: number
  limit: number
  resetsAt: string
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [usage, setUsage] = useState<UsageInfo | null>(null)
  const [limitReached, setLimitReached] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname() ?? '/'
  const starters = useMemo(() => getStarterQuestions(pathname), [pathname])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(query: string) {
    const trimmed = query.trim()
    if (!trimmed || loading || limitReached) return

    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }])
    setLoading(true)

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, pathname }),
      })

      const data = await res.json()

      if (res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.answer, sources: data.sources },
        ])
        if (data.usage) {
          setUsage(data.usage)
          if (data.usage.remaining <= 0) {
            setLimitReached(true)
          }
        }
      } else if (res.status === 429 && data.error === 'daily_limit_reached') {
        setLimitReached(true)
        setUsage({ remaining: 0, limit: 0, resetsAt: data.resetsAt ?? 'midnight UTC' })
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `You've used your free questions for today. Resets at ${data.resetsAt ?? 'midnight UTC'}.`,
          },
        ])
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.message || data.error || 'Something went wrong.' },
        ])
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Failed to connect to the assistant.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await send(input)
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-[hsl(var(--fg))] text-[hsl(var(--bg))] shadow-lg transition-transform hover:scale-105"
        aria-label="Open assistant"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </button>
    )
  }

  const showCounter = usage !== null
  const isWarning = showCounter && usage.remaining > 0 && usage.remaining <= 2
  const counterText = limitReached
    ? `You've used your free questions for today. Resets at ${usage?.resetsAt ?? 'midnight UTC'}.`
    : usage
    ? `${usage.remaining} of ${usage.limit} questions remaining today`
    : ''

  return (
    <div className="fixed bottom-3 right-3 z-50 flex h-[90vh] max-h-[500px] w-[95vw] max-w-[380px] flex-col overflow-hidden rounded-xl border border-[hsl(var(--border-hover))] bg-[hsl(var(--bg))] shadow-2xl sm:bottom-6 sm:right-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[hsl(var(--border-base))] px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-[hsl(var(--fg))]">Assistant</h3>
          <p className="text-xs text-[hsl(var(--fg-muted))]">Ask about anything on Prototype Studio</p>
        </div>
        <button onClick={() => setIsOpen(false)} className="text-[hsl(var(--fg-muted))] hover:text-[hsl(var(--fg-secondary))]">
          ✕
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="mt-10 flex flex-col items-center gap-4 text-center">
            <p className="text-sm text-[hsl(var(--fg-faint))]">
              Ask anything about AI coding tools, the course, or the platform — or try one of these:
            </p>
            <div className="flex flex-col gap-2 w-full">
              {starters.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => send(s.query)}
                  disabled={loading || limitReached}
                  className="rounded-lg border border-[hsl(var(--border-base))] bg-[hsl(var(--bg-subtle))] px-3 py-2 text-left text-xs text-[hsl(var(--fg-secondary))] transition-colors hover:border-[hsl(var(--border-hover))] hover:text-[hsl(var(--fg))] disabled:opacity-50"
                >
                  <span className="font-mono-data text-[9px] tracking-wider uppercase text-[hsl(var(--fg-faint))]">
                    Try
                  </span>{' '}
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg, i) => (
          <ChatMessage key={i} {...msg} />
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-xl bg-[hsl(var(--bg-subtle))] px-4 py-3 text-sm text-[hsl(var(--fg-muted))]">
              Thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Usage counter */}
      {showCounter && (
        <div
          className={`border-t border-[hsl(var(--border-base))] px-4 py-2 text-xs ${
            limitReached
              ? 'text-amber-600'
              : isWarning
              ? 'text-amber-600'
              : 'text-[hsl(var(--fg-muted))]'
          }`}
          aria-live="polite"
        >
          {counterText}
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t border-[hsl(var(--border-base))] p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={limitReached ? 'Daily limit reached' : 'Ask a question...'}
            className="flex-1 rounded-lg border border-[hsl(var(--border-base))] bg-[hsl(var(--bg-subtle))] px-3 py-2 text-sm text-[hsl(var(--fg))] placeholder:text-[hsl(var(--fg-faint))] focus:border-[hsl(var(--border-hover))] focus:outline-none disabled:opacity-50"
            disabled={loading || limitReached}
          />
          <button
            type="submit"
            disabled={loading || limitReached || !input.trim()}
            className="rounded-lg bg-[hsl(var(--fg))] px-3 py-2 text-sm font-medium text-[hsl(var(--bg))] disabled:opacity-50"
          >
            →
          </button>
        </div>
      </form>
    </div>
  )
}
