"use client";

import React, { useState } from "react";
import { PokerRoom, RequestRole, RequestStatus } from "@/types/poker";
import { formatBlinds, formatChips, parseInviteInput } from "@/lib/format";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  EyeIcon,
  KeyIcon,
  UsersIcon,
} from "./Icons";

interface JoinRoomModalProps {
  isOpen: boolean;
  rooms: PokerRoom[];
  initialCode?: string;
  initialRoom?: PokerRoom;
  userBalance: number;
  onClose: () => void;
  onSubmitRequest: (payload: {
    room: PokerRoom;
    role: RequestRole;
    requestedBuyIn?: number;
    note: string;
    status: RequestStatus;
  }) => void;
  onEnterRoom: (room: PokerRoom, role: RequestRole) => void;
}

export function JoinRoomModal({
  isOpen,
  rooms,
  initialCode = "",
  initialRoom,
  userBalance,
  onClose,
  onSubmitRequest,
  onEnterRoom,
}: JoinRoomModalProps) {
  const defaultCode = initialRoom?.inviteCode ?? initialCode;
  const defaultRoom =
    initialRoom ??
    rooms.find(
      (r) => r.inviteCode.toUpperCase() === parseInviteInput(defaultCode)
    );

  const [code, setCode] = useState(defaultCode);
  const [role, setRole] = useState<RequestRole>(
    defaultRoom &&
      defaultRoom.playerCount >= defaultRoom.maxPlayers &&
      defaultRoom.allowSpectators
      ? "spectator"
      : "player"
  );
  const [buyIn, setBuyIn] = useState(
    defaultRoom ? Math.min(defaultRoom.minBuyIn, userBalance) : 2500
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submittedState, setSubmittedState] = useState<{
    room: PokerRoom;
    role: RequestRole;
    status: RequestStatus;
  } | null>(null);

  const parsedCode = parseInviteInput(code);
  const matchedRoom =
    rooms.find((r) => r.inviteCode.toUpperCase() === parsedCode) ?? null;
  const isFull = matchedRoom
    ? matchedRoom.playerCount >= matchedRoom.maxPlayers
    : false;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedCode) {
      setError("Enter a room invite code or link.");
      return;
    }
    if (!matchedRoom) {
      setError(
        `No mock room matches "${parsedCode}". Try NCTR-4821, MFR-9104, SUN-3075, or RING-7742.`
      );
      return;
    }
    if (role === "spectator" && !matchedRoom.allowSpectators) {
      setError("This room does not allow spectators.");
      return;
    }
    if (role === "player" && isFull) {
      setError("This table is full. Request spectator access instead.");
      return;
    }

    setError(null);
    const initialStatus: RequestStatus = matchedRoom.requireApproval
      ? "pending"
      : "approved";

    onSubmitRequest({
      room: matchedRoom,
      role,
      requestedBuyIn: role === "player" ? buyIn : undefined,
      note: note.trim(),
      status: initialStatus,
    });

    setSubmittedState({
      room: matchedRoom,
      role,
      status: initialStatus,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={submittedState ? "Join request status" : "Join private room"}
      subtitle={
        submittedState
          ? submittedState.room.name
          : "Enter an invite code or paste a room link."
      }
    >
      {submittedState ? (
        <div className="p-6 text-center">
          {submittedState.status === "pending" && (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-soft)] text-[var(--status-warning-text)]">
                <ClockIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
                Waiting for host approval
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Your{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {submittedState.role}
                </span>{" "}
                request was sent to {submittedState.room.hostName}.
              </p>
            </>
          )}

          {submittedState.status === "approved" && (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]">
                <CheckIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
                Request approved
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                You are cleared to enter {submittedState.room.name} as a{" "}
                <span className="font-medium text-[var(--text-primary)]">
                  {submittedState.role}
                </span>
                .
              </p>
            </>
          )}

          {submittedState.status === "rejected" && (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger-text)]">
                <CloseIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
                Request declined
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                The host declined this request. Try another room or check with
                the host.
              </p>
            </>
          )}

          <div className="mt-6 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Prototype demo: simulate host decision
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(["pending", "approved", "rejected"] as RequestStatus[]).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      setSubmittedState({ ...submittedState, status: st })
                    }
                    className={`rounded-lg border py-1.5 text-xs font-medium capitalize transition-colors ${
                      submittedState.status === st
                        ? st === "approved"
                          ? "border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]"
                          : st === "rejected"
                            ? "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger-text)]"
                            : "border-[var(--status-warning-border)] bg-[var(--status-warning-soft)] text-[var(--status-warning-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {submittedState.status === "approved" && (
              <Button
                variant="primary"
                onClick={() => {
                  onClose();
                  onEnterRoom(submittedState.room, submittedState.role);
                }}
              >
                Enter table
                <ArrowRightIcon className="h-4 w-4" />
              </Button>
            )}
            <Button variant="secondary" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          <div>
            <label
              htmlFor="modal-invite-code"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Invite code or room link
            </label>
            <div className="relative mt-1.5">
              <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="modal-invite-code"
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="NCTR-4821 or nocturne.club/join/NCTR-4821"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2.5 pl-9 pr-3 font-mono text-sm text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none"
              />
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {rooms.slice(0, 4).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setCode(r.inviteCode);
                    setBuyIn(Math.min(r.minBuyIn, userBalance));
                    setError(null);
                  }}
                  className={`rounded-md border px-2 py-1 font-mono text-[11px] transition-colors ${
                    parsedCode === r.inviteCode.toUpperCase()
                      ? "border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {r.inviteCode}
                </button>
              ))}
            </div>
          </div>

          {matchedRoom && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {matchedRoom.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Host: {matchedRoom.hostName} ·{" "}
                    {matchedRoom.requireApproval
                      ? "Approval required"
                      : "Instant entry"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--accent-brass)] tabular-nums">
                  {formatBlinds(matchedRoom.smallBlind, matchedRoom.bigBlind)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span className="flex items-center gap-1 font-mono tabular-nums">
                  <UsersIcon className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  {matchedRoom.playerCount}/{matchedRoom.maxPlayers} seated
                </span>
                <span className="font-mono tabular-nums">
                  Buy-in {formatChips(matchedRoom.minBuyIn)}–
                  {formatChips(matchedRoom.maxBuyIn)}
                </span>
              </div>
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Join as
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRole("player")}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 ${
                  role === "player"
                    ? "border-[var(--accent-brass)] bg-[var(--accent-brass-soft)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <UsersIcon className="h-4 w-4 shrink-0 text-[var(--accent-brass)]" />
                <div>
                  <p className="text-xs font-semibold">Player</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {isFull ? "Table full" : "Request a seat"}
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={matchedRoom ? !matchedRoom.allowSpectators : false}
                onClick={() => setRole("spectator")}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]/70 ${
                  role === "spectator"
                    ? "border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <EyeIcon className="h-4 w-4 shrink-0 text-[var(--status-success-text)]" />
                <div>
                  <p className="text-xs font-semibold">Spectator</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {matchedRoom && !matchedRoom.allowSpectators
                      ? "Disabled"
                      : "Watch live play"}
                  </p>
                </div>
              </button>
            </div>
          </div>

          {role === "player" && matchedRoom && !isFull && (
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  Requested buy-in
                </span>
                <span className="font-mono font-semibold text-[var(--accent-brass)] tabular-nums">
                  {formatChips(buyIn)} chips
                </span>
              </div>
              <input
                type="range"
                min={matchedRoom.minBuyIn}
                max={Math.min(matchedRoom.maxBuyIn, userBalance)}
                step={Math.max(50, matchedRoom.bigBlind)}
                value={Math.min(
                  Math.max(buyIn, matchedRoom.minBuyIn),
                  Math.min(matchedRoom.maxBuyIn, userBalance)
                )}
                onChange={(e) => setBuyIn(Number(e.target.value))}
                className="poker-slider mt-2.5 w-full"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-[var(--text-muted)]">
                <span>Min {formatChips(matchedRoom.minBuyIn)}</span>
                <span>
                  Max {formatChips(Math.min(matchedRoom.maxBuyIn, userBalance))}
                </span>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="join-note"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Note for host{" "}
              <span className="text-[var(--text-muted)]">(optional)</span>
            </label>
            <input
              id="join-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={80}
              placeholder="Ready to join for a few hands."
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-brass)] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--status-danger-text)]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {matchedRoom && !matchedRoom.requireApproval
                ? "Enter room"
                : "Send request"}
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
