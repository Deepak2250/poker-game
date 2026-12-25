"use client";

import React, { useMemo, useState } from "react";
import {
  JoinRequest,
  LobbyViewState,
  PokerRoom,
  RoomStatus,
} from "@/types/poker";
import { formatChips, parseInviteInput } from "@/lib/format";
import { RoomCard } from "./RoomCard";
import { PlayingCard } from "./PlayingCard";
import { Button } from "./ui/Button";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  KeyIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  SpadeLogoIcon,
  UsersIcon,
} from "./Icons";

interface LobbyProps {
  rooms: PokerRoom[];
  ownRequests: JoinRequest[];
  pendingOwnerApprovalsCount: number;
  onOpenCreateRoom: () => void;
  onOpenJoinModal: (prefillCode?: string, targetRoom?: PokerRoom) => void;
  onEnterRoom: (room: PokerRoom) => void;
}

type StatusFilter = "all" | RoomStatus;

export function Lobby({
  rooms,
  ownRequests,
  pendingOwnerApprovalsCount,
  onOpenCreateRoom,
  onOpenJoinModal,
  onEnterRoom,
}: LobbyProps) {
  const [inviteInput, setInviteInput] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [viewState, setViewState] = useState<LobbyViewState>("ready");

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      if (statusFilter !== "all" && room.status !== statusFilter) return false;
      if (!q) return true;
      return (
        room.name.toLowerCase().includes(q) ||
        room.hostName.toLowerCase().includes(q) ||
        room.inviteCode.toLowerCase().includes(q)
      );
    });
  }, [rooms, searchQuery, statusFilter]);

  const totalSeated = rooms.reduce((sum, r) => sum + r.playerCount, 0);
  const liveRoomsCount = rooms.filter((r) => r.status === "live").length;
  const featuredRoom =
    rooms.find((room) => room.maxPlayers === 6) ??
    rooms.find((room) => room.isOwner) ??
    rooms[0];

  const handleQuickInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = parseInviteInput(inviteInput);
    if (!cleaned) {
      setInviteError("Enter a room code or paste an invite link.");
      return;
    }
    if (cleaned.length < 4) {
      setInviteError("Codes are at least 4 characters (e.g. NCTR-4821).");
      return;
    }
    setInviteError(null);
    const matched = rooms.find((r) => r.inviteCode.toUpperCase() === cleaned);
    onOpenJoinModal(cleaned, matched);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
      {/* Modern Editorial Hero Showcase */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10 lg:p-12">
        {/* Soft atmospheric emerald wash behind visual side only */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[radial-gradient(circle,_rgba(27,101,74,0.28)_0%,_transparent_70%)]"
        />

        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left: Brand Headline, Single Primary CTA + Unified Invite Bar */}
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] px-3 py-1 text-xs font-medium text-[var(--accent-brass)]">
              <SpadeLogoIcon className="h-3.5 w-3.5" />
              Invite-only · Virtual chips
            </span>

            <h1 className="mt-5 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              Private Texas Hold&apos;em, built for your circle.
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Open a clean private room in seconds, approve players or
              spectators before they sit, and gather around a distraction-free
              table.
            </p>

            {/* Primary Action + Quick Enter */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg" onClick={onOpenCreateRoom}>
                <PlusIcon className="h-4 w-4" />
                Create a room
              </Button>

              {featuredRoom && (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => onEnterRoom(featuredRoom)}
                >
                  Open sample table
                  <ArrowRightIcon className="h-4 w-4" />
                </Button>
              )}
            </div>

            {/* Unified Invite Code / Link Form */}
            <form
              onSubmit={handleQuickInviteSubmit}
              className="mt-6 max-w-md"
            >
              <label
                htmlFor="lobby-invite-code"
                className="flex items-center justify-between text-xs text-[var(--text-muted)]"
              >
                <span>Or join with an invite code or link</span>
                <button
                  type="button"
                  onClick={() => {
                    setInviteInput("NCTR-4821");
                    setInviteError(null);
                  }}
                  className="font-mono text-[11px] text-[var(--accent-brass)] hover:underline"
                >
                  Try NCTR-4821
                </button>
              </label>

              <div className="mt-2 flex gap-2">
                <div className="relative flex-1">
                  <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="lobby-invite-code"
                    type="text"
                    value={inviteInput}
                    onChange={(e) => {
                      setInviteInput(e.target.value);
                      if (inviteError) setInviteError(null);
                    }}
                    placeholder="Paste code or nocturne.club/join/..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2.5 pl-9 pr-3 font-mono text-sm text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-brass)]/40"
                  />
                </div>
                <Button type="submit" variant="secondary" className="px-4">
                  Join
                </Button>
              </div>
              {inviteError && (
                <p className="mt-1.5 text-xs text-[var(--status-danger-text)]">
                  {inviteError}
                </p>
              )}
            </form>
          </div>

          {/* Right: Calm Visual Table Showcase */}
          <div className="hidden sm:flex flex-col items-center justify-center">
            <div className="poker-rail relative w-full max-w-[380px] rounded-full p-3 shadow-[0_24px_56px_rgba(0,0,0,0.6)]">
              <div className="poker-felt poker-rail-inner flex aspect-[16/11] flex-col items-center justify-center rounded-full px-6 text-center">
                {/* Fanned Hero Hand */}
                <div className="flex items-center -space-x-3">
                  <PlayingCard
                    card={{ rank: "A", suit: "spades" }}
                    size="md"
                    className="-rotate-8"
                  />
                  <PlayingCard
                    card={{ rank: "K", suit: "hearts" }}
                    size="md"
                    className="rotate-8"
                  />
                </div>

                {/* Live Club Readout inside felt */}
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--accent-brass-border)] bg-black/40 px-3.5 py-1">
                  <span className="h-2 w-2 rounded-full bg-[var(--status-success)]" />
                  <span className="font-mono text-xs text-[#f3dfb0] tabular-nums">
                    {liveRoomsCount} live · {totalSeated} seated
                  </span>
                </div>

                {/* Floating dealer puck */}
                <span
                  aria-hidden="true"
                  className="absolute right-6 bottom-5 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent-brass)] bg-[#f5efe2] text-[11px] font-bold text-[#14171c] shadow-lg"
                >
                  D
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean 3-Step Flow Strip */}
        <div className="relative z-10 mt-10 grid gap-4 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-3">
          {[
            {
              icon: <PlusIcon className="h-4 w-4 text-[var(--accent-brass)]" />,
              step: "1. Create a room",
              desc: "Pick seats (2–10), blinds, and spectator rules.",
            },
            {
              icon: (
                <ShieldCheckIcon className="h-4 w-4 text-[var(--status-success-text)]" />
              ),
              step: "2. Invite & approve",
              desc: "Share a private code and approve who sits down.",
            },
            {
              icon: <UsersIcon className="h-4 w-4 text-[var(--text-secondary)]" />,
              step: "3. Play together",
              desc: "Clean circular table built for desktop and mobile.",
            },
          ].map((item) => (
            <div key={item.step} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                {item.icon}
              </span>
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {item.step}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Available Private Rooms Header & Controls */}
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            Private rooms
          </h2>
          <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
            {rooms.length} total
          </span>
          {pendingOwnerApprovalsCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--status-warning-text)]">
              <ClockIcon className="h-3 w-3" />
              {pendingOwnerApprovalsCount} pending
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rooms or codes"
              aria-label="Search private rooms"
              className="w-48 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none sm:w-52"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter rooms by status"
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          >
            {(["all", "live", "waiting", "full"] as StatusFilter[]).map(
              (filter) => {
                const active = statusFilter === filter;
                const label =
                  filter === "all"
                    ? "All"
                    : filter === "live"
                      ? "In Play"
                      : filter === "waiting"
                        ? "Waiting"
                        : "Full";
                return (
                  <button
                    key={filter}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(filter)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--bg-overlay)] text-[var(--text-primary)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {label}
                  </button>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Rooms Grid & States */}
      <section className="mt-6 flex-1">
        {viewState === "loading" && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div className="h-16 rounded-xl bg-white/6" />
                <div className="mt-4 h-5 w-36 rounded bg-white/8" />
                <div className="mt-2 h-3.5 w-24 rounded bg-white/6" />
                <div className="mt-5 h-10 rounded-lg bg-white/6" />
              </div>
            ))}
          </div>
        )}

        {viewState === "error" && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--status-danger-border)] bg-[var(--bg-surface)] px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger-text)]">
              <AlertCircleIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
              Could not load private rooms
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
              Simulated error preview showing how server or network issues will
              appear once connected to PostgreSQL and Prisma.
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-5"
              onClick={() => setViewState("ready")}
            >
              <RefreshIcon className="h-3.5 w-3.5" />
              Try again
            </Button>
          </div>
        )}

        {(viewState === "empty" ||
          (viewState === "ready" && filteredRooms.length === 0)) && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-14 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--accent-brass-border)] bg-[#14251f] text-[var(--accent-brass)]">
              <SpadeLogoIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
              No matching rooms
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
              Clear your filters or create a new private table to get started.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="primary" size="sm" onClick={onOpenCreateRoom}>
                <PlusIcon className="h-3.5 w-3.5" />
                Create room
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setViewState("ready");
                }}
              >
                Reset view
              </Button>
            </div>
          </div>
        )}

        {viewState === "ready" && filteredRooms.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                onEnter={onEnterRoom}
                onRequestJoin={(target) =>
                  onOpenJoinModal(target.inviteCode, target)
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Join Request History */}
      {ownRequests.length > 0 && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Your join requests
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ownRequests.map((req) => {
              const badgeStyle =
                req.status === "approved"
                  ? "border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]"
                  : req.status === "rejected"
                    ? "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger-text)]"
                    : "border-[var(--status-warning-border)] bg-[var(--status-warning-soft)] text-[var(--status-warning-text)]";
              return (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {req.roomName}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)] capitalize">
                      {req.role}
                      {req.requestedBuyIn
                        ? ` · ${formatChips(req.requestedBuyIn)} chips`
                        : ""}{" "}
                      · {req.createdAt}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${badgeStyle}`}
                  >
                    {req.status === "approved" && (
                      <CheckIcon className="h-3 w-3" />
                    )}
                    {req.status === "rejected" && (
                      <CloseIcon className="h-3 w-3" />
                    )}
                    {req.status === "pending" && (
                      <ClockIcon className="h-3 w-3" />
                    )}
                    {req.status}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Discreet Prototype Footer */}
      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)]">
        <p>Nocturne · Private poker UI prototype · Virtual chips only</p>
        <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <span className="px-2 text-[11px]">Preview:</span>
          {(["ready", "loading", "empty", "error"] as LobbyViewState[]).map(
            (state) => (
              <button
                key={state}
                type="button"
                onClick={() => setViewState(state)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                  viewState === state
                    ? "bg-[var(--bg-overlay)] text-[var(--accent-brass)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {state}
              </button>
            )
          )}
        </div>
      </footer>
    </main>
  );
}
