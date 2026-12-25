"use client";

import React, { useEffect, useState } from "react";
import {
  PokerActionType,
  PokerRoom,
  SeatPlayer,
  ViewRole,
} from "@/types/poker";
import {
  formatBlinds,
  formatChips,
  getRoomStatusMeta,
  getRoundLabel,
  getSeatSlotMapping,
  SEAT_POSITIONS_10,
} from "@/lib/format";
import { CommunityCards } from "./CommunityCards";
import { PotDisplay } from "./PotDisplay";
import { PlayerSeat } from "./PlayerSeat";
import { PlayerActions } from "./PlayerActions";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import {
  ArrowLeftIcon,
  CheckIcon,
  CopyIcon,
  EyeIcon,
  ListIcon,
  LogOutIcon,
  PlayIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SpadeLogoIcon,
  UsersIcon,
} from "./Icons";

interface PokerTableProps {
  room: PokerRoom;
  viewRole: ViewRole;
  pendingRequestsCount: number;
  lastFullRaiseSize: number;
  disableShortcuts?: boolean;
  onChangeViewRole: (role: ViewRole) => void;
  onAction: (action: PokerActionType, raiseToAmount?: number) => void;
  onAdvanceTurn: () => void;
  onAdvanceRound: () => void;
  onSelectActiveSeat: (seatIndex: number) => void;
  onFillEmptySeat: (seatIndex: number) => void;
  onOpenApprovals: () => void;
  onOpenSettings: () => void;
  onLeaveRoom: () => void;
}

export function PokerTable({
  room,
  viewRole,
  pendingRequestsCount,
  lastFullRaiseSize,
  disableShortcuts = false,
  onChangeViewRole,
  onAction,
  onAdvanceTurn,
  onAdvanceRound,
  onSelectActiveSeat,
  onFillEmptySeat,
  onOpenApprovals,
  onOpenSettings,
  onLeaveRoom,
}: PokerTableProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showDemoTools, setShowDemoTools] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [isTimerPaused, setIsTimerPaused] = useState(false);

  const turnKey = `${room.activeSeatIndex ?? "none"}-${room.roundStage}-${room.handNumber}-${room.actionTimerSeconds}`;
  const [timerState, setTimerState] = useState<{
    key: string;
    remaining: number;
  }>({
    key: turnKey,
    remaining: room.actionTimerSeconds,
  });
  const remainingSeconds =
    timerState.key === turnKey ? timerState.remaining : room.actionTimerSeconds;

  useEffect(() => {
    if (
      isTimerPaused ||
      room.roundStage === "showdown" ||
      room.status === "paused"
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setTimerState((prev) => {
        const current =
          prev.key === turnKey ? prev.remaining : room.actionTimerSeconds;
        return {
          key: turnKey,
          remaining: current <= 1 ? room.actionTimerSeconds : current - 1,
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    isTimerPaused,
    room.actionTimerSeconds,
    room.roundStage,
    room.status,
    turnKey,
  ]);

  const statusMeta = getRoomStatusMeta(room.status);
  const slotMapping = getSeatSlotMapping(room.maxPlayers);
  const activePlayer = room.seats.find(
    (s) => s.seatIndex === room.activeSeatIndex
  );
  const heroPlayer = room.seats.find((s) => s.isHero) ?? room.seats[0];
  const isShowdown = room.roundStage === "showdown";

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(room.inviteCode);
    } catch {
      // ignore clipboard errors
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1600);
  };

  const getChipTone = (bet: number) => {
    if (bet >= room.bigBlind * 5) return "bg-[var(--status-danger)]";
    if (bet >= room.bigBlind * 2) return "bg-[var(--accent-brass)]";
    return "bg-[var(--status-success)]";
  };

  return (
    <div className="table-arena-bg flex min-h-dvh flex-col">
      {/* Calm Single Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setConfirmLeave(true)}
              aria-label="Leave table and return to lobby"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lobby</span>
            </button>

            <span className="hidden md:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-brass-border)] bg-[#14251f] text-[var(--accent-brass)]">
              <SpadeLogoIcon className="h-4 w-4" />
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {room.name}
                </h1>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none ${statusMeta.badgeClass}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                  />
                  {statusMeta.label}
                </span>
              </div>
              <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                Hand #{room.handNumber} ·{" "}
                {formatBlinds(room.smallBlind, room.bigBlind)} ·{" "}
                {getRoundLabel(room.roundStage)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleCopyInvite}
              title="Copy invite code"
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 font-mono text-xs text-[var(--accent-brass)] transition-colors hover:border-[var(--accent-brass-border)]"
            >
              {room.inviteCode}
              {copiedCode ? (
                <CheckIcon className="h-3.5 w-3.5 text-[var(--status-success-text)]" />
              ) : (
                <CopyIcon className="h-3.5 w-3.5 opacity-75" />
              )}
            </button>

            <div className="inline-flex h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
              <button
                type="button"
                onClick={() =>
                  onChangeViewRole(room.isOwner ? "owner" : "player")
                }
                className={`inline-flex items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
                  viewRole !== "spectator"
                    ? "bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <UsersIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {room.isOwner ? "Owner" : "Player"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onChangeViewRole("spectator")}
                className={`inline-flex items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
                  viewRole === "spectator"
                    ? "bg-[var(--status-success-soft)] text-[var(--status-success-text)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <EyeIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Spectator</span>
              </button>
            </div>

            {viewRole === "owner" && (
              <button
                type="button"
                onClick={onOpenApprovals}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-brass-border)]"
              >
                <ShieldCheckIcon className="h-3.5 w-3.5 text-[var(--accent-brass)]" />
                <span className="hidden md:inline">Approvals</span>
                {pendingRequestsCount > 0 && (
                  <span className="flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[var(--status-warning)] px-1 font-mono text-[10px] font-bold text-[#111316]">
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLog((v) => !v)}
              aria-label="Toggle table activity log"
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                showLog
                  ? "border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ListIcon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Log</span>
            </button>

            {viewRole === "owner" && (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Room settings"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <SettingsIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Spacious Arena */}
      <main
        className={`mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-5 px-3 py-5 sm:px-6 ${
          showLog ? "xl:flex-row xl:items-start" : ""
        }`}
      >
        <div className="flex flex-1 flex-col gap-4">
          {/* Desktop (lg+): Clean, generous circular-oval table (NEVER vertically squashed!) */}
          <div className="hidden items-center justify-center lg:flex">
            <div className="relative h-[560px] w-full max-w-[980px] xl:h-[580px]">
              {/* Smooth Circular-Oval Walnut Rail */}
              <div className="poker-rail absolute inset-x-[13%] inset-y-[14%] rounded-full p-3.5">
                {/* Calm Emerald Baize Felt */}
                <div className="poker-felt poker-rail-inner flex h-full w-full flex-col items-center justify-center rounded-full px-8">
                  <span className="pointer-events-none absolute top-[14%] text-[11px] font-semibold tracking-[0.34em] text-[var(--accent-brass)]/25 select-none">
                    NOCTURNE
                  </span>

                  <div className="relative z-10 flex flex-col items-center gap-3">
                    <PotDisplay pot={room.pot} currentBet={room.currentBet} />
                    <CommunityCards
                      cards={room.communityCards}
                      stage={room.roundStage}
                    />
                  </div>
                </div>
              </div>

              {/* Seats + Percentage-Based Radial Bet Pills */}
              {slotMapping.map((visualSlotIndex, i) => {
                const pos = SEAT_POSITIONS_10[visualSlotIndex];
                const occupant: SeatPlayer | undefined = room.seats.find(
                  (s) => s.seatIndex === visualSlotIndex
                );
                const isActive =
                  Boolean(occupant) &&
                  occupant!.seatIndex === room.activeSeatIndex;

                return (
                  <React.Fragment key={visualSlotIndex}>
                    {occupant &&
                      occupant.currentBet > 0 &&
                      occupant.status !== "folded" && (
                        <div
                          className="pointer-events-none absolute z-15 -translate-x-1/2 -translate-y-1/2"
                          style={{
                            left: `${pos.betLeft}%`,
                            top: `${pos.betTop}%`,
                          }}
                        >
                          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-brass-border)] bg-[#081711]/92 px-2 py-0.5 shadow">
                            <span
                              className={`h-2 w-2 rounded-full border border-white/40 ${getChipTone(
                                occupant.currentBet
                              )}`}
                            />
                            <span className="font-mono text-[11px] font-semibold text-[#f5e3b8] tabular-nums">
                              {formatChips(occupant.currentBet)}
                            </span>
                          </div>
                        </div>
                      )}

                    <div
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
                    >
                      <PlayerSeat
                        seatNumber={
                          occupant
                            ? occupant.seatIndex
                            : visualSlotIndex || i
                        }
                        player={occupant}
                        isActiveTurn={isActive}
                        roundStage={room.roundStage}
                        viewRole={viewRole}
                        remainingSeconds={remainingSeconds}
                        totalSeconds={room.actionTimerSeconds}
                        isPaused={isTimerPaused}
                        buttonCorner={pos.buttonCorner}
                        onEmptySeatClick={onFillEmptySeat}
                        onSelectSeat={(p) => onSelectActiveSeat(p.seatIndex)}
                      />
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Tablet & Mobile (< lg): Clean circular-oval centerpiece + non-overlapping seat grid */}
          <div className="flex flex-col gap-3.5 lg:hidden">
            <div className="poker-rail rounded-[999px] p-2.5 sm:mx-auto sm:w-full sm:max-w-[580px]">
              <div className="poker-felt poker-rail-inner flex flex-col items-center justify-center gap-3 rounded-[999px] px-5 py-7">
                <PotDisplay pot={room.pot} currentBet={room.currentBet} />
                <CommunityCards
                  cards={room.communityCards}
                  stage={room.roundStage}
                />
                <p className="font-mono text-[11px] text-[#bfd3cb]">
                  {room.seats.length}/{room.maxPlayers} seated ·{" "}
                  {room.spectatorCount} watching
                </p>
              </div>
            </div>

            {heroPlayer && viewRole !== "spectator" && (
              <div>
                <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Your seat
                </p>
                <PlayerSeat
                  seatNumber={heroPlayer.seatIndex}
                  player={heroPlayer}
                  isActiveTurn={heroPlayer.seatIndex === room.activeSeatIndex}
                  roundStage={room.roundStage}
                  viewRole={viewRole}
                  remainingSeconds={remainingSeconds}
                  totalSeconds={room.actionTimerSeconds}
                  isPaused={isTimerPaused}
                  onSelectSeat={(p) => onSelectActiveSeat(p.seatIndex)}
                  variant="compact"
                />
              </div>
            )}

            <div>
              <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">
                Table seats ({room.seats.length}/{room.maxPlayers})
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {slotMapping
                  .filter(
                    (idx) =>
                      viewRole === "spectator" || idx !== heroPlayer?.seatIndex
                  )
                  .map((slotIdx) => {
                    const occupant = room.seats.find(
                      (s) => s.seatIndex === slotIdx
                    );
                    return (
                      <PlayerSeat
                        key={slotIdx}
                        seatNumber={slotIdx}
                        player={occupant}
                        isActiveTurn={
                          Boolean(occupant) &&
                          occupant!.seatIndex === room.activeSeatIndex
                        }
                        roundStage={room.roundStage}
                        viewRole={viewRole}
                        remainingSeconds={remainingSeconds}
                        totalSeconds={room.actionTimerSeconds}
                        isPaused={isTimerPaused}
                        onEmptySeatClick={onFillEmptySeat}
                        onSelectSeat={(p) => onSelectActiveSeat(p.seatIndex)}
                        variant="compact"
                      />
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Action Dock */}
          <PlayerActions
            activePlayer={activePlayer}
            pot={room.pot}
            currentBet={room.currentBet}
            bigBlind={room.bigBlind}
            lastFullRaiseSize={lastFullRaiseSize}
            roundStage={room.roundStage}
            viewRole={viewRole}
            remainingSeconds={remainingSeconds}
            totalSeconds={room.actionTimerSeconds}
            isPaused={isTimerPaused}
            disableShortcuts={disableShortcuts || confirmLeave}
            onAction={onAction}
            onSwitchToPlayerView={() =>
              onChangeViewRole(room.isOwner ? "owner" : "player")
            }
          />

          {/* Quiet Prototype Controls Strip (never clutters the table sightline) */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--text-muted)]">
            <button
              type="button"
              onClick={() => setShowDemoTools((v) => !v)}
              className="font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {showDemoTools ? "Hide demo controls" : "Show demo controls"}
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onAdvanceRound}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-brass)] hover:brightness-110"
              >
                <PlayIcon className="h-2.5 w-2.5" />
                {isShowdown ? "Deal new hand" : "Next street"}
              </button>

              {showDemoTools && (
                <>
                  <button
                    type="button"
                    onClick={onAdvanceTurn}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Next turn
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsTimerPaused((v) => !v)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {isTimerPaused ? "Resume timer" : "Pause timer"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Activity Log Sidebar */}
        {showLog && (
          <aside className="flex max-h-[560px] flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] xl:w-72">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
              <h2 className="text-xs font-semibold text-[var(--text-primary)]">
                Table activity
              </h2>
              <span className="text-[11px] text-[var(--text-muted)]">
                Mock log
              </span>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-3.5">
              {room.actionLog
                .slice()
                .reverse()
                .map((entry) => {
                  const accent =
                    entry.tone === "brass"
                      ? "text-[var(--accent-brass)]"
                      : entry.tone === "emerald"
                        ? "text-[var(--status-success-text)]"
                        : entry.tone === "crimson"
                          ? "text-[var(--status-danger-text)]"
                          : "text-[var(--text-primary)]";
                  return (
                    <div
                      key={entry.id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-semibold ${accent}`}>
                          {entry.actor}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {entry.timestamp}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {entry.message}
                      </p>
                    </div>
                  );
                })}
            </div>
          </aside>
        )}
      </main>

      {/* Leave Confirmation Modal */}
      <Modal
        isOpen={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        maxWidthClass="max-w-sm"
        title={`Leave ${room.name}?`}
        icon={
          <LogOutIcon className="h-4 w-4 text-[var(--status-danger-text)]" />
        }
      >
        <div className="p-5 sm:p-6">
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            You will return to the private lobby. Mock changes stay in local
            session memory while this tab stays open.
          </p>
          <div className="mt-5 flex gap-2.5">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setConfirmLeave(false)}
            >
              Stay at table
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              onClick={() => {
                setConfirmLeave(false);
                onLeaveRoom();
              }}
            >
              Leave room
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
