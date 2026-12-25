"use client";

import React, { useState } from "react";
import { PokerRoom } from "@/types/poker";
import {
  formatBlinds,
  formatChips,
  getRoomStatusMeta,
  getRoundLabel,
} from "@/lib/format";
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  CrownIcon,
  EyeIcon,
  LockIcon,
} from "./Icons";
import { Button } from "./ui/Button";

interface RoomCardProps {
  room: PokerRoom;
  onEnter: (room: PokerRoom) => void;
  onRequestJoin: (room: PokerRoom) => void;
}

export function RoomCard({ room, onEnter, onRequestJoin }: RoomCardProps) {
  const [copied, setCopied] = useState(false);
  const statusMeta = getRoomStatusMeta(room.status);
  const isFull = room.playerCount >= room.maxPlayers;

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(room.inviteCode);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-strong)]">
      {/* Subtle poker-native felt header strip */}
      <div className="room-card-felt flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
          {statusMeta.label}
          {room.status === "live" && (
            <span className="opacity-70">· {getRoundLabel(room.roundStage)}</span>
          )}
        </span>

        {/* Seat dots */}
        <div
          className="flex items-center gap-1"
          aria-label={`${room.playerCount} of ${room.maxPlayers} seats filled`}
        >
          {Array.from({ length: room.maxPlayers }).map((_, idx) => (
            <span
              key={idx}
              className={`h-2 w-2 rounded-full transition-colors ${
                idx < room.playerCount
                  ? "bg-[var(--accent-brass)]"
                  : "bg-black/35 ring-1 ring-white/20"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-base font-semibold tracking-tight text-[var(--text-primary)]">
              {room.name}
            </h3>
            {room.isOwner && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--accent-brass-border)] bg-[var(--accent-brass-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-brass)]">
                <CrownIcon className="h-3 w-3" />
                Host
              </span>
            )}
          </div>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <span className="truncate">{room.hostName}</span>
            {room.isPrivate && (
              <>
                <span aria-hidden="true">·</span>
                <LockIcon className="h-3 w-3 shrink-0" />
                <span>Private</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <EyeIcon className="h-3 w-3 shrink-0" />
            <span>
              {room.allowSpectators
                ? `${room.spectatorCount} watching`
                : "No spectators"}
            </span>
          </p>

          <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div>
              <dt className="text-[11px] text-[var(--text-muted)]">Blinds</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                {formatBlinds(room.smallBlind, room.bigBlind)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[var(--text-muted)]">Buy-in</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                {formatChips(room.minBuyIn)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[var(--text-muted)]">Seats</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-[var(--accent-brass)] tabular-nums">
                {room.playerCount}/{room.maxPlayers}
              </dd>
            </div>
          </dl>
        </div>

        {/* Footer */}
        <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5">
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label={`Copy invite code ${room.inviteCode}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-xs tracking-wide text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-brass-border)] hover:text-[var(--accent-brass)]"
          >
            {room.inviteCode}
            {copied ? (
              <CheckIcon className="h-3.5 w-3.5 text-[var(--status-success-text)]" />
            ) : (
              <CopyIcon className="h-3.5 w-3.5 opacity-75" />
            )}
          </button>

          <div className="flex items-center gap-1.5">
            {!room.isOwner && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRequestJoin(room)}
              >
                Request
              </Button>
            )}
            <Button
              variant={room.isOwner ? "primary" : "secondary"}
              size="sm"
              onClick={() => onEnter(room)}
            >
              {room.isOwner ? "Open" : isFull ? "Preview" : "Enter"}
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
