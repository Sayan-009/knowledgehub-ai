import React, { useState, useRef, useCallback } from 'react';
import { Upload, FileText, X } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  isUploading?: boolean;
  accept?: string;
}

export function FileUpload({ onFileSelect, isUploading = false, accept = '.pdf,.txt' }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf' && ext !== 'txt') {
      alert('Only PDF and TXT files are supported.');
      return;
    }
    setSelectedFile(file);
    onFileSelect(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div
      onClick={() => !selectedFile && inputRef.current?.click()}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`
        relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
        transition-all duration-300
        ${isDragging
          ? 'border-indigo-500 bg-indigo-500/10 scale-[1.02]'
          : selectedFile
            ? 'border-emerald-500/50 bg-emerald-500/5'
            : 'border-slate-600 hover:border-indigo-500/60 hover:bg-slate-800/40'
        }
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="hidden"
      />

      {selectedFile ? (
        <div className="flex flex-col items-center gap-3">
          <div className="p-4 rounded-xl bg-emerald-500/20 text-emerald-400">
            <FileText className="w-10 h-10" />
          </div>
          <div className="space-y-1">
            <p className="font-medium text-white truncate max-w-[240px]">{selectedFile.name}</p>
            <p className="text-sm text-slate-400">
              {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
          {!isUploading && (
            <button
              onClick={clearFile}
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 transition-colors"
            >
              <X className="w-3 h-3" /> Remove
            </button>
          )}
          {isUploading && (
            <div className="flex items-center gap-2 text-sm text-indigo-400">
              <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
              Uploading...
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <div className={`p-4 rounded-xl transition-colors duration-300 ${isDragging ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-700/50 text-slate-400'}`}>
            <Upload className="w-10 h-10" />
          </div>
          <div className="space-y-1">
            <p className="font-medium text-white">
              {isDragging ? 'Drop your file here' : 'Drag & drop or click to upload'}
            </p>
            <p className="text-sm text-slate-500">Supports PDF and TXT files (max 10MB)</p>
          </div>
        </div>
      )}
    </div>
  );
}
