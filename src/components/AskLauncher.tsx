'use client';

import { useState, useRef, useEffect, useCallback, type FormEvent } from 'react';
import { ArrowUp, X } from 'lucide-react';
import { resolveByISO3 } from '@/lib/countryRegistry';

/**
 * Ask · the natural-language assistant for ROADMAP.
 *
 * A ROADMAP-branded glyph anchored bottom-right opens a chat. Questions are
 * answered from /api/ask, where Gemini is a language layer over the platform's
 * own sourced dossier and the Communication Feasibility Index (Google Search
 * off, temperature 0, grounded JSON). The thread keeps context so follow-ups
 * work, and each answer lights its countries on the map and lets you open them.
 */

interface Match { iso3: string; name: string; iso2: string }
interface Msg { role: 'user' | 'assistant'; text: string; matches?: Match[] }

interface AskLauncherProps {
    onHighlight?: (iso3s: string[]) => void;
    onOpenCountry?: (name: string, iso3: string) => void;
    /** Right offset override · set when the dossier panel is open so the launcher glides clear of it. */
    offsetRight?: string;
    /** When set, the assistant can also answer about this specific generated strategy. */
    strategyContext?: string;
}

const EXAMPLES = [
    'Which countries are highly receptive (CFI 75+) with high science trust?',
    'What does the CFI score actually measure?',
    'List African countries that have a national space strategy in place.',
];

const STRATEGY_EXAMPLES = [
    'How does the TISA play work here?',
    'Who should carry the message here, and why?',
    'What do the three phases mean?',
];

const Logo = ({ size }: { size: number }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="rm-ask-logo" src="/ROADMAP_WHITE.svg" alt="" width={size} height={size} aria-hidden />
);

export default function AskLauncher({ onHighlight, onOpenCountry, offsetRight, strategyContext }: AskLauncherProps) {
    const strategyMode = !!strategyContext;
    const examples = strategyMode ? STRATEGY_EXAMPLES : EXAMPLES;
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState('');
    const [messages, setMessages] = useState<Msg[]>([]);
    const [pending, setPending] = useState(false);
    const [err, setErr] = useState<'none' | 'not-configured' | 'unavailable'>('none');
    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const threadRef = useRef<HTMLDivElement>(null);

    const close = useCallback(() => { setOpen(false); onHighlight?.([]); }, [onHighlight]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
        window.addEventListener('keydown', onKey);
        const t = window.setTimeout(() => inputRef.current?.focus(), 60);
        return () => { window.removeEventListener('keydown', onKey); window.clearTimeout(t); };
    }, [open, close]);

    /* Keep the thread pinned to the latest message. */
    useEffect(() => {
        threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages, pending]);

    const ask = async (question: string) => {
        const query = question.trim();
        if (!query || pending) return;
        setErr('none');
        setQ('');
        const history = messages.map(m => ({ role: m.role, text: m.text }));
        setMessages(prev => [...prev, { role: 'user', text: query }]);
        setPending(true);
        try {
            const r = await fetch('/api/ask', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: query, history, ...(strategyContext ? { strategy: strategyContext } : {}) }),
            });
            const d = await r.json();
            if (d?.status === 'ok') {
                const matches: Match[] = (d.iso3s as string[]).map(iso3 => {
                    const reg = resolveByISO3(iso3);
                    return { iso3, name: reg?.name ?? iso3, iso2: (reg?.iso2 ?? '').toLowerCase() };
                });
                setMessages(prev => [...prev, { role: 'assistant', text: String(d.answer), matches }]);
                onHighlight?.(matches.map(m => m.iso3));
            } else if (d?.status === 'not-configured') {
                setErr('not-configured');
            } else {
                setErr('unavailable');
            }
        } catch {
            setErr('unavailable');
        } finally {
            setPending(false);
        }
    };

    const onSubmit = (e: FormEvent) => { e.preventDefault(); ask(q); };
    const openCountry = (m: Match) => { onOpenCountry?.(m.name, m.iso3); };

    return (
        <div className="rm-ask" ref={rootRef} data-open={open || undefined} style={offsetRight ? { right: offsetRight } : undefined}>
            {open && (
                <div className="rm-ask-panel" role="dialog" aria-label="Ask the data">
                    <div className="rm-ask-head">
                        <span className="rm-ask-eyebrow"><Logo size={14} /> {strategyMode ? 'Ask about this strategy' : 'Ask the data'}</span>
                        <button type="button" className="rm-ask-close" onClick={close} aria-label="Close">
                            <X size={15} strokeWidth={2.2} />
                        </button>
                    </div>

                    <div className="rm-ask-thread" ref={threadRef} aria-live="polite">
                        {messages.length === 0 && err === 'none' && (
                            <div className="rm-ask-examples">
                                <p className="rm-ask-hint">{strategyMode ? "Answers are grounded in this generated strategy and ROADMAP's data, never the open web." : "Answers come only from ROADMAP's sourced data, never the open web. Ask follow ups freely."}</p>
                                {examples.map(ex => (
                                    <button key={ex} type="button" className="rm-ask-example" onClick={() => ask(ex)}>{ex}</button>
                                ))}
                            </div>
                        )}
                        {messages.map((m, i) => (
                            m.role === 'user' ? (
                                <div key={i} className="rm-ask-msg rm-ask-msg-user">{m.text}</div>
                            ) : (
                                <div key={i} className="rm-ask-msg rm-ask-msg-bot">
                                    <p className="rm-ask-answer">{m.text}</p>
                                    {m.matches && m.matches.length > 0 && onOpenCountry && (
                                        <div className="rm-ask-matches">
                                            {m.matches.map(mt => (
                                                <button key={mt.iso3} type="button" className="rm-ask-chip"
                                                    onClick={() => openCountry(mt)} title={`Open ${mt.name}`}>
                                                    {mt.iso2
                                                        ? <img className="rm-ask-flag" src={`https://flagcdn.com/w20/${mt.iso2}.png`} srcSet={`https://flagcdn.com/w40/${mt.iso2}.png 2x`} alt="" loading="lazy" decoding="async" />
                                                        : <span className="rm-ask-flag" />}
                                                    {mt.name}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )
                        ))}
                        {pending && (
                            <div className="rm-ask-msg rm-ask-msg-bot rm-ask-typing" aria-label="Thinking">
                                <span /><span /><span />
                            </div>
                        )}
                        {err === 'not-configured' && <p className="rm-ask-note">Ask is not switched on yet · a Gemini key is not set on this server.</p>}
                        {err === 'unavailable' && <p className="rm-ask-note">Could not answer that just now · please try again.</p>}
                    </div>

                    <form className="rm-ask-form" onSubmit={onSubmit}>
                        <input
                            ref={inputRef}
                            className="rm-ask-input"
                            type="text"
                            value={q}
                            onChange={e => setQ(e.target.value)}
                            placeholder={messages.length ? 'Ask a follow up…' : (strategyMode ? 'Ask about this strategy…' : 'Ask about any country in plain English…')}
                            aria-label="Ask a question about the data"
                            maxLength={300}
                        />
                        <button type="submit" className="rm-ask-send" disabled={!q.trim() || pending} aria-label="Ask">
                            <ArrowUp size={15} strokeWidth={2.4} />
                        </button>
                    </form>
                </div>
            )}

            <button
                type="button"
                className="rm-ask-launch"
                onClick={() => (open ? close() : setOpen(true))}
                aria-label="Ask the data"
                title="Ask the data in plain English"
            >
                <Logo size={18} />
                <span className="rm-ask-launch-txt">Ask</span>
            </button>

            <style>{`
                .rm-ask { position: fixed; right: 24px; bottom: 24px; z-index: 60; font-family: var(--font-display), system-ui; transition: right 480ms cubic-bezier(0.16,1,0.3,1); }
                .rm-ask-logo { display: block; }

                /* Launcher · navy brand pill */
                .rm-ask-launch {
                    display: flex; align-items: center; gap: 9px;
                    padding: 12px 18px 12px 16px; border-radius: 999px; border: 1px solid #243246;
                    background: linear-gradient(180deg, #1E293B, #0F172A); color: #fff; cursor: pointer;
                    font-size: 13.5px; font-weight: 700; letter-spacing: -0.01em;
                    box-shadow: 0 10px 26px -6px rgba(15,23,42,0.45), inset 0 1px 0 rgba(255,255,255,0.08);
                    transition: transform 200ms cubic-bezier(0.16,1,0.3,1), box-shadow 200ms ease;
                }
                .rm-ask-launch:hover { transform: translateY(-2px); box-shadow: 0 16px 34px -8px rgba(15,23,42,0.5); }
                .rm-ask[data-open] .rm-ask-launch { transform: scale(0.94); opacity: 0.85; }
                .rm-ask-launch-txt { line-height: 1; }

                /* Panel · height adapts to content, capped */
                .rm-ask-panel {
                    position: absolute; right: 0; bottom: 60px; width: 380px; max-width: calc(100vw - 32px);
                    height: auto; max-height: min(560px, calc(100vh - 120px));
                    display: flex; flex-direction: column; overflow: hidden;
                    background: #FFFFFF; border: 1px solid #E6ECF7; border-radius: 22px;
                    box-shadow: 0 32px 80px -16px rgba(15,23,42,0.32), 0 4px 14px rgba(15,23,42,0.06);
                    animation: rm-ask-rise 300ms cubic-bezier(0.16,1,0.3,1) both;
                }
                @keyframes rm-ask-rise { from { opacity: 0; transform: translateY(14px) scale(0.97); } to { opacity: 1; transform: none; } }

                /* Header · navy */
                .rm-ask-head {
                    flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;
                    padding: 14px 14px 14px 18px;
                    background: linear-gradient(180deg, #1E293B, #0F172A); color: #fff;
                }
                .rm-ask-eyebrow { display: flex; align-items: center; gap: 9px; font-size: 13px; font-weight: 700; }
                .rm-ask-close { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 10px; border: 0; background: rgba(255,255,255,0.1); color: #fff; cursor: pointer; transition: background 140ms ease; }
                .rm-ask-close:hover { background: rgba(255,255,255,0.2); }

                /* Thread */
                .rm-ask-thread { flex: 1; min-height: 0; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 12px; background: #FAFBFD; }
                .rm-ask-examples { display: flex; flex-direction: column; gap: 9px; }
                .rm-ask-hint { margin: 0 0 2px; font-size: 12px; line-height: 1.55; color: #64748B; }
                .rm-ask-example {
                    text-align: left; padding: 12px 14px; border-radius: 14px; border: 1px solid #E6ECF7;
                    background: #fff; color: #0F172A; font-size: 12.5px; line-height: 1.45; cursor: pointer;
                    transition: border-color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
                }
                .rm-ask-example:hover { border-color: #B7CBEC; transform: translateY(-1px); box-shadow: 0 6px 16px -4px rgba(15,23,42,0.12); }

                /* Bubbles · navy chrome, blue accent (no purple) */
                .rm-ask-msg { max-width: 88%; font-size: 13px; line-height: 1.55; }
                .rm-ask-msg-user {
                    align-self: flex-end; padding: 10px 14px; border-radius: 16px 16px 5px 16px;
                    background: linear-gradient(180deg, #1D4ED8, #1E40AF); color: #fff; font-weight: 500;
                    box-shadow: 0 4px 12px -2px rgba(29,78,216,0.4);
                }
                .rm-ask-msg-bot { align-self: flex-start; }
                .rm-ask-answer {
                    margin: 0; padding: 12px 15px; border-radius: 16px 16px 16px 5px;
                    background: #fff; border: 1px solid #E6ECF7; color: #1E293B;
                    box-shadow: 0 2px 8px -2px rgba(15,23,42,0.08);
                }
                .rm-ask-matches { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
                .rm-ask-chip {
                    display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px 5px 6px;
                    border-radius: 999px; border: 1px solid #E2E8F0; background: #fff; color: #0F172A;
                    font-size: 11.5px; font-weight: 600; cursor: pointer; transition: border-color 140ms ease, background 140ms ease;
                }
                .rm-ask-chip:hover { border-color: #B7CBEC; background: #F2F6FD; }
                .rm-ask-flag { width: 18px; height: 13px; border-radius: 3px; object-fit: cover; background: #EEF2F7; display: inline-block; }

                /* Typing */
                .rm-ask-typing { display: inline-flex; gap: 4px; padding: 14px 15px; border-radius: 16px 16px 16px 5px; background: #fff; border: 1px solid #E6ECF7; }
                .rm-ask-typing span { width: 6px; height: 6px; border-radius: 50%; background: #9FB2CC; animation: rm-ask-blink 1.2s infinite ease-in-out both; }
                .rm-ask-typing span:nth-child(2) { animation-delay: 0.18s; }
                .rm-ask-typing span:nth-child(3) { animation-delay: 0.36s; }
                @keyframes rm-ask-blink { 0%, 80%, 100% { opacity: 0.25; } 40% { opacity: 1; } }
                .rm-ask-note { margin: 2px 0 0; font-size: 12px; line-height: 1.5; color: #94A3B8; }

                /* Composer */
                .rm-ask-form { flex-shrink: 0; display: flex; gap: 9px; padding: 13px; border-top: 1px solid #EEF2F7; background: #fff; }
                .rm-ask-input {
                    flex: 1; padding: 12px 15px; border-radius: 14px; border: 1px solid #E2E8F0;
                    background: #F8FAFC; color: #0F172A; font-size: 13px; outline: none;
                    transition: border-color 150ms ease, background 150ms ease, box-shadow 150ms ease;
                }
                .rm-ask-input::placeholder { color: #94A3B8; }
                .rm-ask-input:focus { border-color: #1D4ED8; background: #fff; box-shadow: 0 0 0 3px rgba(29,78,216,0.12); }
                .rm-ask-send {
                    flex-shrink: 0; display: grid; place-items: center; width: 42px; height: 42px; border-radius: 14px;
                    border: 0; background: linear-gradient(180deg, #1D4ED8, #1E40AF); color: #fff; cursor: pointer;
                    box-shadow: 0 4px 12px -2px rgba(29,78,216,0.45);
                    transition: opacity 150ms ease, transform 150ms ease;
                }
                .rm-ask-send:disabled { background: #CBD5E1; opacity: 1; cursor: default; box-shadow: none; }
                .rm-ask-send:not(:disabled):hover { transform: translateY(-1px); }

                @media (max-width: 600px) {
                    .rm-ask { right: 14px; bottom: 14px; }
                    .rm-ask-panel { width: calc(100vw - 28px); max-height: 72vh; bottom: 58px; }
                }
            `}</style>
        </div>
    );
}
