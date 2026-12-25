import { RoomStatus, RoundStage, Suit } from "@/types/poker";

export function formatChips(amount: number): string {
  return new Intl.NumberFormat("en-US").format(Math.max(0, Math.round(amount)));
}

export function formatCompactChips(amount: number): string {
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}M`;
  }
  if (amount >= 10_000) {
    return `${(amount / 1_000).toFixed(amount % 1_000 === 0 ? 0 : 1)}k`;
  }
  return formatChips(amount);
}

export function formatBlinds(smallBlind: number, bigBlind: number): string {
  return `${formatChips(smallBlind)} / ${formatChips(bigBlind)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function generateInviteCode(prefix = "NCTR"): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${code}`;
}

export function getSuitSymbol(suit: Suit): string {
  switch (suit) {
    case "spades":
      return "♠";
    case "hearts":
      return "♥";
    case "diamonds":
      return "♦";
    case "clubs":
      return "♣";
  }
}

export function isRedSuit(suit: Suit): boolean {
  return suit === "hearts" || suit === "diamonds";
}

export function getRoundLabel(stage: RoundStage): string {
  switch (stage) {
    case "waiting":
      return "Waiting";
    case "preflop":
      return "Pre-Flop";
    case "flop":
      return "Flop";
    case "turn":
      return "Turn";
    case "river":
      return "River";
    case "showdown":
      return "Showdown";
  }
}

export function getNextRoundStage(stage: RoundStage): RoundStage {
  switch (stage) {
    case "waiting":
      return "preflop";
    case "preflop":
      return "flop";
    case "flop":
      return "turn";
    case "turn":
      return "river";
    case "river":
      return "showdown";
    case "showdown":
      return "preflop";
  }
}

export function parseInviteInput(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/([A-Za-z]{3,5}-[A-Za-z0-9]{4,6})/);
  if (match) return match[1].toUpperCase();
  const parts = trimmed.split("/").filter(Boolean);
  return (parts[parts.length - 1] ?? trimmed).toUpperCase();
}

export function getRoomStatusMeta(status: RoomStatus): {
  label: string;
  dotClass: string;
  badgeClass: string;
} {
  switch (status) {
    case "live":
      return {
        label: "In Play",
        dotClass: "bg-[var(--status-success)]",
        badgeClass:
          "border-[var(--status-success-border)] bg-[var(--status-success-soft)] text-[var(--status-success-text)]",
      };
    case "waiting":
      return {
        label: "Waiting",
        dotClass: "bg-[var(--status-warning)]",
        badgeClass:
          "border-[var(--status-warning-border)] bg-[var(--status-warning-soft)] text-[var(--status-warning-text)]",
      };
    case "full":
      return {
        label: "Full",
        dotClass: "bg-[var(--status-danger)]",
        badgeClass:
          "border-[var(--status-danger-border)] bg-[var(--status-danger-soft)] text-[var(--status-danger-text)]",
      };
    case "paused":
      return {
        label: "Paused",
        dotClass: "bg-[var(--text-muted)]",
        badgeClass:
          "border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)]",
      };
  }
}

/**
 * Mathematically spaced coordinates around a calm circular-oval poker table
 * (container 960x560 min). Every seat sits cleanly outside the rail and every
 * bet pill sits halfway between the rail and center community cards so nothing
 * overlaps even with all 10 seats occupied.
 */
export const SEAT_POSITIONS_10: Array<{
  left: number;
  top: number;
  betLeft: number;
  betTop: number;
  buttonCorner: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}> = [
  { left: 50, top: 89, betLeft: 50, betTop: 71, buttonCorner: "top-right" },    // 0: Hero (bottom center)
  { left: 25, top: 85, betLeft: 33, betTop: 68, buttonCorner: "top-right" },    // 1: Bottom left
  { left: 9,  top: 64, betLeft: 22, betTop: 59, buttonCorner: "top-right" },    // 2: Lower left
  { left: 9,  top: 36, betLeft: 22, betTop: 41, buttonCorner: "bottom-right" }, // 3: Upper left
  { left: 26, top: 15, betLeft: 33, betTop: 32, buttonCorner: "bottom-right" }, // 4: Top left
  { left: 50, top: 10, betLeft: 50, betTop: 28, buttonCorner: "bottom-left" },  // 5: Top center
  { left: 74, top: 15, betLeft: 67, betTop: 32, buttonCorner: "bottom-left" },  // 6: Top right
  { left: 91, top: 36, betLeft: 78, betTop: 41, buttonCorner: "bottom-left" },  // 7: Upper right
  { left: 91, top: 64, betLeft: 78, betTop: 59, buttonCorner: "top-left" },     // 8: Lower right
  { left: 75, top: 85, betLeft: 67, betTop: 68, buttonCorner: "top-left" },     // 9: Bottom right
];

/**
 * Evenly distribute active seat indices for tables with fewer than 10 max players.
 */
export function getSeatSlotMapping(maxPlayers: number): number[] {
  const count = Math.min(10, Math.max(2, maxPlayers));
  switch (count) {
    case 2:
      return [0, 5];
    case 3:
      return [0, 3, 7];
    case 4:
      return [0, 2, 5, 8];
    case 5:
      return [0, 2, 4, 6, 8];
    case 6:
      return [0, 1, 3, 5, 7, 9];
    case 7:
      return [0, 1, 3, 4, 6, 7, 9];
    case 8:
      return [0, 1, 2, 4, 5, 6, 8, 9];
    case 9:
      return [0, 1, 2, 3, 4, 6, 7, 8, 9];
    default:
      return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  }
}

export function formatTimeNow(): string {
  return "Just now";
}
