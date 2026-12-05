import { useRef, useState } from 'react';
import { api, ApiError, type ChatAnswer } from '../../api/client';
import { RichText } from './RichText';
import { Button } from './Button';

interface Message {
  id: number;
  question: string;
  answer: string;
  source: ChatAnswer['source'];
  failed?: boolean;
}

const EXAMPLES = [
  'Чем заменить яйца в омлете?',
  'Чем заменить молоко в блинах?',
  'Что вместо сливочного масла в выпечке?',
];

const sourceLabel: Record<ChatAnswer['source'], string> = {
  llm: 'Ответ модели',
  expert: 'Подобрано по базе продуктов',
  fallback: 'Справочник замен',
};

export const AIChatBox = () => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const nextId = useRef(1);

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question || loading) return;

    setQuery('');
    setLoading(true);

    try {
      const res = await api.chatSuggest(question);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          question,
          answer: res.answer,
          source: res.source ?? 'expert',
        },
      ]);
    } catch (e) {
      const message =
        e instanceof ApiError ? e.message : 'Не удалось получить ответ. Попробуйте ещё раз.';
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          question,
          answer: message,
          source: 'fallback',
          failed: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative mx-auto mb-14 w-full max-w-4xl overflow-hidden rounded-4xl border border-ink-100 bg-white p-6 shadow-card sm:p-9">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-100/60 blur-2xl"
      />

      <div className="relative">
        <div className="mb-6 flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-fade text-2xl shadow-glow"
          >
            👨‍🍳
          </span>
          <div>
            <h3 className="font-display text-xl font-extrabold text-ink-900 sm:text-2xl">
              Умный помощник
            </h3>
            <p className="mt-1 text-sm text-ink-500">
              Подскажет, чем заменить ингредиент, и объяснит, как это отразится на вкусе.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(query);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Например: чем заменить яйца в омлете?"
            aria-label="Вопрос о замене ингредиента"
            disabled={loading}
            className="field-base flex-1"
          />
          <Button type="submit" isLoading={loading} disabled={!query.trim()} className="shrink-0">
            Спросить
          </Button>
        </form>

        {messages.length === 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => void ask(example)}
                className="rounded-full border border-ink-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                {example}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="mt-5 flex items-center gap-2 text-sm text-ink-500">
            <span className="flex gap-1" aria-hidden="true">
              <span className="h-2 w-2 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-brand-400" />
            </span>
            Подбираем замену…
          </div>
        )}

        {messages.length > 0 && (
          <div className="mt-6 space-y-4">
            {messages.map((message) => (
              <div key={message.id} className="space-y-2">
                <p className="text-sm font-semibold text-ink-800">{message.question}</p>
                <div
                  className={`rounded-2xl border p-4 ${
                    message.failed
                      ? 'border-red-100 bg-red-50 text-red-700'
                      : 'border-brand-100 bg-cream-100 text-ink-700'
                  }`}
                >
                  <RichText text={message.answer} className="text-sm" />
                  {!message.failed && (
                    <p className="mt-3 border-t border-brand-100/70 pt-2 text-[11px] font-medium uppercase tracking-wide text-brand-600/80">
                      {sourceLabel[message.source]}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
