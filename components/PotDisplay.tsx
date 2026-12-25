"use client";

import React from "react";
import { formatChips } from "@/lib/format";

interface PotDisplayProps {
  pot: number;
  currentBet: number;
}

export function PotDisplay({ pot, currentBet }: PotDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--accent-brass-border)] bg-[#091913]/90 px-4 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
        {/* Multi-denomination chip stack */}
        <svg
          viewBox="0 0 28 22"
          className="h-5 w-6 shrink-0"
          aria-hidden="true"
        >
          <ellipse cx="9" cy="17" rx="6.5" ry="2.8" fill="#8f6f33" />
          <ellipse cx="9" cy="14" rx="6.5" ry="2.8" fill="#caa55e" />
          <ellipse cx="9" cy="11" rx="6.5" ry="2.8" fill="#e6c989" />
          <ellipse cx="18.5" cy="16" rx="6" ry="2.6" fill="#1b6f50" />
          <ellipse cx="18.5" cy="13" rx="6" ry="2.6" fill="#27a073" />
          <ellipse cx="18.5" cy="10" rx="6" ry="2.6" fill="#6ee3b5" />
          <ellipse cx="14" cy="9" rx="5.5" ry="2.4" fill="#922d39" />
          <ellipse cx="14" cy="6.5" rx="5.5" ry="2.4" fill="#c43e4c" />
        </svg>

        <div className="flex items-baseline gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#9ec7b6]">
            Pot
          </span>
          <span className="font-mono text-base font-semibold text-[#f5e3b8] tabular-nums">
            {formatChips(pot)}
          </span>
        </div>
      </div>

      {currentBet > 0 && (
        <span className="font-mono text-[11px] text-[#bfd3cb] tabular-nums">
          Current bet {formatChips(currentBet)}
        </span>
      )}
    </div>
  );
}
