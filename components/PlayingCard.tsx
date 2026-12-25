"use client";

import React from "react";
import { Card } from "@/types/poker";
import { getSuitSymbol, isRedSuit } from "@/lib/format";

export type CardSize = "xs" | "sm" | "md" | "lg";

interface PlayingCardProps {
  card?: Card;
  faceDown?: boolean;
  placeholder?: boolean;
  size?: CardSize;
  dimmed?: boolean;
  highlighted?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<
  CardSize,
  { box: string; rank: string; suitCorner: string; suitCenter: string }
> = {
  xs: {
    box: "h-11 w-8 rounded-[5px]",
    rank: "text-[10px] leading-none font-bold",
    suitCorner: "text-[8px] leading-none",
    suitCenter: "text-sm leading-none",
  },
  sm: {
    box: "h-14 w-10 rounded-[6px]",
    rank: "text-[11px] leading-none font-bold",
    suitCorner: "text-[10px] leading-none",
    suitCenter: "text-lg leading-none",
  },
  md: {
    box: "h-19 w-13.5 rounded-[7px]",
    rank: "text-[13px] leading-none font-bold",
    suitCorner: "text-[11px] leading-none",
    suitCenter: "text-2xl leading-none",
  },
  lg: {
    box: "h-22 w-15.5 rounded-[8px]",
    rank: "text-sm leading-none font-bold",
    suitCorner: "text-xs leading-none",
    suitCenter: "text-2xl leading-none",
  },
};

export function PlayingCard({
  card,
  faceDown = false,
  placeholder = false,
  size = "md",
  dimmed = false,
  highlighted = false,
  className = "",
}: PlayingCardProps) {
  const s = SIZE_CLASSES[size];

  if (placeholder || (!card && !faceDown)) {
    return (
      <div
        aria-label="Empty card slot"
        className={`${s.box} flex items-center justify-center border border-dashed border-[var(--accent-brass)]/30 bg-black/20 ${className}`}
      >
        <span className="text-[11px] text-[var(--accent-brass)]/30">·</span>
      </div>
    );
  }

  if (faceDown) {
    return (
      <div
        aria-label="Hidden card"
        className={`${s.box} playing-card-back relative flex items-center justify-center overflow-hidden select-none transition-opacity ${
          dimmed ? "opacity-45" : "opacity-100"
        } ${className}`}
      >
        <span className="text-[10px] text-[var(--accent-brass)]/80">♠</span>
      </div>
    );
  }

  const red = isRedSuit(card!.suit);
  const symbol = getSuitSymbol(card!.suit);

  return (
    <div
      aria-label={`${card!.rank} of ${card!.suit}`}
      className={`${s.box} playing-card-face animate-card-deal relative flex flex-col justify-between p-1.5 select-none ${
        red ? "text-[var(--suit-red)]" : "text-[var(--suit-ink)]"
      } ${dimmed ? "opacity-50 grayscale" : ""} ${
        highlighted
          ? "ring-2 ring-[var(--accent-brass)] shadow-[0_0_14px_rgba(202,165,94,0.4)]"
          : ""
      } ${className}`}
    >
      <div className="flex flex-col items-start">
        <span className={s.rank}>{card!.rank}</span>
        <span className={s.suitCorner}>{symbol}</span>
      </div>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-1">
        <span className={`${s.suitCenter} opacity-90`}>{symbol}</span>
      </div>

      {(size === "md" || size === "lg") && (
        <div className="flex flex-col items-end rotate-180">
          <span className={s.rank}>{card!.rank}</span>
          <span className={s.suitCorner}>{symbol}</span>
        </div>
      )}
    </div>
  );
}
