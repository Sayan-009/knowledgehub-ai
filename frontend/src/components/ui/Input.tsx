import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  containerClassName?: string;
}

export function Input({ label, error, containerClassName = '', className = '', ...props }: InputProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label className="text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <input
        className={`
          w-full bg-slate-800/80 border rounded-lg px-4 py-2.5
          text-white placeholder-slate-500 text-sm
          focus:outline-none focus:ring-1 transition-all duration-200
          ${error
            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
            : 'border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/30'
          }
          ${className}
        `}
        {...props}
      />
      {error && (
        <span className="text-xs text-red-400 flex items-center gap-1">
          <span>⚠</span> {error}
        </span>
      )}
    </div>
  );
}
