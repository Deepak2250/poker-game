"use client";

import React from "react";
import { PlayerProfileData } from "@/types/poker";
import { formatChips, getInitials } from "@/lib/format";
import { ChipStackIcon } from "./Icons";

interface PlayerProfileProps {
  profile: PlayerProfileData;
  compact?: boolean;
}

export function PlayerProfile({
  profile,
  compact = false,
}: PlayerProfileProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1 pl-1 pr-3.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent-brass-border)] text-xs font-semibold text-white"
          style={{ backgroundColor: profile.avatarColor }}
        >
          {getInitials(profile.name)}
        </div>
        <div className="flex flex-col leading-tight">
          <span className="hidden sm:inline text-xs font-medium text-[var(--text-primary)]">
            {profile.name}
          </span>
          <span className="flex items-center gap-1 font-mono text-xs font-medium text-[var(--accent-brass)] tabular-nums">
            <ChipStackIcon className="h-3 w-3 shrink-0" />
            {formatChips(profile.chipBalance)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--accent-brass-border)] text-sm font-semibold text-white"
          style={{ backgroundColor: profile.avatarColor }}
        >
          {getInitials(profile.name)}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
            {profile.name}
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {profile.handle} · {formatChips(profile.handsPlayed)} hands played
          </p>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-xs text-[var(--text-muted)]">Virtual chips</p>
        <p className="mt-0.5 flex items-center justify-end gap-1.5 font-mono text-base font-semibold text-[var(--accent-brass)] tabular-nums">
          <ChipStackIcon className="h-4 w-4" />
          {formatChips(profile.chipBalance)}
        </p>
      </div>
    </div>
  );
}
