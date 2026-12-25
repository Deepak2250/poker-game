"use client";

import React from "react";

interface GameTimerProps {
  remainingSeconds: number;
  totalSeconds: number;
  isPaused?: boolean;
  compact?: boolean;
}

export function GameTimer({
  remainingSeconds,
  totalSeconds,
  isPaused = false,
  compact = false,
}: GameTimerProps) {
  const safeTotal = Math.max(1, totalSeconds);
  const ratio = Math.min(1, Math.max(0, remainingSeconds / safeTotal));
  const strokeColor =
    ratio > 0.5
      ? "var(--status-success)"
      : ratio > 0.25
        ? "var(--status-warning)"
        : "var(--status-danger)";

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/14">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${ratio * 100}%`,
              backgroundColor: strokeColor,
            }}
          />
        </div>
        <span
          className="font-mono text-[11px] font-semibold tabular-nums"
          style={{ color: isPaused ? "var(--text-muted)" : strokeColor }}
        >
          {isPaused ? "II" : `${remainingSeconds}s`}
        </span>
      </div>
    );
  }

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - ratio);

  return (
    <div
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
      title={`Action timer: ${remainingSeconds}s remaining`}
    >
      <svg className="h-10 w-10 -rotate-90" viewBox="0 0 40 40">
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="3"
        />
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-300"
        />
      </svg>
      <span
        className="absolute font-mono text-[11px] font-semibold tabular-nums"
        style={{ color: isPaused ? "var(--text-muted)" : strokeColor }}
      >
        {isPaused ? "II" : remainingSeconds}
      </span>
    </div>
  );
}
