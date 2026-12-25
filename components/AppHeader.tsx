"use client";

import React from "react";
import { PlayerProfileData } from "@/types/poker";
import { PlayerProfile } from "./PlayerProfile";
import { SpadeLogoIcon } from "./Icons";

interface AppHeaderProps {
  profile: PlayerProfileData;
  onLogoClick: () => void;
}

export function AppHeader({ profile, onLogoClick }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onLogoClick}
            className="group flex items-center gap-2.5 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-brass-border)] bg-[#14251f] text-[var(--accent-brass)] transition-colors group-hover:bg-[#1a3129]">
              <SpadeLogoIcon className="h-4 w-4" />
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold tracking-[0.14em] text-[var(--text-primary)]">
                NOCTURNE
              </span>
              <span className="hidden sm:inline text-xs text-[var(--text-muted)]">
                Private Hold&apos;em
              </span>
            </div>
          </button>

          <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-brass)]" />
            Virtual chips · Prototype
          </span>
        </div>

        <PlayerProfile profile={profile} compact />
      </div>
    </header>
  );
}
