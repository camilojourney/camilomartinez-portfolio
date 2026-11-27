'use client';

import { useState, FormEvent, useEffect, useRef } from 'react';
import Image from 'next/image';
import { SKILLS } from '@/data/profile';
import { aiService } from '@/lib/api/config';
import { EMAIL, IDENTITY, OPEN_TO } from '@/lib/site';

interface Message {
    id: number;
    text: string;
    sender: 'user' | 'bot';
}

interface AIQueryResponse {
    status: string;
    data?: {
        response?: string;
        answer?: string;
        history_id?: number;
    };
    message?: string;
}

/**
 * What this chat says when the AI service cannot answer. Every sentence restates the owner's
 * public profile; add nothing the profile does not say.
 */
const STORY = `Camilo is an ${IDENTITY} He studied petroleum engineering in Colombia, worked with data at Torre.ai, co-founded CPS Technology, then started an MS in Business Analytics at Baruch College in New York and began building his own AI projects.`;
const BEFORE_TECH =
    'He studied petroleum engineering at Universidad Industrial de Santander in Colombia. He then worked as a Data Research Analyst at Torre.ai, a recruiting marketplace, and co-founded CPS Technology, a computer-accessories store on Mercado Libre.';
const SKILL_LINES = SKILLS.map(({ title, description }) => `${title}: ${description}.`).join(' ');
const FITNESS = 'For his sleep, recovery and training numbers, see the live Fitness Dashboard at /apps/fitness-dashboard.';
const UNKNOWN = `Here I can tell you about his skills, his story and what he did before tech. ${OPEN_TO}. For anything else, email him at ${EMAIL}.`;

function getBotResponse(question: string): string {
    const q = question.toLowerCase();
    if (q.includes('before tech')) return BEFORE_TECH;
    if (q.includes('skills')) return SKILL_LINES;
    if (q.includes('story') || q.includes('about camilo') || q.includes('who is camilo')) return STORY;
    if (q.includes('sleep')) return FITNESS;
    return UNKNOWN;
}

export default function Chat() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isBotTyping, setIsBotTyping] = useState(false);
    const [useAIService, setUseAIService] = useState(true);
    const messagesEndRef = useRef<null | HTMLDivElement>(null);
    const [animatingMessageIds, setAnimatingMessageIds] = useState<Set<number>>(new Set());

    // Keep the newest message in view inside the chat box. The page itself must never move: on
    // load there is no message yet, and scrolling the page here dragged /about down to the chat.
    useEffect(() => {
        const box = messagesEndRef.current?.parentElement;
        if (messages.length && box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e: FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        const question = input.trim();
        const userMessage: Message = { id: Date.now(), text: question, sender: 'user' };
        setMessages(prev => [...prev, userMessage]);

        setAnimatingMessageIds(prev => {
            const newSet = new Set(prev);
            newSet.add(userMessage.id);
            return newSet;
        });

        setTimeout(() => {
            setAnimatingMessageIds(prev => {
                const newSet = new Set(prev);
                newSet.delete(userMessage.id);
                return newSet;
            });
        }, 500);

        setInput('');
        setIsBotTyping(true);

        try {
            let botResponseText: string;

            if (useAIService) {
                const response = await aiService.query(question, true, 30) as AIQueryResponse;
                botResponseText = response.data?.response || response.data?.answer || 'I received your question but could not generate a proper response.';
            } else {
                botResponseText = getBotResponse(question);
            }

            setTimeout(() => {
                const botMessage: Message = { id: Date.now() + 1, text: botResponseText, sender: 'bot' };
                setMessages(prev => [...prev, botMessage]);

                setAnimatingMessageIds(prev => {
                    const newSet = new Set(prev);
                    newSet.add(botMessage.id);
                    return newSet;
                });

                setTimeout(() => {
                    setAnimatingMessageIds(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(botMessage.id);
                        return newSet;
                    });
                }, 500);

                setIsBotTyping(false);
            }, 800);

        } catch (error) {
            console.error('AI service failed, falling back to hardcoded responses:', error);
            setUseAIService(false);
            const botResponseText = getBotResponse(question);

            setTimeout(() => {
                const botMessage: Message = { id: Date.now() + 1, text: botResponseText, sender: 'bot' };
                setMessages(prev => [...prev, botMessage]);

                setAnimatingMessageIds(prev => {
                    const newSet = new Set(prev);
                    newSet.add(botMessage.id);
                    return newSet;
                });

                setTimeout(() => {
                    setAnimatingMessageIds(prev => {
                        const newSet = new Set(prev);
                        newSet.delete(botMessage.id);
                        return newSet;
                    });
                }, 500);

                setIsBotTyping(false);
            }, 800);
        }
    };

    const handleSuggestion = (text: string) => {
        setInput(text);
        setTimeout(() => {
            const form = document.querySelector('form');
            if (form) form.requestSubmit();
        }, 100);
    };

    return (
        <div className="w-full flex flex-col h-[32rem]">
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5 relative">
                {/* Fade gradient top */}
                <div className="absolute top-0 left-0 right-0 h-6 bg-gradient-to-b from-surface to-transparent pointer-events-none z-10"></div>

                {/* Initial bot message */}
                <div className="flex items-start gap-3 justify-start animate-fade-in">
                    <Image
                        src="/bot.png"
                        alt="Camilo's avatar"
                        width={36}
                        height={36}
                        className="rounded-full border border-line flex-shrink-0"
                    />
                    <div className="bg-surface-2 rounded-2xl rounded-tl-md p-4 max-w-sm">
                        <p className="text-[14px] leading-relaxed">Hey! Ask me about Camilo: his skills, his story, what he built, what he enjoys doing, or what he is looking for.</p>
                    </div>
                </div>

                {/* Message history */}
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} ${animatingMessageIds.has(msg.id) ? 'animate-message-appear' : ''}`}
                    >
                        {msg.sender === 'bot' && (
                            <Image
                                src="/bot.png"
                                alt="Camilo's avatar"
                                width={36}
                                height={36}
                                className="rounded-full border border-line flex-shrink-0"
                            />
                        )}
                        <div className={`${msg.sender === 'user'
                            ? 'bg-ink text-page rounded-2xl rounded-tr-md'
                            : 'bg-surface-2 rounded-2xl rounded-tl-md'
                            } p-4 max-w-md`}>
                            <p className="text-[14px] leading-relaxed">{msg.text}</p>
                        </div>
                        {msg.sender === 'user' && (
                            <div className="w-9 h-9 rounded-full border border-line flex items-center justify-center flex-shrink-0">
                                <svg className="w-4 h-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                                </svg>
                            </div>
                        )}
                    </div>
                ))}

                {/* Typing indicator */}
                {isBotTyping && (
                    <div className="flex items-start gap-3 justify-start animate-fade-in">
                        <Image
                            src="/bot.png"
                            alt="Camilo's avatar"
                            width={36}
                            height={36}
                            className="rounded-full border border-line flex-shrink-0"
                        />
                        <div className="bg-surface-2 rounded-2xl rounded-tl-md p-4">
                            <div className="flex space-x-1.5">
                                <div className="w-1.5 h-1.5 bg-muted rounded-full typing-dot"></div>
                                <div className="w-1.5 h-1.5 bg-muted rounded-full typing-dot" style={{ animationDelay: '0.15s' }}></div>
                                <div className="w-1.5 h-1.5 bg-muted rounded-full typing-dot" style={{ animationDelay: '0.3s' }}></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="border-t border-line p-4 md:p-5">
                <form onSubmit={handleSendMessage} className="w-full">
                    <div className="relative flex items-center gap-3">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask about skills, background, projects..."
                            className="flex-1 rounded-md border border-line-strong bg-page px-4 py-3 text-[14px] text-ink placeholder:text-muted transition-colors focus:border-ink focus:outline-none"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim()}
                            className="btn-primary h-11 w-11 shrink-0 p-3 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Send message"
                        >
                            <svg
                                className="w-4.5 h-4.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
                                />
                            </svg>
                        </button>
                    </div>
                </form>

                {/* Suggested Questions */}
                <div className="mt-3 flex flex-wrap gap-2">
                    <button
                        onClick={() => handleSuggestion('What are his technical skills?')}
                        className="btn-secondary btn-sm"
                    >
                        Technical skills
                    </button>
                    <button
                        onClick={() => handleSuggestion('Tell me about Camilo story')}
                        className="btn-secondary btn-sm"
                    >
                        His story
                    </button>
                    <button
                        onClick={() => handleSuggestion('What did he do before tech?')}
                        className="btn-secondary btn-sm"
                    >
                        Before tech
                    </button>
                </div>
            </div>
        </div>
    );
}
