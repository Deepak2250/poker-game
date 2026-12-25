import assert from "node:assert/strict";
import test from "node:test";
import {
  createDeck,
  dealCards,
  dealCommunityCards,
  dealHoleCards,
  shuffleDeck,
} from "../../lib/poker/deck.ts";

const cardKey = (card: { rank: string; suit: string }) =>
  `${card.rank}-${card.suit}`;

test("createDeck returns 52 unique cards", () => {
  const deck = createDeck();

  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map(cardKey)).size, 52);
});

test("createDeck returns 13 cards for each suit", () => {
  const deck = createDeck();

  for (const suit of ["hearts", "diamonds", "clubs", "spades"]) {
    assert.equal(deck.filter((card) => card.suit === suit).length, 13);
  }
});

test("shuffleDeck preserves every card and leaves the source unchanged", () => {
  const deck = createDeck();
  const originalOrder = deck.map(cardKey);
  const shuffled = shuffleDeck(deck, () => 0);

  assert.equal(shuffled.length, 52);
  assert.deepEqual(
    shuffled.map(cardKey).sort(),
    originalOrder.slice().sort(),
  );
  assert.deepEqual(deck.map(cardKey), originalOrder);
  assert.notEqual(shuffled, deck);
  assert.deepEqual(shuffled.map(cardKey), [...originalOrder.slice(1), originalOrder[0]]);
});

test("shuffleDeck rejects an invalid injected index", () => {
  assert.throws(
    () => shuffleDeck(createDeck(), (upperExclusive) => upperExclusive),
    RangeError,
  );
  assert.throws(() => shuffleDeck(createDeck(), () => -1), RangeError);
  assert.throws(() => shuffleDeck(createDeck(), () => 1.5), RangeError);
});

test("shuffleDeck default source returns a complete deck", () => {
  const deck = createDeck();
  const shuffled = shuffleDeck(deck);

  assert.equal(shuffled.length, 52);
  assert.equal(new Set(shuffled.map(cardKey)).size, 52);
  assert.deepEqual(
    shuffled.map(cardKey).sort(),
    deck.map(cardKey).sort(),
  );
  assert.deepEqual(deck, createDeck());
});

test("dealCards deals the requested count and returns the remainder", () => {
  const deck = createDeck();
  const { dealtCards, remainingDeck } = dealCards(deck, 7);

  assert.equal(dealtCards.length, 7);
  assert.equal(remainingDeck.length, 45);
  assert.deepEqual(dealtCards, deck.slice(0, 7));
  assert.deepEqual(remainingDeck, deck.slice(7));
  assert.equal(deck.length, 52);
});

test("hole and community card deals do not repeat cards", () => {
  const deck = shuffleDeck(createDeck(), (upperExclusive) =>
    Math.floor(upperExclusive * 0.37),
  );
  const { hands, remainingDeck } = dealHoleCards(deck, 6);
  const { communityCards, remainingDeck: finalDeck } =
    dealCommunityCards(remainingDeck);
  const allDealtCards = [...hands.flat(), ...communityCards];

  assert.equal(hands.length, 6);
  assert.ok(hands.every((hand) => hand.length === 2));
  assert.deepEqual(
    hands,
    Array.from({ length: 6 }, (_, playerIndex) => [
      deck[playerIndex],
      deck[6 + playerIndex],
    ]),
  );
  assert.equal(communityCards.length, 5);
  assert.deepEqual(communityCards, deck.slice(12, 17));
  assert.equal(allDealtCards.length, 17);
  assert.equal(new Set(allDealtCards.map(cardKey)).size, 17);
  assert.equal(finalDeck.length, 35);
});

test("dealing too many cards fails without changing the source deck", () => {
  const deck = createDeck().slice(0, 4);

  assert.throws(() => dealCards(deck, 5), RangeError);
  assert.throws(() => dealCommunityCards(deck), RangeError);
  assert.throws(() => dealHoleCards(deck, 3), RangeError);
  assert.equal(deck.length, 4);
});
