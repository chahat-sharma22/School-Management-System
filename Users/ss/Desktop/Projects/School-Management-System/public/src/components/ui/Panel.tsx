"use client";

import React from "react";

type PanelProps = React.PropsWithChildren<{ title: string; fixedHeight?: boolean }>

export default function Panel({ title, children, fixedHeight = true }: PanelProps) {
  return (
    <div className={`bg-white rounded-lg border border-gray-200 shadow-sm flex flex-col overflow-hidden ${fixedHeight ? 'h-80' : 'h-full'}`}>
      <div className="px-4 py-3 border-b border-gray-200 bg-gray-50 flex-shrink-0">
        <h3 className="text-lg md:text-xl font-semibold text-gray-800">{title}</h3>
      </div>
      <div className="p-4 flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}


