import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText, MessageSquare, Upload, Search, Plus,
  CheckCircle, Clock, Zap, TrendingUp
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { documents as docsApi, chat as chatApi } from '../api/client';
import { StatCard, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import type { Document, ChatSession } from '../types';

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [docs, setDocs] = useState<Document[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      docsApi.list().then(r => setDocs(r.data.documents)),
      chatApi.listSessions().then(r => setSessions(r.data)),
    ]).finally(() => setIsLoading(false));
  }, []);

  // Auto-refresh to update processing status every 8 seconds
  useEffect(() => {
    const hasProcessing = docs.some(d => !d.is_processed);
    if (!hasProcessing) return;
    const interval = setInterval(() => {
      docsApi.list().then(r => setDocs(r.data.documents)).catch(() => {});
    }, 8000);
    return () => clearInterval(interval);
  }, [docs]);

  const processedDocs = docs.filter(d => d.is_processed).length;

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  if (isLoading) return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome header skeleton */}
      <div>
        <div className="h-8 w-64 bg-slate-800 rounded-lg animate-pulse" />
        <div className="h-4 w-80 bg-slate-800/60 rounded mt-2 animate-pulse" />
      </div>
      {/* Stats skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => (
          <div key={i} className="glass-card p-5 h-24 animate-pulse" />
        ))}
      </div>
      {/* Cards skeleton */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 h-64 animate-pulse" />
        <div className="glass-card p-6 h-64 animate-pulse" />
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p className="text-slate-400 mt-1">
            Your AI-powered knowledge hub is ready to assist you.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => navigate('/documents')} size="sm" variant="secondary">
            <Upload className="w-4 h-4" /> Upload
          </Button>
          <Button onClick={() => navigate('/chat')} size="sm">
            <Plus className="w-4 h-4" /> New Chat
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<FileText className="w-5 h-5" />}
          label="Total Documents"
          value={docs.length}
          accentColor="text-blue-400"
        />
        <StatCard
          icon={<CheckCircle className="w-5 h-5" />}
          label="Processed"
          value={processedDocs}
          accentColor="text-emerald-400"
        />
        <StatCard
          icon={<MessageSquare className="w-5 h-5" />}
          label="Chat Sessions"
          value={sessions.length}
          accentColor="text-purple-400"
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5" />}
          label="Success Rate"
          value={docs.length > 0 ? `${Math.round((processedDocs / docs.length) * 100)}%` : '—'}
          accentColor="text-indigo-400"
        />
      </div>

      {/* Content grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Documents */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-400" /> Recent Documents
            </h2>
            <Link to="/documents" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              View all →
            </Link>
          </div>
          {docs.length === 0 ? (
            <div className="py-10 text-center text-slate-500">
              <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No documents uploaded yet.</p>
              <Link to="/documents" className="mt-2 inline-block text-xs text-indigo-400 hover:underline">
                Upload your first document
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {docs.slice(0, 5).map(doc => (
                <div key={doc.id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/40 hover:bg-slate-800/70 transition-all duration-200">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0
                    ${doc.file_type === '.pdf' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>
                    {doc.file_type === '.pdf' ? 'PDF' : 'TXT'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{doc.original_filename}</p>
                    <p className="text-xs text-slate-500">{formatFileSize(doc.file_size)} · {formatDate(doc.upload_date)}</p>
                  </div>
                  {doc.is_processed
                    ? <span className="badge-green">Ready</span>
                    : <span className="badge-yellow flex items-center gap-1"><Clock className="w-2.5 h-2.5" />Processing</span>
                  }
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Chats */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-400" /> Recent Chats
            </h2>
            <Link to="/chat" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
              View all →
            </Link>
          </div>
          {sessions.length === 0 ? (
            <div className="py-10 text-center text-slate-500">
              <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No chat sessions yet.</p>
              <Link to="/chat" className="mt-2 inline-block text-xs text-indigo-400 hover:underline">
                Start your first conversation
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {sessions.slice(0, 5).map(session => (
                <div key={session.id}
                  onClick={() => navigate('/chat')}
                  className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/40 hover:bg-slate-800/70 transition-all duration-200 cursor-pointer group">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center flex-shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate group-hover:text-indigo-300 transition-colors">
                      {session.title}
                    </p>
                    <p className="text-xs text-slate-500">{formatDate(session.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Quick actions */}
      <Card>
        <h2 className="section-title flex items-center gap-2 mb-4">
          <Zap className="w-4 h-4 text-amber-400" /> Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: Upload, label: 'Upload Document', desc: 'Add PDF or TXT file', to: '/documents', color: 'text-blue-400', bg: 'bg-blue-500/10 hover:bg-blue-500/20' },
            { icon: MessageSquare, label: 'Chat with AI', desc: 'Ask about your documents', to: '/chat', color: 'text-purple-400', bg: 'bg-purple-500/10 hover:bg-purple-500/20' },
            { icon: Search, label: 'Semantic Search', desc: 'Search your knowledge', to: '/search', color: 'text-indigo-400', bg: 'bg-indigo-500/10 hover:bg-indigo-500/20' },
          ].map(({ icon: Icon, label, desc, to, color, bg }) => (
            <Link key={to} to={to}
              className={`flex items-center gap-4 p-4 rounded-xl border border-slate-700/50 transition-all duration-200 hover:scale-[1.02] hover:border-slate-600/50 ${bg}`}>
              <div className={`p-2.5 rounded-xl bg-slate-800/60 ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{label}</p>
                <p className="text-xs text-slate-500">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
