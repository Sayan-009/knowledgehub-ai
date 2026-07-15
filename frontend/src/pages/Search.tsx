import React, { useState } from 'react';
import { Search as SearchIcon, FileText, Sparkles, BarChart2 } from 'lucide-react';
import { search as searchApi } from '../api/client';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import type { SearchResult } from '../types';

export function Search() {
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsLoading(true);
    setHasSearched(true);
    setResults([]);
    try {
      const res = await searchApi.search(query.trim(), 8);
      setResults(res.data.results);
    } catch {
      showToast('Search failed. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 mb-2">
          <Sparkles className="w-7 h-7 text-indigo-400" />
        </div>
        <h1 className="text-3xl font-bold text-white">Semantic Search</h1>
        <p className="text-slate-400 text-sm">
          Search your knowledge base using natural language — no exact keywords needed.
        </p>
      </div>

      {/* Search bar */}
      <div className="relative">
        <div className="flex items-center bg-slate-800/60 border border-slate-700 rounded-2xl px-5 py-4
                        focus-within:border-indigo-500/60 focus-within:bg-slate-800/80 transition-all duration-300
                        shadow-xl shadow-black/20">
          <SearchIcon className="w-5 h-5 text-slate-500 flex-shrink-0 mr-4" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What is machine learning? / Explain dependency injection…"
            className="flex-1 bg-transparent text-white placeholder-slate-500 focus:outline-none text-base"
            autoFocus
          />
          <Button onClick={handleSearch} isLoading={isLoading} disabled={!query.trim()} className="ml-4 flex-shrink-0">
            Search
          </Button>
        </div>
      </div>

      {/* Results */}
      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner size="lg" text="Searching your knowledge base..." />
        </div>
      )}

      {!isLoading && hasSearched && results.length === 0 && (
        <div className="text-center py-16">
          <SearchIcon className="w-16 h-16 mx-auto mb-4 text-slate-700" />
          <h3 className="text-lg font-semibold text-white mb-2">No results found</h3>
          <p className="text-slate-500 text-sm">
            Try a different query, or upload more documents to expand your knowledge base.
          </p>
        </div>
      )}

      {!isLoading && results.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">
              Found <span className="text-white font-semibold">{results.length}</span> relevant results
              for <span className="text-indigo-300 font-medium">"{query}"</span>
            </p>
          </div>

          {results.map((result, i) => (
            <div
              key={i}
              className="glass-card p-5 hover:border-slate-600/70 hover:bg-slate-800/60 transition-all duration-300 animate-slide-up"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-indigo-500/15 flex-shrink-0">
                    <FileText className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-white text-sm truncate">{result.document_name}</h3>
                    {result.page_info && (
                      <p className="text-xs text-slate-500">{result.page_info}</p>
                    )}
                  </div>
                </div>

                {/* Relevance score */}
                <div className="flex-shrink-0 flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1.5">
                    <BarChart2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="text-sm font-bold text-indigo-300">
                      {Math.round(result.score * 100)}%
                    </span>
                  </div>
                  <div className="w-16 h-1.5 rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-700"
                      style={{ width: `${Math.round(result.score * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Relevance rank badge */}
              {i < 3 && (
                <div className="inline-flex mb-2">
                  <span className={`badge text-xs ${i === 0 ? 'badge-green' : 'badge-blue'}`}>
                    {i === 0 ? '🥇 Best Match' : i === 1 ? '🥈 2nd' : '🥉 3rd'}
                  </span>
                </div>
              )}

              {/* Chunk text */}
              <p className="text-sm text-slate-300 leading-relaxed line-clamp-4">
                {result.chunk_text}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Empty state — first load */}
      {!hasSearched && (
        <div className="text-center py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
            {[
              'What is machine learning?',
              'Explain React hooks',
              'How does JWT authentication work?',
            ].map(example => (
              <button
                key={example}
                onClick={() => { setQuery(example); }}
                className="p-3 rounded-xl border border-slate-700 bg-slate-800/40 text-sm text-slate-400
                           hover:border-indigo-500/50 hover:text-white hover:bg-slate-800/70 transition-all duration-200 text-left"
              >
                <SearchIcon className="w-3.5 h-3.5 inline mr-2 text-indigo-400" />
                {example}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
