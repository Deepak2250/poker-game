"use client";

import React, { useState } from "react";
import { PokerRoom, RoomSettings } from "@/types/poker";
import { formatBlinds, formatChips, generateInviteCode } from "@/lib/format";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import { Switch } from "./ui/Switch";
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  EyeIcon,
  LockIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "./Icons";

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (settings: RoomSettings, inviteCode: string) => PokerRoom;
  onEnterCreatedRoom: (room: PokerRoom) => void;
}

const BLIND_PRESETS = [
  { sb: 10, bb: 20 },
  { sb: 25, bb: 50 },
  { sb: 50, bb: 100 },
  { sb: 100, bb: 200 },
  { sb: 250, bb: 500 },
];

export function CreateRoomModal({
  isOpen,
  onClose,
  onCreateRoom,
  onEnterCreatedRoom,
}: CreateRoomModalProps) {
  const [name, setName] = useState("Midnight Reserve");
  const [maxPlayers, setMaxPlayers] = useState(9);
  const [smallBlind, setSmallBlind] = useState(25);
  const [bigBlind, setBigBlind] = useState(50);
  const [startingChips, setStartingChips] = useState(5000);
  const [minBuyIn, setMinBuyIn] = useState(2000);
  const [maxBuyIn, setMaxBuyIn] = useState(10000);
  const [isPrivate, setIsPrivate] = useState(true);
  const [requireApproval, setRequireApproval] = useState(true);
  const [allowSpectators, setAllowSpectators] = useState(true);
  const [actionTimerSeconds, setActionTimerSeconds] = useState(30);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRoom, setCreatedRoom] = useState<PokerRoom | null>(null);
  const [copiedField, setCopiedField] = useState<"code" | "link" | null>(null);

  const resetAndClose = () => {
    setCreatedRoom(null);
    setError(null);
    setCopiedField(null);
    onClose();
  };

  const applyBlindPreset = (sb: number, bb: number) => {
    setSmallBlind(sb);
    setBigBlind(bb);
    setStartingChips(bb * 100);
    setMinBuyIn(bb * 40);
    setMaxBuyIn(bb * 200);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 3) {
      setError("Room name must be at least 3 characters.");
      return;
    }
    if (smallBlind <= 0 || bigBlind <= smallBlind) {
      setError("Big blind must be larger than the small blind.");
      return;
    }
    if (startingChips < bigBlind * 10) {
      setError("Starting chips should be at least 10 big blinds.");
      return;
    }
    if (minBuyIn <= 0 || maxBuyIn < minBuyIn) {
      setError("Maximum buy-in must be at least equal to minimum buy-in.");
      return;
    }

    setError(null);
    const code = generateInviteCode("NCTR");
    const room = onCreateRoom(
      {
        name: trimmedName,
        maxPlayers,
        smallBlind,
        bigBlind,
        startingChips,
        minBuyIn,
        maxBuyIn,
        isPrivate,
        requireApproval,
        allowSpectators,
        actionTimerSeconds,
      },
      code
    );
    setCreatedRoom(room);
  };

  const handleCopy = async (text: string, field: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const mockInviteLink = createdRoom
    ? `nocturne.club/join/${createdRoom.inviteCode}`
    : "";

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetAndClose}
      maxWidthClass="max-w-3xl"
      title={createdRoom ? "Private room created" : "Create private room"}
      subtitle={
        createdRoom
          ? "Share the code or mock link below, or open your host table."
          : "Set table basics now and adjust privacy or buy-in limits as needed."
      }
    >
      {createdRoom ? (
        <div className="p-6 sm:p-8">
          <div className="mx-auto max-w-md text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]">
              <CheckIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-xl font-semibold text-[var(--text-primary)]">
              {createdRoom.name}
            </h3>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Added to your lobby using local mock state.
            </p>

            {/* Invite Code & Link */}
            <div className="mt-6 space-y-3 rounded-2xl border border-[var(--accent-brass-border)] bg-[var(--bg-canvas)] p-5">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Invite code</p>
                <div className="mt-1.5 flex items-center justify-center gap-3">
                  <span className="font-mono text-3xl font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
                    {createdRoom.inviteCode}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy(createdRoom.inviteCode, "code")}
                  >
                    {copiedField === "code" ? (
                      <>
                        <CheckIcon className="h-3.5 w-3.5 text-[var(--status-success-text)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <CopyIcon className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-left">
                <span className="truncate font-mono text-xs text-[var(--text-secondary)]">
                  {mockInviteLink}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(mockInviteLink, "link")}
                  className="shrink-0 text-xs font-medium text-[var(--accent-brass)] hover:underline"
                >
                  {copiedField === "link" ? "Copied link" : "Copy link"}
                </button>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-left sm:grid-cols-4">
              <div>
                <dt className="text-[11px] text-[var(--text-muted)]">Seats</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                  1/{createdRoom.maxPlayers}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--text-muted)]">Blinds</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                  {formatBlinds(createdRoom.smallBlind, createdRoom.bigBlind)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--text-muted)]">Buy-in</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)]">
                  {formatChips(createdRoom.minBuyIn)}–
                  {formatChips(createdRoom.maxBuyIn)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--text-muted)]">
                  Spectators
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                  {createdRoom.allowSpectators ? "Allowed" : "Off"}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={() => {
                  const target = createdRoom;
                  resetAndClose();
                  onEnterCreatedRoom(target);
                }}
              >
                Open host table
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="lg" onClick={resetAndClose}>
                Back to lobby
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.25fr_0.75fr]"
        >
          {/* Left: Grouped Form */}
          <div className="space-y-5">
            {/* Basics */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="room-name"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Room name
                </label>
                <input
                  id="room-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={36}
                  placeholder="e.g. Friday Home Game"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none"
                />
              </div>

              {/* Seat count (mobile-friendly 5-col grid >= 40px tap height) */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    Max seated players
                  </span>
                  <span className="font-mono font-semibold text-[var(--accent-brass)] tabular-nums">
                    {maxPlayers} seats
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-9">
                  {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setMaxPlayers(num)}
                      className={`h-10 rounded-lg border font-mono text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 ${
                        maxPlayers === num
                          ? "border-[var(--accent-brass)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Blinds */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--text-secondary)]">
                    Blinds
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {BLIND_PRESETS.map((p) => {
                      const active = smallBlind === p.sb && bigBlind === p.bb;
                      return (
                        <button
                          key={`${p.sb}-${p.bb}`}
                          type="button"
                          onClick={() => applyBlindPreset(p.sb, p.bb)}
                          className={`rounded-md border px-2 py-1 font-mono text-[11px] transition-colors ${
                            active
                              ? "border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {p.sb}/{p.bb}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="sb-input"
                      className="block text-[11px] text-[var(--text-muted)]"
                    >
                      Small blind
                    </label>
                    <input
                      id="sb-input"
                      type="number"
                      min={1}
                      value={smallBlind}
                      onChange={(e) => setSmallBlind(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-brass)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bb-input"
                      className="block text-[11px] text-[var(--text-muted)]"
                    >
                      Big blind
                    </label>
                    <input
                      id="bb-input"
                      type="number"
                      min={2}
                      value={bigBlind}
                      onChange={(e) => setBigBlind(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-brass)] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Privacy Switches (Always Accessible) */}
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <Switch
                icon={<LockIcon className="h-4 w-4 text-[var(--accent-brass)]" />}
                label="Private invite-only room"
                description="Joinable only with your room code or link."
                checked={isPrivate}
                onChange={setIsPrivate}
              />
              <div className="h-px bg-[var(--border-subtle)]" />
              <Switch
                icon={
                  <ShieldCheckIcon className="h-4 w-4 text-[var(--status-success-text)]" />
                }
                label="Require host approval"
                description="Approve players and spectators before entry."
                checked={requireApproval}
                onChange={setRequireApproval}
              />
              <div className="h-px bg-[var(--border-subtle)]" />
              <Switch
                icon={<EyeIcon className="h-4 w-4 text-[var(--text-secondary)]" />}
                label="Allow spectators"
                description="Let friends watch without taking a seat."
                checked={allowSpectators}
                onChange={setAllowSpectators}
              />
            </div>

            {/* Collapsible Advanced Buy-In & Timer */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
              <button
                type="button"
                aria-expanded={showAdvanced}
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span>Buy-in limits &amp; action timer</span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {showAdvanced ? "Hide" : "Customize"}
                </span>
              </button>

              {showAdvanced && (
                <div className="space-y-4 border-t border-[var(--border-subtle)] p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="starting-chips"
                        className="block text-[11px] text-[var(--text-muted)]"
                      >
                        Starting stack
                      </label>
                      <input
                        id="starting-chips"
                        type="number"
                        min={100}
                        step={100}
                        value={startingChips}
                        onChange={(e) => setStartingChips(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-brass)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="min-buyin"
                        className="block text-[11px] text-[var(--text-muted)]"
                      >
                        Min buy-in
                      </label>
                      <input
                        id="min-buyin"
                        type="number"
                        min={100}
                        step={100}
                        value={minBuyIn}
                        onChange={(e) => setMinBuyIn(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-brass)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="max-buyin"
                        className="block text-[11px] text-[var(--text-muted)]"
                      >
                        Max buy-in
                      </label>
                      <input
                        id="max-buyin"
                        type="number"
                        min={100}
                        step={100}
                        value={maxBuyIn}
                        onChange={(e) => setMaxBuyIn(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-brass)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-muted)]">
                        Turn timer
                      </span>
                      <span className="font-mono text-[var(--text-secondary)]">
                        {actionTimerSeconds}s
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      {[15, 20, 30, 45].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setActionTimerSeconds(sec)}
                          className={`h-9 rounded-lg border font-mono text-xs transition-colors ${
                            actionTimerSeconds === sec
                              ? "border-[var(--accent-brass)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <p className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--status-danger-text)]">
                {error}
              </p>
            )}
          </div>

          {/* Right: Calm Live Preview */}
          <div className="flex flex-col justify-between gap-5">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Table preview
              </p>

              <div className="poker-rail mt-4 rounded-full p-2">
                <div className="poker-felt poker-rail-inner flex h-28 flex-col items-center justify-center rounded-full px-4 text-center">
                  <p className="truncate max-w-full text-sm font-semibold text-white">
                    {name.trim() || "Untitled table"}
                  </p>
                  <span className="mt-1.5 rounded-full border border-[var(--accent-brass-border)] bg-black/35 px-2.5 py-0.5 font-mono text-xs text-[var(--accent-brass)] tabular-nums">
                    {formatBlinds(smallBlind, bigBlind)}
                  </span>
                </div>
              </div>

              <dl className="mt-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <UsersIcon className="h-3.5 w-3.5" />
                    Table size
                  </dt>
                  <dd className="font-mono font-medium text-[var(--text-primary)]">
                    {maxPlayers} players max
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <dt className="text-[var(--text-muted)]">Buy-in range</dt>
                  <dd className="font-mono font-medium text-[var(--text-primary)]">
                    {formatChips(minBuyIn)}–{formatChips(maxBuyIn)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <dt className="text-[var(--text-muted)]">Turn timer</dt>
                  <dd className="font-mono font-medium text-[var(--text-primary)]">
                    {actionTimerSeconds}s
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--text-muted)]">Entry rule</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {requireApproval ? "Host approval" : "Instant join"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button type="submit" variant="primary" size="lg" className="w-full">
                Create room
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={resetAndClose}
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
