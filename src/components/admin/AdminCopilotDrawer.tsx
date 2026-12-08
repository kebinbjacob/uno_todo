import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { Sparkles, X, Send, Loader2, ShieldCheck, MessageSquare, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';

const QUICK_PROMPTS = [
  'Show recent placed orders',
  'Which products are low on stock?',
  'Summarize 30-day sales & AOV',
  'Generate SEO copy for a Sandalwood & Oud Soy Candle',
  'Show recent AI audit logs',
];

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-boutique-text">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-flamingo-100/70 text-rose-accent font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function FormattedMessage({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: Array<{ type: 'table'; rows: string[][] } | { type: 'line'; line: string }> = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        const row = lines[i]
          .trim()
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        const isSeparator = row.every((c) => /^:?-+:?$/.test(c));
        if (!isSeparator) {
          tableRows.push(row);
        }
        i++;
      }
      i--;
      if (tableRows.length > 0) {
        blocks.push({ type: 'table', rows: tableRows });
      }
    } else {
      blocks.push({ type: 'line', line: lines[i] });
    }
  }

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === 'table') {
          const [header, ...body] = block.rows;
          return (
            <div key={idx} className="overflow-x-auto my-2 rounded-xl border border-flamingo-200 bg-white">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-flamingo-50/80 border-b border-flamingo-200">
                    {header.map((cell, cIdx) => (
                      <th key={cIdx} className="px-2.5 py-1.5 font-semibold text-boutique-text">
                        {renderInlineMarkdown(cell)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-flamingo-100">
                  {body.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-flamingo-50/30">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-2.5 py-1.5 text-boutique-muted">
                          {renderInlineMarkdown(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        const trimmed = block.line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-serif font-bold text-sm text-boutique-text pt-1">
              {renderInlineMarkdown(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-serif font-bold text-[15px] text-boutique-text pt-1">
              {renderInlineMarkdown(trimmed.slice(3))}
            </h3>
          );
        }
        if (/^[-*]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-rose-accent mt-1.5 h-1.5 w-1.5 rounded-full bg-rose-accent shrink-0" />
              <span>{renderInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-semibold text-rose-accent shrink-0">{match?.[1]}</span>
              <span>{renderInlineMarkdown(match?.[2] ?? trimmed)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

interface AdminCopilotDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const AdminCopilotDrawer: React.FC<AdminCopilotDrawerProps> = ({ open, onClose }) => {
  const [input, setInput] = useState('');
  const [confirmedActions, setConfirmedActions] = useState<Record<string, 'confirmed' | 'error'>>({});
  const [confirmingKey, setConfirmingKey] = useState<string | null>(null);
  const [uploadedImages, setUploadedImages] = useState<Record<string, string>>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleImageUpload = async (key: string, file: File) => {
    setUploadingKey(key);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `copilot/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from('product-assets').upload(path, file, {
        upsert: true,
      });
      if (error) throw error;
      const { data } = supabase.storage.from('product-assets').getPublicUrl(path);
      setUploadedImages((prev) => ({ ...prev, [key]: data.publicUrl }));
    } catch (err) {
      console.error('[copilot-upload] Failed:', err);
    } finally {
      setUploadingKey(null);
    }
  };

  const handleConfirmAction = async (
    key: string,
    payload: Record<string, unknown>
  ) => {
    setConfirmingKey(key);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const res = await fetch('/api/admin/copilot/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to confirm action');
      setConfirmedActions((prev) => ({ ...prev, [key]: 'confirmed' }));
    } catch {
      setConfirmedActions((prev) => ({ ...prev, [key]: 'error' }));
    } finally {
      setConfirmingKey(null);
    }
  };

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/admin/copilot/chat',
      headers: async (): Promise<Record<string, string>> => {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        return token ? { Authorization: `Bearer ${token}` } : {};
      },
    }),
  });

  const isLoading = status === 'submitted' || status === 'streaming';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    await sendMessage({ text: trimmed });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-white h-full shadow-2xl border-l border-flamingo-100 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-flamingo-100 flex items-center justify-between bg-flamingo-50/50">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-rose-accent text-white flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif text-base font-bold text-boutique-text leading-tight">
                UNO TODO Copilot
              </h3>
              <p className="text-[11px] text-boutique-muted flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                Admin Privileges · HITL Enabled
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-boutique-muted hover:text-boutique-text hover:bg-flamingo-100/60"
            aria-label="Close Copilot"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="space-y-4 py-6">
              <div className="text-center space-y-1.5">
                <MessageSquare className="h-8 w-8 text-flamingo-300 mx-auto" />
                <p className="text-sm font-semibold text-boutique-text">
                  Ask about orders, stock, or customer replies
                </p>
                <p className="text-xs text-boutique-muted">
                  Press <kbd className="px-1.5 py-0.5 rounded bg-flamingo-50 border border-flamingo-200 text-[10px]">Ctrl+K</kbd> anytime to toggle.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-boutique-light">
                  Quick Actions
                </p>
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage({ text: prompt })}
                    className="w-full text-left px-3 py-2 rounded-xl border border-flamingo-100 bg-flamingo-50/40 hover:bg-flamingo-50 text-xs text-boutique-text transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    m.role === 'user'
                      ? 'bg-rose-accent text-white text-[13px] leading-relaxed'
                      : 'bg-flamingo-50/70 border border-flamingo-100 text-boutique-text'
                  }`}
                >
                  {m.parts.map((part, idx) => {
                    if (part.type === 'text') {
                      return m.role === 'user' ? (
                        <span key={idx}>{part.text}</span>
                      ) : (
                        <FormattedMessage key={idx} text={part.text} />
                      );
                    }
                    const p = part as {
                      type: string;
                      state?: string;
                      output?: {
                        requiresConfirmation?: boolean;
                        action?: string;
                        orderId?: string;
                        orderNumber?: string;
                        transactionRef?: string;
                        newStatus?: string;
                        name?: string;
                        description?: string;
                        basePrice?: number;
                        stockQuantity?: number;
                        categorySlug?: string;
                        isHamperEligible?: boolean;
                      };
                    };
                    if (p.output?.requiresConfirmation && p.output.action === 'createProduct' && p.output.name) {
                      const actionKey = `${m.id}-${idx}`;
                      const state = confirmedActions[actionKey];
                      return (
                        <div
                          key={idx}
                          className="mt-2 p-3 rounded-xl bg-white border border-flamingo-200 space-y-2 text-xs"
                        >
                          <p className="font-semibold text-boutique-text">
                            Publish New Product
                          </p>
                          <p className="font-medium text-rose-accent">{p.output.name}</p>
                          <p className="text-boutique-muted line-clamp-3">{p.output.description}</p>
                          <p className="text-boutique-text">
                            Price: <span className="font-semibold">₹{p.output.basePrice}</span> · Stock:{' '}
                            <span className="font-semibold">{p.output.stockQuantity ?? 25}</span>
                          </p>
                          <div className="flex items-center gap-2">
                            {uploadedImages[actionKey] && (
                              <img
                                src={uploadedImages[actionKey]}
                                alt={p.output.name}
                                className="h-10 w-10 rounded-lg object-cover border border-flamingo-200"
                              />
                            )}
                            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-flamingo-200 bg-flamingo-50/50 hover:bg-flamingo-50 text-[11px] font-medium text-boutique-text cursor-pointer">
                              <ImagePlus className="h-3.5 w-3.5 text-rose-accent" />
                              <span>
                                {uploadingKey === actionKey
                                  ? 'Uploading...'
                                  : uploadedImages[actionKey]
                                    ? 'Change Photo'
                                    : 'Upload Product Pic'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                disabled={uploadingKey === actionKey || state === 'confirmed'}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleImageUpload(actionKey, file);
                                }}
                              />
                            </label>
                          </div>
                          {state === 'confirmed' ? (
                            <p className="text-emerald-600 font-semibold">Product published to catalog!</p>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              disabled={confirmingKey === actionKey || uploadingKey === actionKey}
                              onClick={() =>
                                handleConfirmAction(actionKey, {
                                  action: 'createProduct',
                                  name: p.output!.name,
                                  description: p.output!.description,
                                  basePrice: p.output!.basePrice,
                                  stockQuantity: p.output!.stockQuantity,
                                  categorySlug: p.output!.categorySlug,
                                  isHamperEligible: p.output!.isHamperEligible,
                                  imageUrl: uploadedImages[actionKey],
                                })
                              }
                            >
                              {confirmingKey === actionKey ? 'Publishing...' : 'Publish Product'}
                            </Button>
                          )}
                          {state === 'error' && (
                            <p className="text-red-600">Failed to publish product. Please retry.</p>
                          )}
                        </div>
                      );
                    }
                    if (p.output?.requiresConfirmation && p.output.orderId && p.output.newStatus) {
                      const actionKey = `${m.id}-${idx}`;
                      const state = confirmedActions[actionKey];
                      return (
                        <div
                          key={idx}
                          className="mt-2 p-3 rounded-xl bg-white border border-flamingo-200 space-y-2 text-xs"
                        >
                          <p className="font-semibold text-boutique-text">
                            Confirm Payment &amp; Status Update
                          </p>
                          <p className="text-boutique-muted">
                            Order <span className="font-semibold text-boutique-text">{p.output.orderNumber || p.output.orderId}</span> →{' '}
                            <span className="font-semibold text-rose-accent uppercase">{p.output.newStatus}</span>
                          </p>
                          {state === 'confirmed' ? (
                            <p className="text-emerald-600 font-semibold">Confirmed &amp; updated.</p>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              disabled={confirmingKey === actionKey}
                              onClick={() =>
                                handleConfirmAction(actionKey, {
                                  orderId: p.output!.orderId!,
                                  orderNumber: p.output!.orderNumber,
                                  transactionRef: p.output!.transactionRef,
                                  newStatus: p.output!.newStatus!,
                                })
                              }
                            >
                              {confirmingKey === actionKey ? 'Updating...' : 'Confirm & Execute'}
                            </Button>
                          )}
                          {state === 'error' && (
                            <p className="text-red-600">Failed to update order. Please retry.</p>
                          )}
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-boutique-muted px-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-accent" />
              Thinking...
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error.message || 'Unable to reach AI Copilot. Check your API keys in .env.'}
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-3 border-t border-flamingo-100 bg-white flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about orders, stock, or drafts..."
            className="flex-1 h-10 px-3.5 rounded-xl border border-flamingo-200 bg-flamingo-50/40 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-flamingo-300"
          />
          <Button type="submit" size="sm" disabled={isLoading || !input.trim()} className="h-10 px-3.5">
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>
      </div>
    </div>
  );
};
