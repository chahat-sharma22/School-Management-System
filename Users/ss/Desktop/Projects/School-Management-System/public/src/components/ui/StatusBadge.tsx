"use client";

import React from "react";

type Props = { status: string };

const STYLE_MAP: Record<string, { bg: string; text: string }> = {
  submitted: { bg: "bg-orange-100", text: "text-orange-700" },
  evaluated: { bg: "bg-green-100", text: "text-green-700" },
  active: { bg: "bg-blue-100", text: "text-blue-700" },
  pending: { bg: "bg-red-100", text: "text-red-700" },
};

export default function StatusBadge({ status }: Props) {
  const normalized = status?.toLowerCase?.() || "";
  const style = STYLE_MAP[normalized] || STYLE_MAP.pending;
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded ${style.bg} ${style.text} text-xs font-medium`}>
      {status || "Pending"}
    </span>
  );
}


