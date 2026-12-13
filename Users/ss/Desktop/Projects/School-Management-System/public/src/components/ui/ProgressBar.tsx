"use client";

import React from "react";
import { motion } from "framer-motion";

export default function ProgressBar({ percent }: { percent: number }) {
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
        className="h-2 rounded-full bg-green-500"
      />
    </div>
  );
}


