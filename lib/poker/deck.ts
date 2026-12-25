import type { Card, Rank, Suit } from "../../types/poker";

const SUITS: readonly Suit[] = ["hearts", "diamonds", "clubs", "spades"];
const RANKS: readonly Rank[] = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];

export interface DealResult {
  dealtCards: Card[];
  remainingDeck: Card[];
}

export interface HoleCardsDealResult {
  hands: [Card, Card][];
  remainingDeck: Card[];
}

export interface CommunityCardsDealResult {
  communityCards: Card[];
  remainingDeck: Card[];
}

const UINT32_RANGE = 0x1_0000_0000;

export type RandomIndex = (upperExclusive: number) => number;

function secureRandomIndex(upperExclusive: number): number {
  if (
    !Number.isInteger(upperExclusive) ||
    upperExclusive < 1 ||
    upperExclusive > UINT32_RANGE
  ) {
    throw new RangeError("Random index bound must be an integer from 1 to 2^32.");
  }

  const acceptedRange = UINT32_RANGE - (UINT32_RANGE % upperExclusive);
  const randomWord = new Uint32Array(1);

  do {
    globalThis.crypto.getRandomValues(randomWord);
  } while (randomWord[0] >= acceptedRange);

  return randomWord[0] % upperExclusive;
}

/** Create a fresh standard 52-card deck. */
export function createDeck(): Card[] {
  return SUITS.flatMap((suit) =>
    RANKS.map((rank) => ({ rank, suit }))
  );
}

/** Return an unbiased Fisher–Yates shuffled copy without changing the deck. */
export function shuffleDeck(
  deck: readonly Card[],
  randomIndex: RandomIndex = secureRandomIndex,
): Card[] {
  const shuffled = [...deck];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    if (
      !Number.isInteger(swapIndex) ||
      swapIndex < 0 ||
      swapIndex > index
    ) {
      throw new RangeError(
        `Random index must be an integer from 0 to ${index}.`,
      );
    }

    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }

  return shuffled;
}

/** Deal cards from the front of a deck and return a new remainder. */
export function dealCards(
  deck: readonly Card[],
  count: number
): DealResult {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError("Card count must be a non-negative integer.");
  }

  if (count > deck.length) {
    throw new RangeError(
      `Cannot deal ${count} cards from a deck with ${deck.length} cards.`,
    );
  }

  return {
    dealtCards: deck.slice(0, count),
    remainingDeck: deck.slice(count),
  };
}

/** Deal two private cards to each player, one card per player per pass. */
export function dealHoleCards(
  deck: readonly Card[],
  playerCount: number
): HoleCardsDealResult {
  if (!Number.isInteger(playerCount) || playerCount < 0) {
    throw new RangeError("Player count must be a non-negative integer.");
  }

  const { dealtCards, remainingDeck } = dealCards(deck, playerCount * 2);
  const hands = Array.from({ length: playerCount }, (_, playerIndex) => [
    dealtCards[playerIndex],
    dealtCards[playerCount + playerIndex],
  ] as [Card, Card]);

  return { hands, remainingDeck };
}

/** Deal five community cards for a Texas Hold'em hand. */
export function dealCommunityCards(
  deck: readonly Card[]
): CommunityCardsDealResult {
  const { dealtCards, remainingDeck } = dealCards(deck, 5);
  return { communityCards: dealtCards, remainingDeck };
}
