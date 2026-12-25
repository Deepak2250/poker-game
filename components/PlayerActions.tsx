"use client";

import React, { useEffect, useState } from "react";
import { PokerActionType, RoundStage, SeatPlayer, ViewRole } from "@/types/poker";
import { formatChips } from "@/lib/format";
import { getMinimumRaiseTarget } from "@/lib/poker/betting";
import { GameTimer } from "./GameTimer";
import { EyeIcon } from "./Icons";
import { Button } from "./ui/Button";

interface PlayerActionsProps {
  activePlayer?: SeatPlayer;
  pot: number;
  currentBet: number;
  bigBlind: number;
  lastFullRaiseSize: number;
  roundStage: RoundStage;
  viewRole: ViewRole;
  remainingSeconds: number;
  totalSeconds: number;
  isPaused: boolean;
  disableShortcuts?: boolean;
  onAction: (action: PokerActionType, raiseToAmount?: number) => void;
  onSwitchToPlayerView: () => void;
}

export function PlayerActions({
  activePlayer,
  pot,
  currentBet,
  bigBlind,
  lastFullRaiseSize,
  roundStage,
  viewRole,
  remainingSeconds,
  totalSeconds,
  isPaused,
  disableShortcuts = false,
  onAction,
  onSwitchToPlayerView,
}: PlayerActionsProps) {
  const actor = activePlayer;
  const maxTotal = actor ? actor.chips + actor.currentBet : 1000;
  const minRaiseTo = getMinimumRaiseTarget(currentBet, bigBlind, lastFullRaiseSize);
  const toCall = actor ? Math.max(0, currentBet - actor.currentBet) : 0;
  const canCheck = toCall === 0;
  const isShowdown = roundStage === "showdown";

  const raiseKey = `${activePlayer?.id ?? "none"}-${roundStage}-${minRaiseTo}`;
  const [raiseState, setRaiseState] = useState<{ key: string; value: number }>({
    key: raiseKey,
    value: minRaiseTo,
  });
  const raiseAmount = raiseState.key === raiseKey ? raiseState.value : minRaiseTo;
  const setRaiseAmount = (val: number | ((prev: number) => number)) => {
    setRaiseState((prev) => {
      const current = prev.key === raiseKey ? prev.value : minRaiseTo;
      const next = typeof val === "function" ? val(current) : val;
      return { key: raiseKey, value: next };
    });
  };

  const clampRaise = (val: number) =>
    Math.min(maxTotal, Math.max(minRaiseTo, Math.round(val)));

  // Keyboard shortcuts (F = Fold, C = Check/Call, R = Raise, A = All-In)
  useEffect(() => {
    if (disableShortcuts || viewRole === "spectator" || isShowdown || !actor) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "f") {
        e.preventDefault();
        onAction("fold");
      } else if (key === "c") {
        e.preventDefault();
        onAction(canCheck ? "check" : "call");
      } else if (key === "r" && maxTotal >= minRaiseTo) {
        e.preventDefault();
        onAction("raise", raiseAmount);
      } else if (key === "a" && actor.chips > 0) {
        e.preventDefault();
        onAction("all-in");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    disableShortcuts,
    viewRole,
    isShowdown,
    actor,
    canCheck,
    maxTotal,
    currentBet,
    minRaiseTo,
    raiseAmount,
    onAction,
  ]);

  if (viewRole === "spectator") {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]">
              <EyeIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Spectator view
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Private cards are hidden and betting controls are locked.
              </p>
            </div>
          </div>

          <Button variant="primary" size="sm" onClick={onSwitchToPlayerView}>
            Switch to player view
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="sticky bottom-2 z-20 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-3 shadow-[0_12px_36px_rgba(0,0,0,0.52)] sm:px-4 sm:py-3 lg:static">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Turn indicator + timer */}
        <div className="flex items-center gap-3 lg:min-w-[200px]">
          <GameTimer
            remainingSeconds={remainingSeconds}
            totalSeconds={totalSeconds}
            isPaused={isPaused}
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {isShowdown ? (
                "Hand complete · Showdown"
              ) : actor ? (
                <>
                  {actor.isHero ? (
                    <span className="text-[var(--accent-brass)]">Your turn</span>
                  ) : (
                    <>
                      Acting:{" "}
                      <span className="text-[var(--accent-brass)]">
                        {actor.name.split(" ")[0]}
                      </span>
                    </>
                  )}
                </>
              ) : (
                "Waiting"
              )}
            </p>
            <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              Stack {formatChips(actor?.chips ?? 0)} ·{" "}
              {canCheck ? "Check open" : `Call ${formatChips(toCall)}`}
            </p>
          </div>
        </div>

        {/* Misclick-safe Betting Buttons */}
        <div className="flex flex-wrap items-stretch gap-2 lg:flex-1 lg:justify-center">
          {/* Fold — visually separated on left */}
          <button
            type="button"
            disabled={isShowdown || !actor}
            onClick={() => onAction("fold")}
            className="flex min-w-[76px] flex-1 flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--status-danger-border)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:min-w-[92px]"
          >
            <span>Fold</span>
            <span className="mt-0.5 text-[10px] font-normal text-[var(--text-muted)]">
              F
            </span>
          </button>

          {/* Check / Call — calm emerald primary action */}
          {canCheck ? (
            <button
              type="button"
              disabled={isShowdown || !actor}
              onClick={() => onAction("check")}
              className="flex min-w-[88px] flex-1 flex-col items-center justify-center rounded-xl border border-[var(--status-success-border)] bg-[#143327] px-4 py-2 text-xs font-semibold text-[var(--status-success-text)] transition-colors hover:bg-[#194031] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:min-w-[108px]"
            >
              <span>Check</span>
              <span className="mt-0.5 font-mono text-[10px] font-normal opacity-80">
                Free · C
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isShowdown || !actor}
              onClick={() => onAction("call")}
              className="flex min-w-[96px] flex-1 flex-col items-center justify-center rounded-xl border border-[var(--status-success-border)] bg-[#143327] px-4 py-2 text-xs font-semibold text-[var(--status-success-text)] transition-colors hover:bg-[#194031] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:min-w-[116px]"
            >
              <span>Call</span>
              <span className="mt-0.5 font-mono text-[10px] font-normal tabular-nums opacity-90">
                {formatChips(Math.min(toCall, actor?.chips ?? 0))} · C
              </span>
            </button>
          )}

          {/* Bet / Raise — champagne brass */}
          <button
            type="button"
            disabled={isShowdown || !actor || maxTotal < minRaiseTo}
            onClick={() => onAction("raise", raiseAmount)}
            className="flex min-w-[96px] flex-1 flex-col items-center justify-center rounded-xl bg-[var(--accent-brass)] px-4 py-2 text-xs font-semibold text-[#111316] transition-colors hover:bg-[var(--accent-brass-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/80 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:min-w-[118px]"
          >
            <span>{currentBet === 0 ? "Bet" : "Raise"}</span>
            <span className="mt-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#2c2312]">
              to {formatChips(raiseAmount)} · R
            </span>
          </button>

          {/* Divider gap before high-risk All-In button */}
          <span
            aria-hidden="true"
            className="hidden sm:block w-px self-stretch bg-[var(--border-subtle)] mx-1"
          />

          <button
            type="button"
            disabled={isShowdown || !actor || (actor?.chips ?? 0) === 0}
            onClick={() => onAction("all-in")}
            className="flex min-w-[82px] flex-1 flex-col items-center justify-center rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--status-danger-text)] transition-colors hover:bg-[var(--status-danger)] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--status-danger)]/80 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:min-w-[100px]"
          >
            <span>All-In</span>
            <span className="mt-0.5 font-mono text-[10px] font-normal tabular-nums opacity-90">
              {formatChips(actor?.chips ?? 0)}
            </span>
          </button>
        </div>

        {/* Compact Raise Slider + Quick Presets */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 lg:w-[270px] xl:w-[300px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Sizing
            </span>
            <div className="flex items-center gap-1">
              {[
                { label: "Min", value: minRaiseTo },
                { label: "½ Pot", value: currentBet + pot * 0.5 },
                { label: "Pot", value: currentBet + pot },
                { label: "Max", value: maxTotal },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isShowdown || !actor || maxTotal < minRaiseTo}
                  onClick={() => setRaiseAmount(clampRaise(preset.value))}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-brass-border)] hover:text-[var(--accent-brass)] disabled:opacity-40"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2.5">
            <input
              type="range"
              aria-label="Raise amount slider"
              disabled={isShowdown || !actor || maxTotal < minRaiseTo || maxTotal === minRaiseTo}
              min={minRaiseTo}
              max={Math.max(minRaiseTo, maxTotal)}
              step={Math.max(10, Math.round(bigBlind / 2))}
              value={clampRaise(raiseAmount)}
              onChange={(e) => setRaiseAmount(Number(e.target.value))}
              className="poker-slider flex-1"
            />
            <input
              type="number"
              aria-label="Raise amount input"
              disabled={isShowdown || !actor || maxTotal < minRaiseTo}
              min={minRaiseTo}
              max={maxTotal}
              value={raiseAmount}
              onChange={(e) => setRaiseAmount(Number(e.target.value))}
              onBlur={() => setRaiseAmount((v) => clampRaise(v))}
              className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-right font-mono text-xs font-semibold text-[var(--accent-brass)] tabular-nums focus:border-[var(--accent-brass)] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
