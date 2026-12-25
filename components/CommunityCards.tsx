"use client";

import React from "react";
import { Card, RoundStage } from "@/types/poker";
import { getRoundLabel } from "@/lib/format";
import { PlayingCard } from "./PlayingCard";

interface CommunityCardsProps {
  cards: Card[];
  stage: RoundStage;
}

const STAGES: Array<{ key: RoundStage; label: string }> = [
  { key: "preflop", label: "Pre" },
  { key: "flop", label: "Flop" },
  { key: "turn", label: "Turn" },
  { key: "river", label: "River" },
  { key: "showdown", label: "Show" },
];

export function CommunityCards({ cards, stage }: CommunityCardsProps) {
  const slots: Array<Card | undefined> = [
    cards[0],
    cards[1],
    cards[2],
    cards[3],
    cards[4],
  ];

  const activeStageIdx = STAGES.findIndex((s) => s.key === stage);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-2 rounded-full border border-white/12 bg-black/40 px-3 py-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-brass)]">
          {getRoundLabel(stage)}
        </span>
        <span className="hidden sm:flex items-center gap-1 border-l border-white/12 pl-2">
          {STAGES.map((s, idx) => (
            <span
              key={s.key}
              title={s.label}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeStageIdx
                  ? "w-4 bg-[var(--accent-brass)]"
                  : idx < activeStageIdx
                    ? "w-2 bg-[var(--status-success)]"
                    : "w-2 bg-white/16"
              }`}
            />
          ))}
        </span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {slots.map((card, idx) => (
          <div key={idx} style={{ animationDelay: `${idx * 45}ms` }}>
            <PlayingCard
              card={card}
              placeholder={!card}
              size="md"
              highlighted={
                Boolean(card) &&
                ((stage === "turn" && idx === 3) ||
                  (stage === "river" && idx === 4))
              }
              className="hidden sm:flex"
            />
            <PlayingCard
              card={card}
              placeholder={!card}
              size="sm"
              className="flex sm:hidden"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
