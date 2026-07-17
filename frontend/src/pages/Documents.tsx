import React, { useEffect, useState, useCallback } from 'react';
import {
  Upload, FileText, Trash2, Download, Edit3,
  BookOpen, CheckCircle, Clock, RefreshCw
} from 'lucide-react';
import { documents as docsApi } from '../api/client';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { FileUpload } from '../components/ui/FileUpload';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Card } from '../components/ui/Card';
import { useToast } from '../context/ToastContext';
import type { Document, SummaryResponse } from '../types';

const summaryTypes = [
  { value: 'short', label: 'Short Summary', desc: '2-3 sentences' },
  { value: 'detailed', label: 'Detailed Summary', desc: 'Comprehensive overview' },
  { value: 'bullet', label: 'Bullet Points', desc: 'Key points listed' },
  { value: 'key_concepts', label: 'Key Concepts', desc: 'Main ideas explained' },
];

export function Documents() {
  const { showToast } = useToast();
  const [docs, setDocs] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [renameModal, setRenameModal] = useState<{ open: boolean; doc: Document | null }>({ open: false, doc: null });
  const [newName, setNewName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<Document | null>(null);
  const [summaryModal, setSummaryModal] = useState<{ open: boolean; doc: Document | null }>({ open: false, doc: null });
  const [summaryType, setSummaryType] = useState('short');
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);

  const loadDocs = useCallback(async () => {
    try {
      const res = await docsApi.list();
      setDocs(res.data.documents);
    } catch {
      showToast('Failed to load documents', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadDocs(); }, [loadDocs]);

  // Auto-refresh to update processing status every 8 seconds
  useEffect(() => {
    const hasProcessing = docs.some(d => !d.is_processed);
    if (!hasProcessing) return;
    const interval = setInterval(() => {
      docsApi.list().then(r => setDocs(r.data.documents)).catch(() => {});
    }, 8000);
    return () => clearInterval(interval);
  }, [docs]);

  const handleUpload = async () => {
    if (!uploadFile) return;
    setIsUploading(true);
    try {
      await docsApi.upload(uploadFile);
      showToast('Document uploaded and processing started!', 'success');
      setUploadModalOpen(false);
      setUploadFile(null);
      loadDocs();
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Upload failed', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRename = async () => {
    if (!renameModal.doc || !newName.trim()) return;
    try {
      await docsApi.rename(renameModal.doc.id, newName.trim());
      showToast('Document renamed', 'success');
      setRenameModal({ open: false, doc: null });
      loadDocs();
    } catch {
      showToast('Failed to rename document', 'error');
    }
  };

  const handleDelete = async (doc: Document) => {
    try {
      await docsApi.delete(doc.id);
      showToast('Document deleted', 'success');
      setDeleteConfirm(null);
      loadDocs();
    } catch {
      showToast('Failed to delete document', 'error');
    }
  };

  const handleDownload = async (doc: Document) => {
    try {
      const res = await docsApi.download(doc.id);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.original_filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Failed to download file', 'error');
    }
  };

  const handleGenerateSummary = async () => {
    if (!summaryModal.doc) return;
    setIsSummaryLoading(true);
    setSummary(null);
    try {
      const res = await docsApi.generateSummary(summaryModal.doc.id, summaryType);
      setSummary(res.data);
    } catch {
      showToast('Failed to generate summary', 'error');
    } finally {
      setIsSummaryLoading(false);
    }
  };

  const formatSize = (b: number) => {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1024 / 1024).toFixed(1)} MB`;
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <div className="h-7 w-48 bg-slate-800 rounded-lg animate-pulse" />
          <div className="h-4 w-64 bg-slate-800/60 rounded mt-2 animate-pulse" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1,2,3].map(i => (
          <div key={i} className="glass-card p-5 h-48 animate-pulse" />
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">My Documents</h1>
          <p className="text-slate-400 text-sm mt-1">{docs.length} document{docs.length !== 1 ? 's' : ''} in your knowledge base</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={loadDocs}>
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button onClick={() => setUploadModalOpen(true)}>
            <Upload className="w-4 h-4" /> Upload
          </Button>
        </div>
      </div>

      {/* Document grid */}
      {docs.length === 0 ? (
        <Card className="text-center py-16">
          <FileText className="w-16 h-16 mx-auto mb-4 text-slate-600" />
          <h3 className="text-lg font-semibold text-white mb-2">No documents yet</h3>
          <p className="text-slate-500 mb-6 text-sm">Upload your first PDF or TXT document to get started.</p>
          <Button onClick={() => setUploadModalOpen(true)}>
            <Upload className="w-4 h-4" /> Upload Document
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {docs.map(doc => (
            <Card key={doc.id} className="group hover:border-slate-600/70 transition-all duration-300">
              {/* File type & status */}
              <div className="flex items-start justify-between mb-3">
                <div className={`px-2.5 py-1 rounded-lg text-xs font-bold flex-shrink-0
                  ${doc.file_type === '.pdf' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>
                  {doc.file_type.toUpperCase().slice(1)}
                </div>
                {doc.is_processed
                  ? <span className="badge-green flex items-center gap-1"><CheckCircle className="w-2.5 h-2.5" />Ready</span>
                  : <span className="badge-yellow flex items-center gap-1"><Clock className="w-2.5 h-2.5" />Processing</span>
                }
              </div>

              {/* File icon */}
              <div className={`w-12 h-12 rounded-xl mb-3 flex items-center justify-center
                ${doc.file_type === '.pdf' ? 'bg-red-500/15' : 'bg-blue-500/15'}`}>
                <FileText className={`w-6 h-6 ${doc.file_type === '.pdf' ? 'text-red-400' : 'text-blue-400'}`} />
              </div>

              {/* Info */}
              <h3 className="font-semibold text-white truncate mb-1 text-sm" title={doc.original_filename}>
                {doc.original_filename}
              </h3>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <span>{formatSize(doc.file_size)}</span>
                {doc.page_count > 0 && <><span>·</span><span>{doc.page_count} pages</span></>}
                {doc.chunk_count > 0 && <><span>·</span><span>{doc.chunk_count} chunks</span></>}
              </div>
              <p className="text-xs text-slate-600 mb-4">{formatDate(doc.upload_date)}</p>

              {/* Actions */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button variant="ghost" size="sm" onClick={() => handleDownload(doc)}
                  className="flex-1 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10">
                  <Download className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="sm"
                  onClick={() => { setRenameModal({ open: true, doc }); setNewName(doc.original_filename); }}
                  className="flex-1 text-slate-400 hover:text-amber-400 hover:bg-amber-500/10">
                  <Edit3 className="w-3.5 h-3.5" />
                </Button>
                {doc.is_processed && (
                  <Button variant="ghost" size="sm"
                    onClick={() => { setSummaryModal({ open: true, doc }); setSummary(null); }}
                    className="flex-1 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10">
                    <BookOpen className="w-3.5 h-3.5" />
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(doc)}
                  className="flex-1 text-slate-400 hover:text-red-400 hover:bg-red-500/10">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal isOpen={uploadModalOpen} onClose={() => { setUploadModalOpen(false); setUploadFile(null); }} title="Upload Document">
        <div className="space-y-4">
          <FileUpload onFileSelect={setUploadFile} isUploading={isUploading} />
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => { setUploadModalOpen(false); setUploadFile(null); }}>
              Cancel
            </Button>
            <Button onClick={handleUpload} isLoading={isUploading} disabled={!uploadFile}>
              <Upload className="w-4 h-4" /> Upload
            </Button>
          </div>
        </div>
      </Modal>

      {/* Rename Modal */}
      <Modal isOpen={renameModal.open} onClose={() => setRenameModal({ open: false, doc: null })} title="Rename Document" size="sm">
        <div className="space-y-4">
          <Input label="New name" value={newName} onChange={(e) => setNewName(e.target.value)}
            placeholder="Document name" onKeyDown={(e) => e.key === 'Enter' && handleRename()} />
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setRenameModal({ open: false, doc: null })}>Cancel</Button>
            <Button onClick={handleRename}>Rename</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Document" size="sm">
        <div className="space-y-4">
          <p className="text-slate-400 text-sm">
            Are you sure you want to delete <span className="font-semibold text-white">"{deleteConfirm?.original_filename}"</span>?
            This will also remove all AI knowledge about this document. This cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>
              <Trash2 className="w-4 h-4" /> Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Summary Modal */}
      <Modal isOpen={summaryModal.open} onClose={() => { setSummaryModal({ open: false, doc: null }); setSummary(null); }}
        title="Document Summary" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {summaryTypes.map(st => (
              <button key={st.value} onClick={() => setSummaryType(st.value)}
                className={`p-3 rounded-lg border text-left transition-all duration-200
                  ${summaryType === st.value
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-slate-700 bg-slate-800/40 text-slate-400 hover:border-slate-600'}`}>
                <p className="text-sm font-medium">{st.label}</p>
                <p className="text-xs opacity-70">{st.desc}</p>
              </button>
            ))}
          </div>

          <Button onClick={handleGenerateSummary} isLoading={isSummaryLoading} className="w-full">
            <BookOpen className="w-4 h-4" /> Generate Summary
          </Button>

          {summary && (
            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/50 max-h-80 overflow-y-auto">
              <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">{summary.summary_type.replace('_', ' ')}</p>
              <div className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                {summary.summary}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
