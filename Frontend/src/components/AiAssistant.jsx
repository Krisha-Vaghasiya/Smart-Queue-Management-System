
import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Loader2, Bot, User } from 'lucide-react';
import { askAiAssistant } from '../services/aiAssistantService';

const starters = [
  'How do I book a token?',
  'How is my waiting time calculated?',
  'I have frequent headaches. Which department should I visit?',
];

export default function AiAssistant() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I am the QTrack AI Assistant. I can help you book tokens, understand your queue status, find hospital departments and suggest a suitable department based on your symptoms. I cannot provide medical diagnoses or treatment advice.',
    },
  ]);

  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const send = async (text) => {
    const question = (text || input).trim();

    if (!question || busy) return;

    setInput('');

    setMessages((previous) => [
      ...previous,
      { role: 'user', text: question },
    ]);

    setBusy(true);

    try {
      const response = await askAiAssistant(question);

      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          text: response.reply || 'Sorry, I could not answer that just now.',
          fallback: response.fallback,
        },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          text:
            error.response?.data?.message ||
            'The assistant is unavailable right now. Please try again in a moment.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    send();
  };

  return (
    <div className="flex h-[600px] max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

      {/* Header */}
      <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Sparkles size={20} />
        </div>

        <div>
          <h2 className="font-semibold text-gray-900">
            QTrack AI Assistant
          </h2>
          <p className="text-xs text-gray-500">
            Hospital assistance · Not medical advice
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto bg-gray-50/60 px-4 py-5 sm:px-5">

        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex gap-2.5 ${
              message.role === 'user'
                ? 'justify-end'
                : 'justify-start'
            }`}
          >
            {message.role === 'assistant' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <Bot size={17} />
              </div>
            )}

            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                message.role === 'user'
                  ? 'rounded-br-sm bg-blue-600 text-white'
                  : 'rounded-bl-sm border border-gray-200 bg-white text-gray-800'
              }`}
            >
              {message.role === 'assistant' && (
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-blue-600">
                  QTrack Assistant
                </p>
              )}

              <p className="whitespace-pre-wrap">{message.text}</p>

              {message.fallback && (
                <p className="mt-2 text-xs text-amber-600">
                  Limited response: AI service temporarily unavailable.
                </p>
              )}
            </div>

            {message.role === 'user' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                <User size={16} />
              </div>
            )}
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={17} className="animate-spin" />
            QTrack Assistant is thinking...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested questions */}
      {messages.length === 1 && (
        <div className="flex flex-wrap gap-2 border-t border-gray-100 bg-white px-4 pt-3">
          {starters.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => send(starter)}
              disabled={busy}
              className="rounded-full border border-gray-200 px-3 py-2 text-xs text-gray-600 transition hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
            >
              {starter}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-gray-200 bg-white p-3 sm:p-4"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about booking, queues or departments..."
          maxLength={800}
          disabled={busy}
          className="h-11 min-w-0 flex-1 rounded-xl border border-gray-200 px-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
        />

        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          {busy ? (
            <Loader2 size={19} className="animate-spin" />
          ) : (
            <Send size={19} />
          )}
        </button>
      </form>
    </div>
  );
}
