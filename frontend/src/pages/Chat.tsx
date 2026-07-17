import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Plus, Trash2, Send, Bot, User as UserIcon,
  MessageSquare, Loader2, ExternalLink, ChevronRight,
  PanelLeftClose, PanelLeftOpen
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { chat as chatApi } from '../api/client';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import type { ChatSession, Message, SourceCitation } from '../types';

function SourceCard({ source }: { source: SourceCitation }) {
  return (
    <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/50 text-xs">
      <ExternalLink className="w-3 h-3 text-indigo-400 mt-0.5 flex-shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold text-indigo-300 truncate">{source.document_name}</p>
        <p className="text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">{source.chunk_text}</p>
        <p className="text-slate-600 mt-1">Relevance: {Math.round(source.score * 100)}%</p>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.sender === 'user';
  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className={`flex gap-3 animate-fade-in ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1
        ${isUser
          ? 'bg-gradient-to-br from-indigo-500 to-purple-600'
          : 'bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-600'
        }`}>
        {isUser
          ? <UserIcon className="w-4 h-4 text-white" />
          : <Bot className="w-4 h-4 text-indigo-400" />
        }
      </div>

      <div className={`flex-1 max-w-[80%] space-y-2 ${isUser ? 'items-end flex flex-col' : ''}`}>
        {/* Bubble */}
        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed
          ${isUser
            ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-tr-sm'
            : 'bg-slate-800/80 border border-slate-700/50 text-slate-200 rounded-tl-sm'
          }`}>
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div className="prose prose-sm prose-invert max-w-none
              [&_p]:mb-2 [&_p:last-child]:mb-0
              [&_code]:bg-slate-900 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-indigo-300 [&_code]:text-xs
              [&_pre]:bg-slate-900 [&_pre]:border [&_pre]:border-slate-700 [&_pre]:rounded-lg [&_pre]:p-3 [&_pre]:my-2
              [&_ul]:pl-4 [&_ul]:space-y-1 [&_ol]:pl-4 [&_ol]:space-y-1
              [&_li]:marker:text-indigo-400
              [&_strong]:text-white [&_h1]:text-white [&_h2]:text-white [&_h3]:text-white">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Sources */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="w-full space-y-1.5">
            <p className="text-xs text-slate-500 font-medium flex items-center gap-1">
              <ChevronRight className="w-3 h-3" /> Sources
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {message.sources.map((src, i) => (
                <SourceCard key={i} source={src} />
              ))}
            </div>
          </div>
        )}

        <p className={`text-xs text-slate-600 ${isUser ? 'text-right' : ''}`}>
          {formatTime(message.timestamp)}
        </p>
      </div>
    </div>
  );
}

export function Chat() {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoadingSessions, setIsLoadingSessions] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  const loadSessions = useCallback(async () => {
    try {
      const res = await chatApi.listSessions();
      setSessions(res.data);
    } catch {
      showToast('Failed to load sessions', 'error');
    } finally {
      setIsLoadingSessions(false);
    }
  }, [showToast]);

  useEffect(() => { loadSessions(); }, [loadSessions]);

  // Auto-refresh sessions every 10 seconds for live title updates
  useEffect(() => {
    const interval = setInterval(() => {
      chatApi.listSessions().then(res => {
        setSessions(res.data);
        if (activeSession) {
          const updated = res.data.find((s: ChatSession) => s.id === activeSession.id);
          if (updated && updated.title !== activeSession.title) {
            setActiveSession(updated);
          }
        }
      }).catch(() => {});
    }, 10000);
    return () => clearInterval(interval);
  }, [activeSession]);

  const loadMessages = useCallback(async (sessionId: number) => {
    setIsLoadingMessages(true);
    setMessages([]);
    try {
      const res = await chatApi.getMessages(sessionId);
      setMessages(res.data);
    } catch {
      showToast('Failed to load messages', 'error');
    } finally {
      setIsLoadingMessages(false);
    }
  }, [showToast]);

  const handleSelectSession = (session: ChatSession) => {
    setActiveSession(session);
    loadMessages(session.id);
  };

  const handleNewChat = async () => {
    try {
      const res = await chatApi.createSession();
      const newSession = res.data;
      setSessions(prev => [newSession, ...prev]);
      setActiveSession(newSession);
      setMessages([]);
    } catch {
      showToast('Failed to create chat session', 'error');
    }
  };

  const handleDeleteSession = async (e: React.MouseEvent, session: ChatSession) => {
    e.stopPropagation();
    try {
      await chatApi.deleteSession(session.id);
      setSessions(prev => prev.filter(s => s.id !== session.id));
      if (activeSession?.id === session.id) {
        setActiveSession(null);
        setMessages([]);
      }
      showToast('Chat deleted', 'success');
    } catch {
      showToast('Failed to delete chat', 'error');
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isSending || !activeSession) return;
    const content = input.trim();
    setInput('');

    // Optimistic user message
    const tempMsg: Message = {
      id: Date.now(),
      sender: 'user',
      content,
      sources: null,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempMsg]);
    setIsSending(true);

    try {
      const res = await chatApi.sendMessage(activeSession.id, content);
      const aiMessage: Message = {
        id: Date.now() + 1,
        sender: 'ai',
        content: res.data.response,
        sources: res.data.sources,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMessage]);

      // Update session title if it changed
      const sessionRes = await chatApi.listSessions();
      setSessions(sessionRes.data);
      const updated = sessionRes.data.find(s => s.id === activeSession.id);
      if (updated) setActiveSession(updated);
    } catch {
      showToast('Failed to send message', 'error');
      setMessages(prev => prev.filter(m => m.id !== tempMsg.id));
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <div className="h-[calc(100vh-6rem)] lg:h-[calc(100vh-4rem)] flex gap-0 animate-fade-in">
      {/* Session Sidebar — Collapsible */}
      <div
        className={`flex-shrink-0 flex flex-col glass-card overflow-hidden transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'w-72 opacity-100 border-r border-slate-700/50' : 'w-0 opacity-0 border-none'}`}
        style={{ minWidth: sidebarOpen ? '18rem' : '0' }}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-700/50 flex items-center justify-between">
          <h2 className="font-semibold text-white text-sm whitespace-nowrap">Conversations</h2>
          <div className="flex items-center gap-1.5">
            <Button size="sm" onClick={handleNewChat} className="!px-2.5 !py-1.5">
              <Plus className="w-4 h-4" />
            </Button>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all"
              title="Close sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoadingSessions ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner size="sm" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs">No conversations yet</p>
            </div>
          ) : (
            sessions.map(session => (
              <div
                key={session.id}
                onClick={() => handleSelectSession(session)}
                className={`group flex items-center gap-2.5 p-3 rounded-xl cursor-pointer transition-all duration-200
                  ${activeSession?.id === session.id
                    ? 'bg-indigo-500/20 border border-indigo-500/30'
                    : 'hover:bg-slate-800/60 border border-transparent'
                  }`}
              >
                <MessageSquare className={`w-4 h-4 flex-shrink-0 ${activeSession?.id === session.id ? 'text-indigo-400' : 'text-slate-500'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white truncate">{session.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{formatDate(session.created_at)}</p>
                </div>
                <button
                  onClick={(e) => handleDeleteSession(e, session)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Spacer when sidebar is open */}
      {sidebarOpen && <div className="w-4 flex-shrink-0" />}

      {/* Chat Window */}
      <div className="flex-1 flex flex-col glass-card overflow-hidden">
        {!activeSession ? (
          // Empty state
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center mb-6">
              <Bot className="w-10 h-10 text-indigo-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">KnowledgeHub AI</h2>
            <p className="text-slate-400 max-w-sm mb-6 text-sm leading-relaxed">
              Ask questions about your documents and get AI-powered, cited answers from your knowledge base.
            </p>
            <Button onClick={handleNewChat}>
              <Plus className="w-4 h-4" /> Start New Chat
            </Button>
          </div>
        ) : (
          <>
            {/* Chat header */}
            <div className="px-5 py-3.5 border-b border-slate-700/50 flex items-center gap-3">
              {!sidebarOpen && (
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all mr-1"
                  title="Open conversations"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              )}
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center">
                <Bot className="w-4 h-4 text-indigo-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white truncate max-w-sm">{activeSession.title}</p>
                <p className="text-xs text-slate-500">AI-powered document chat</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {isLoadingMessages ? (
                <div className="flex items-center justify-center h-full">
                  <LoadingSpinner size="md" text="Loading messages..." />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageSquare className="w-12 h-12 text-slate-600 mb-3" />
                  <p className="text-slate-400 text-sm font-medium">Start the conversation</p>
                  <p className="text-slate-600 text-xs mt-1">Ask anything about your uploaded documents</p>
                </div>
              ) : (
                messages.map(msg => <MessageBubble key={msg.id} message={msg} />)
              )}

              {/* AI typing indicator */}
              {isSending && (
                <div className="flex gap-3 animate-fade-in">
                  <div className="w-8 h-8 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-slate-800/80 border border-slate-700/50">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input area */}
            <div className="px-5 py-4 border-t border-slate-700/50">
              <div className="flex items-end gap-3 bg-slate-800/60 rounded-2xl border border-slate-700/50 px-4 py-3 focus-within:border-indigo-500/50 transition-all duration-200">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a question about your documents… (Enter to send)"
                  className="flex-1 bg-transparent text-white text-sm placeholder-slate-500 resize-none focus:outline-none leading-relaxed max-h-[120px] overflow-y-auto"
                  disabled={isSending}
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isSending}
                  className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600
                             flex items-center justify-center text-white
                             hover:from-indigo-600 hover:to-purple-700 transition-all duration-200
                             disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 active:scale-95"
                >
                  {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-600 mt-2 text-center">
                Answers are grounded in your uploaded documents
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
