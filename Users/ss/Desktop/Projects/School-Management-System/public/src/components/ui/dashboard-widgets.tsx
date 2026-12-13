"use client";

import React from "react";

export function ProgressRow({ label, value, total, color = "#4E99AD" }: { label: string; value: number; total: number; color?: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div className="mb-3">
      <div className="flex justify-between text-[12px] text-gray-700 mb-1">
        <span>
          <span className="font-medium">{value}</span> {label.toUpperCase()}
        </span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 bg-gray-200 rounded">
        <div className="h-2 rounded" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export function ProgressRowWithPercentage({ label, value, percentage, color = "#4E99AD" }: { label: string; value: number; percentage: number; color?: string }) {
  const pct = Math.min(100, Math.max(0, percentage));
  return (
    <div className="mb-3">
      <div className="flex justify-between text-[12px] text-gray-700 mb-1">
        <span>
          <span className="font-medium">{value}</span> {label.toUpperCase()}
        </span>
        <span>{pct.toFixed(1)}%</span>
      </div>
      <div className="h-2 bg-gray-200 rounded">
        <div className="h-2 rounded" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export function Panel({ title, children, paddingClass = "p-4", className = "" }: React.PropsWithChildren<{ title: string; paddingClass?: string; className?: string }>) {
  return (
    <div className={`bg-white rounded-lg border border-gray-200 shadow-sm ${paddingClass} ${className}`}>
      <h3 className="text-sm font-semibold text-gray-800 mb-3">{title}</h3>
      {children}
    </div>
  );
}

export function Stat({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 flex items-center gap-3 h-28">
      <div className="w-10 h-10 rounded-full bg-[#4E99AD]/10 text-[#4E99AD] flex items-center justify-center text-lg font-bold">
        {icon ?? <span>•</span>}
      </div>
      <div>
        <div className="text-[12px] uppercase tracking-wide text-gray-500">{label}</div>
        <div className="text-xl font-semibold text-gray-800">{value}</div>
      </div>
    </div>
  );
}

export function SlimSummary({ icon, label, value, total, color = "#4E99AD" }: { icon?: React.ReactNode; label: string; value: number; total: number; color?: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((value / Math.max(total, 1)) * 100)) : 0;
  return (
    <div className="bg-white rounded border border-gray-200 shadow-sm p-3">
      <div className="flex items-center justify-between text-sm mb-2">
        <div className="flex items-center gap-2 text-gray-700">
          <span className="text-gray-500">{icon ?? "🪪"}</span>
          <span className="font-medium">{label}</span>
        </div>
        <span className="text-gray-600 text-xs">{value}/{total}</span>
      </div>
      <div className="h-2 bg-gray-200 rounded overflow-hidden">
        <div className="h-2" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export default { Panel, Stat, ProgressRow, SlimSummary };
