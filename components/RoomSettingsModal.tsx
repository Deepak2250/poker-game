"use client";

import React, { useState } from "react";
import { PokerRoom, RoomSettings } from "@/types/poker";
import { generateInviteCode } from "@/lib/format";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import { Switch } from "./ui/Switch";
import { CheckIcon, RefreshIcon, SettingsIcon } from "./Icons";

interface RoomSettingsModalProps {
  isOpen: boolean;
  room: PokerRoom;
  onClose: () => void;
  onSave: (
    updates: Partial<RoomSettings> & {
      inviteCode: string;
      status: PokerRoom["status"];
    }
  ) => void;
}

export function RoomSettingsModal({
  isOpen,
  room,
  onClose,
  onSave,
}: RoomSettingsModalProps) {
  const [name, setName] = useState(room.name);
  const [maxPlayers, setMaxPlayers] = useState(room.maxPlayers);
  const [smallBlind, setSmallBlind] = useState(room.smallBlind);
  const [bigBlind, setBigBlind] = useState(room.bigBlind);
  const [allowSpectators, setAllowSpectators] = useState(room.allowSpectators);
  const [requireApproval, setRequireApproval] = useState(room.requireApproval);
  const [actionTimerSeconds, setActionTimerSeconds] = useState(
    room.actionTimerSeconds
  );
  const [inviteCode, setInviteCode] = useState(room.inviteCode);
  const [isPaused, setIsPaused] = useState(room.status === "paused");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeMax = Math.max(maxPlayers, room.seats.length);
    const safeSmall = Math.max(1, smallBlind);
    onSave({
      name: name.trim() || room.name,
      maxPlayers: safeMax,
      smallBlind: safeSmall,
      bigBlind: Math.max(safeSmall + 1, bigBlind),
      allowSpectators,
      requireApproval,
      actionTimerSeconds,
      inviteCode,
      status: isPaused
        ? "paused"
        : room.seats.length >= safeMax
          ? "full"
          : "live",
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Room settings"
      subtitle="Host controls (simulated locally)"
      icon={<SettingsIcon className="h-4 w-4 text-[var(--accent-brass)]" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        <div>
          <label
            htmlFor="settings-room-name"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            Table name
          </label>
          <input
            id="settings-room-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-brass)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="settings-max-seats"
              className="block text-[11px] text-[var(--text-muted)]"
            >
              Max seats
            </label>
            <select
              id="settings-max-seats"
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-brass)] focus:outline-none"
            >
              {[2, 3, 4, 5, 6, 7, 8, 9, 10]
                .filter((n) => n >= room.seats.length)
                .map((n) => (
                  <option key={n} value={n}>
                    {n} seats
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="settings-sb"
              className="block text-[11px] text-[var(--text-muted)]"
            >
              Small blind
            </label>
            <input
              id="settings-sb"
              type="number"
              min={1}
              value={smallBlind}
              onChange={(e) => setSmallBlind(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-brass)] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="settings-bb"
              className="block text-[11px] text-[var(--text-muted)]"
            >
              Big blind
            </label>
            <input
              id="settings-bb"
              type="number"
              min={2}
              value={bigBlind}
              onChange={(e) => setBigBlind(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-brass)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Invite code</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tracking-wider text-[var(--accent-brass)]">
              {inviteCode}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setInviteCode(generateInviteCode("NCTR"))}
          >
            <RefreshIcon className="h-3.5 w-3.5" />
            Regenerate
          </Button>
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)]">
            Turn timer
          </span>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {[15, 20, 30, 45].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setActionTimerSeconds(sec)}
                className={`h-9 rounded-lg border font-mono text-xs transition-colors ${
                  actionTimerSeconds === sec
                    ? "border-[var(--accent-brass)] bg-[var(--accent-brass-soft)] text-[var(--accent-brass)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <Switch
            label="Require host approval"
            checked={requireApproval}
            onChange={setRequireApproval}
          />
          <div className="h-px bg-[var(--border-subtle)]" />
          <Switch
            label="Allow spectators"
            checked={allowSpectators}
            onChange={setAllowSpectators}
          />
          <div className="h-px bg-[var(--border-subtle)]" />
          <Switch
            label="Pause table activity"
            checked={isPaused}
            onChange={setIsPaused}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            <CheckIcon className="h-4 w-4" />
            Save settings
          </Button>
        </div>
      </form>
    </Modal>
  );
}
