import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
  gradient?: boolean;
}

export function Card({ children, className = '', onClick, hoverable = false, gradient = false }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`
        glass-card p-5
        ${hoverable ? 'hover:bg-slate-800/70 hover:border-slate-600/70 hover:scale-[1.02] transition-all duration-300 cursor-pointer' : ''}
        ${gradient ? 'bg-gradient-to-br from-slate-800/60 to-slate-900/60' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  accentColor?: string;
}

export function StatCard({ icon, label, value, accentColor = 'text-indigo-400' }: StatCardProps) {
  return (
    <Card hoverable className="flex items-center gap-4">
      <div className={`p-3 rounded-xl bg-slate-700/50 ${accentColor}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-sm text-slate-400">{label}</p>
      </div>
    </Card>
  );
}
