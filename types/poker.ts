export type Suit = "spades" | "hearts" | "diamonds" | "clubs";

export type Rank =
  | "A"
  | "K"
  | "Q"
  | "J"
  | "10"
  | "9"
  | "8"
  | "7"
  | "6"
  | "5"
  | "4"
  | "3"
  | "2";

export interface Card {
  rank: Rank;
  suit: Suit;
}

export type RoundStage =
  | "waiting"
  | "preflop"
  | "flop"
  | "turn"
  | "river"
  | "showdown";

export type RoomStatus = "live" | "waiting" | "full" | "paused";

export type RequestStatus = "pending" | "approved" | "rejected";

export type RequestRole = "player" | "spectator";

export type ViewRole = "owner" | "player" | "spectator";

export type PokerActionType = "fold" | "check" | "call" | "raise" | "all-in";

export type SeatActionState =
  | "idle"
  | "checked"
  | "called"
  | "raised"
  | "folded"
  | "all-in"
  | "sitting-out"
  | "disconnected";

export interface PlayerProfileData {
  id: string;
  name: string;
  handle: string;
  chipBalance: number;
  avatarColor: string;
  tier: string;
  handsPlayed: number;
}

export interface SeatPlayer {
  seatIndex: number; // 0..9
  id: string;
  name: string;
  avatarColor: string;
  chips: number;
  currentBet: number;
  status: SeatActionState;
  isDealer?: boolean;
  isSmallBlind?: boolean;
  isBigBlind?: boolean;
  isHero?: boolean;
  cards?: [Card, Card];
  cardsRevealed?: boolean;
  lastActionLabel?: string;
}

export interface JoinRequest {
  id: string;
  roomId: string;
  roomName: string;
  playerName: string;
  handle: string;
  avatarColor: string;
  role: RequestRole;
  requestedBuyIn?: number;
  note?: string;
  status: RequestStatus;
  createdAt: string;
  isOwnRequest?: boolean;
}

export interface RoomSettings {
  name: string;
  maxPlayers: number; // 2..10
  smallBlind: number;
  bigBlind: number;
  startingChips: number;
  minBuyIn: number;
  maxBuyIn: number;
  isPrivate: boolean;
  requireApproval: boolean;
  allowSpectators: boolean;
  actionTimerSeconds: number;
}

export interface ActionLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  message: string;
  tone?: "default" | "brass" | "emerald" | "crimson" | "muted";
}

export interface PokerRoom extends RoomSettings {
  id: string;
  inviteCode: string;
  hostName: string;
  isOwner: boolean;
  status: RoomStatus;
  playerCount: number;
  spectatorCount: number;
  roundStage: RoundStage;
  handNumber: number;
  pot: number;
  currentBet: number;
  activeSeatIndex: number | null;
  seats: SeatPlayer[];
  communityCards: Card[];
  actionLog: ActionLogEntry[];
}

export type LobbyViewState = "ready" | "loading" | "empty" | "error";
