"use client";

import React from "react";
import { RoundStage, SeatPlayer, ViewRole } from "@/types/poker";
import { formatChips, getInitials } from "@/lib/format";
import { PlayingCard } from "./PlayingCard";
import { GameTimer } from "./GameTimer";

interface PlayerSeatProps {
  seatNumber: number;
  player?: SeatPlayer;
  isActiveTurn: boolean;
  roundStage: RoundStage;
  viewRole: ViewRole;
  remainingSeconds: number;
  totalSeconds: number;
  isPaused: boolean;
  buttonCorner?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  onEmptySeatClick?: (seatNumber: number) => void;
  onSelectSeat?: (player: SeatPlayer) => void;
  variant?: "table" | "compact";
}

export function PlayerSeat({
  seatNumber,
  player,
  isActiveTurn,
  roundStage,
  viewRole,
  remainingSeconds,
  totalSeconds,
  isPaused,
  buttonCorner = "top-right",
  onEmptySeatClick,
  onSelectSeat,
  variant = "table",
}: PlayerSeatProps) {
  if (!player) {
    return (
      <button
        type="button"
        onClick={() => onEmptySeatClick?.(seatNumber)}
        aria-label={`Add mock player to seat ${seatNumber + 1}`}
        className={`group flex flex-col items-center justify-center rounded-full border border-dashed border-white/18 bg-[#0c1914]/70 text-center transition-colors hover:border-[var(--accent-brass)]/65 hover:bg-[#132920]/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 ${
          variant === "table" ? "h-12 w-[116px]" : "h-14 w-full rounded-xl px-3"
        }`}
      >
        <span className="text-[11px] font-medium text-[#8ba59b] group-hover:text-[var(--accent-brass)]">
          Seat {seatNumber + 1}
        </span>
      </button>
    );
  }

  const isFolded = player.status === "folded";
  const isAway = player.status === "sitting-out";
  const isDisconnected = player.status === "disconnected";
  const showFaceUp =
    Boolean(player.cards) &&
    ((player.isHero && viewRole !== "spectator") ||
      roundStage === "showdown" ||
      Boolean(player.cardsRevealed && viewRole !== "spectator"));

  const statusLabel =
    player.lastActionLabel ??
    (isDisconnected
      ? "Offline"
      : isAway
        ? "Away"
        : isFolded
          ? "Fold"
          : undefined);

  const puckPositionClass =
    buttonCorner === "top-left"
      ? "-top-2 -left-2"
      : buttonCorner === "bottom-left"
        ? "-bottom-2 -left-2"
        : buttonCorner === "bottom-right"
          ? "-bottom-2 -right-2"
          : "-top-2 -right-2";

  const isHeroSpotlight = Boolean(player.isHero && showFaceUp);

  return (
    <button
      type="button"
      onClick={() => onSelectSeat?.(player)}
      aria-label={`${player.name}, ${formatChips(player.chips)} chips${
        isActiveTurn ? ", active turn" : ""
      }${statusLabel ? `, ${statusLabel}` : ""}`}
      className={`group relative flex flex-col items-center text-left select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/80 ${
        variant === "compact" ? "w-full rounded-xl" : "rounded-full"
      }`}
    >
      {/* Compact single-level pill pod — cards sit cleanly beside the player info for Hero,
          or subtly inline as mini card icons for opponents so nothing ever stacks high and collides */}
      <div
        className={`relative z-20 flex items-center gap-2.5 border bg-[#131820]/96 shadow-[0_8px_20px_rgba(0,0,0,0.45)] transition-colors ${
          variant === "table"
            ? isHeroSpotlight
              ? "rounded-2xl px-3 py-2"
              : "w-[132px] rounded-full py-1.5 pl-1.5 pr-3"
            : "w-full rounded-xl px-3 py-2"
        } ${
          isActiveTurn
            ? "border-[var(--accent-brass)] active-turn-ring"
            : player.isHero
              ? "border-[var(--status-success-border)]"
              : "border-white/12 group-hover:border-white/24"
        } ${isFolded || isAway ? "opacity-60" : ""}`}
      >
        {/* Floating Dealer / SB / BB puck */}
        {(player.isDealer || player.isSmallBlind || player.isBigBlind) && (
          <div className={`absolute z-30 flex items-center gap-0.5 ${puckPositionClass}`}>
            {player.isDealer && (
              <span
                title="Dealer button"
                className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--accent-brass)] bg-[#f5efe2] text-[10px] font-bold text-[#14171c] shadow"
              >
                D
              </span>
            )}
            {player.isSmallBlind && (
              <span
                title="Small blind"
                className="flex h-5 items-center justify-center rounded-full border border-[var(--status-success-border)] bg-[#113126] px-1.5 text-[10px] font-bold text-[var(--status-success-text)] shadow"
              >
                SB
              </span>
            )}
            {player.isBigBlind && (
              <span
                title="Big blind"
                className="flex h-5 items-center justify-center rounded-full border border-[var(--accent-brass-border)] bg-[#352a16] px-1.5 text-[10px] font-bold text-[#f0cf88] shadow"
              >
                BB
              </span>
            )}
          </div>
        )}

        {/* Avatar */}
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold text-white ${
            isActiveTurn
              ? "border-[var(--accent-brass)]"
              : isDisconnected
                ? "border-[var(--status-warning)] border-dashed"
                : "border-white/18"
          }`}
          style={{ backgroundColor: player.avatarColor }}
        >
          {getInitials(player.name)}
        </div>

        {/* Name, Stack & subtle inline status */}
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex items-center gap-1 truncate text-xs font-semibold text-[var(--text-primary)]">
            <span className="truncate">
              {player.isHero ? "You" : player.name.split(" ")[0]}
            </span>
          </p>
          <p className="mt-0.5 font-mono text-[11px] font-medium text-[var(--accent-brass)] tabular-nums">
            {formatChips(player.chips)}
          </p>
          {isActiveTurn ? (
            <div className="mt-1">
              <GameTimer
                remainingSeconds={remainingSeconds}
                totalSeconds={totalSeconds}
                isPaused={isPaused}
                compact
              />
            </div>
          ) : (
            statusLabel && (
              <p
                className={`mt-0.5 truncate text-[10px] font-medium ${
                  player.status === "raised"
                    ? "text-[var(--accent-brass)]"
                    : player.status === "all-in"
                      ? "text-[var(--status-danger-text)]"
                      : player.status === "called" ||
                          player.status === "checked"
                        ? "text-[var(--status-success-text)]"
                        : "text-[var(--text-muted)]"
                }`}
              >
                {statusLabel}
              </p>
            )
          )}
        </div>

        {/* Hero's hole cards sit cleanly HORIZONTALLY beside name/stack (zero upward overlap!) */}
        {isHeroSpotlight && player.cards && (
          <div className="flex shrink-0 items-center -space-x-2 pl-1">
            <PlayingCard
              card={player.cards[0]}
              size="sm"
              dimmed={isFolded || isAway}
              className="-rotate-3"
            />
            <PlayingCard
              card={player.cards[1]}
              size="sm"
              dimmed={isFolded || isAway}
              className="rotate-3"
            />
          </div>
        )}

        {/* Opponent cards shown neatly inline when revealed at showdown, or subtle back pill */}
        {!isHeroSpotlight && player.cards && showFaceUp && (
          <div className="flex shrink-0 items-center -space-x-2.5">
            <PlayingCard card={player.cards[0]} size="xs" dimmed={isFolded} />
            <PlayingCard card={player.cards[1]} size="xs" dimmed={isFolded} />
          </div>
        )}

        {!isHeroSpotlight && player.cards && !showFaceUp && !isFolded && (
          <div
            aria-hidden="true"
            className="flex shrink-0 items-center -space-x-2 pr-0.5"
          >
            <span className="h-5 w-3.5 rounded-[2px] border border-[#f2ede2]/75 bg-[#1b3a2f] -rotate-6 shadow-sm" />
            <span className="h-5 w-3.5 rounded-[2px] border border-[#f2ede2]/75 bg-[#1b3a2f] rotate-6 shadow-sm" />
          </div>
        )}
      </div>
    </button>
  );
}
