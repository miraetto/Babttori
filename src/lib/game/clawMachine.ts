import { addIngredients, createEmptyCounts } from "@/lib/ingredients";
import { gameFeedbackCopy } from "@/lib/copy";
import type { IngredientCounts, IngredientType } from "@/lib/types";

export const ATTEMPTS_LIMIT = 5;
export const GAME_ATTEMPTS = ATTEMPTS_LIMIT;
const CLAW_HOME_Y = 8;
const CLAW_DROP_Y = 70;
const CLAW_HITBOX_WIDTH = 7.5;
const CATCH_WINDOW = 9.5;
const BASE_CATCH_CHANCE = 0.3;
const ALIGNMENT_STRICTNESS = 0.42;
const BASE_SLIP_CHANCE = 0.1;
const NEAR_MISS_DISTANCE = 4.5;
const VERTICAL_DISTANCE_WEIGHT = 0.65;
const CATCH_VARIANCE_RANGE = 0.1;
const ALIGNMENT_SLIP_BONUS = 0.16;
const MIN_CATCH_CHANCE = 0.08;
const MAX_CATCH_CHANCE = 0.78;
const MIN_SLIP_CHANCE = 0.04;
const MAX_SLIP_CHANCE = 0.42;
const CONVEYOR_Y = CLAW_DROP_Y;
const CONVEYOR_START_X = -180;
const CONVEYOR_ITEM_SPACING = 17.5;
const CONVEYOR_STEP = 1.2;
const CONVEYOR_RIGHT_WRAP_X = 117.5;
const DEFAULT_RNG_SEED = 0xbab772;

export type ClawPhase = "aiming" | "dropping" | "returning" | "finished";
export type MoveDirection = "left" | "right";

export interface PlayfieldItem {
  id: string;
  ingredient: IngredientType;
  x: number;
  y: number;
  grabbed: boolean;
}

export interface ClawGameState {
  clawX: number;
  clawY: number;
  phase: ClawPhase;
  attemptsLeft: number;
  caughtCounts: IngredientCounts;
  items: PlayfieldItem[];
  lastCaughtIds: string[];
  message: string;
}

const ITEM_TEMPLATES: Pick<PlayfieldItem, "id" | "ingredient">[] = [
  { id: "item-01", ingredient: "rice" },
  { id: "item-02", ingredient: "noodle" },
  { id: "item-03", ingredient: "meat" },
  { id: "item-04", ingredient: "veggie" },
  { id: "item-05", ingredient: "soup" },
  { id: "item-06", ingredient: "spicy" },
  { id: "item-07", ingredient: "rice" },
  { id: "item-08", ingredient: "noodle" },
  { id: "item-09", ingredient: "meat" },
  { id: "item-10", ingredient: "veggie" },
  { id: "item-11", ingredient: "soup" },
  { id: "item-12", ingredient: "spicy" },
  { id: "item-13", ingredient: "dessert" },
  { id: "item-14", ingredient: "caffeine" },
  { id: "item-15", ingredient: "coin" },
  { id: "item-16", ingredient: "random" },
  { id: "item-17", ingredient: "soup" },
  { id: "item-18", ingredient: "meat" },
  { id: "item-19", ingredient: "random" },
];

export function createInitialGameState(rng = createSeededRng()): ClawGameState {
  return {
    clawX: 50,
    clawY: CLAW_HOME_Y,
    phase: "aiming",
    attemptsLeft: ATTEMPTS_LIMIT,
    caughtCounts: createEmptyCounts(),
    items: createInitialItems(rng),
    lastCaughtIds: [],
    message: gameFeedbackCopy.initial,
  };
}

function createSeededRng(seed = DEFAULT_RNG_SEED): () => number {
  let value = seed;

  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

export function getCurrentTargetItemId(
  state: Pick<ClawGameState, "clawX" | "items">,
): string | null {
  return getCatchTarget(state.clawX, state.items)?.item.id ?? null;
}

function createInitialItems(rng: () => number): PlayfieldItem[] {
  return shuffleArray(ITEM_TEMPLATES, rng).map((item, index) => ({
    ...item,
    x: CONVEYOR_START_X + index * CONVEYOR_ITEM_SPACING,
    y: CONVEYOR_Y,
    grabbed: false,
  }));
}

export function moveClaw(
  state: ClawGameState,
  direction: MoveDirection,
  rng = Math.random,
): ClawGameState {
  if (state.phase !== "aiming") return state;

  const intendedStep = direction === "left" ? -9 : 9;
  const wobble = (rng() - 0.5) * 4;

  return {
    ...state,
    clawX: clamp(state.clawX + intendedStep + wobble, 8, 92),
    message: direction === "left" ? gameFeedbackCopy.moveLeft : gameFeedbackCopy.moveRight,
  };
}

export function driftClaw(state: ClawGameState, rng = Math.random): ClawGameState {
  if (state.phase !== "aiming") return state;

  return {
    ...state,
    clawX: clamp(state.clawX + (rng() - 0.5) * 2.8, 8, 92),
  };
}

export function advanceConveyor(state: ClawGameState): ClawGameState {
  if (state.phase !== "aiming") return state;

  return {
    ...state,
    items: wrapConveyorItems(
      state.items.map((item) =>
        item.grabbed ? item : { ...item, x: item.x + CONVEYOR_STEP },
      ),
    ),
  };
}

export function startDrop(state: ClawGameState): ClawGameState {
  if (state.phase !== "aiming" || state.attemptsLeft <= 0) return state;

  return {
    ...state,
    phase: "dropping",
    clawY: CLAW_HOME_Y,
    lastCaughtIds: [],
    message: gameFeedbackCopy.dropping,
  };
}

export function tickClaw(state: ClawGameState, rng = Math.random): ClawGameState {
  if (state.phase === "dropping") {
    const nextY = state.clawY + 12;
    if (nextY < CLAW_DROP_Y) {
      return {
        ...state,
        clawY: nextY,
      };
    }
    return resolveDrop({
      ...state,
      clawY: CLAW_DROP_Y,
    }, rng);
  }

  if (state.phase === "returning") {
    const nextY = state.clawY - 14;
    if (nextY > CLAW_HOME_Y) {
      return {
        ...state,
        clawY: nextY,
      };
    }

    return {
      ...state,
      clawY: CLAW_HOME_Y,
      phase: state.attemptsLeft <= 0 ? "finished" : "aiming",
      message: state.attemptsLeft <= 0 ? `${gameFeedbackCopy.finished} ${state.message}` : state.message,
    };
  }

  return state;
}

function resolveDrop(state: ClawGameState, rng: () => number): ClawGameState {
  const availableTargets = getSortedTargets(state.clawX, state.items);
  const nearestTarget = availableTargets[0];
  const target = getCatchTarget(state.clawX, state.items);
  const result = target ? resolveCatchAttempt(target.distance, rng) : null;
  const deliveredItem =
    target && result && result.initiallyCaught && !result.slipped ? target.item : null;
  const deliveredIngredients = deliveredItem ? [deliveredItem.ingredient] : [];
  const nextAttempts = state.attemptsLeft - 1;

  return {
    ...state,
    phase: "returning",
    attemptsLeft: nextAttempts,
    caughtCounts: addIngredients(state.caughtCounts, deliveredIngredients),
    items: state.items.map((item) =>
      deliveredItem?.id === item.id ? { ...item, grabbed: true } : item,
    ),
    lastCaughtIds: deliveredItem ? [deliveredItem.id] : [],
    message: getAttemptMessage(nearestTarget?.distance, result),
  };
}

function wrapConveyorItems(items: PlayfieldItem[]): PlayfieldItem[] {
  const activeItems = items.filter((item) => !item.grabbed);
  if (activeItems.length === 0) return items;

  let leftmostX = Math.min(...activeItems.map((item) => item.x));
  const wrappedPositions = new Map<string, number>();
  const exitingItems = activeItems
    .filter((item) => item.x > CONVEYOR_RIGHT_WRAP_X)
    .sort((a, b) => b.x - a.x);

  exitingItems.forEach((item) => {
    leftmostX -= CONVEYOR_ITEM_SPACING;
    wrappedPositions.set(item.id, leftmostX);
  });

  if (wrappedPositions.size === 0) return items;

  return items.map((item) =>
    wrappedPositions.has(item.id)
      ? { ...item, x: wrappedPositions.get(item.id) ?? item.x }
      : item,
  );
}

function getSortedTargets(
  clawX: number,
  items: PlayfieldItem[],
): Array<{ item: PlayfieldItem; distance: number }> {
  return items
    .filter((item) => !item.grabbed)
    .map((item) => ({
      item,
      distance: getCatchDistance(clawX, item),
    }))
    .sort((a, b) => a.distance - b.distance);
}

function getCatchTarget(
  clawX: number,
  items: PlayfieldItem[],
): { item: PlayfieldItem; distance: number } | null {
  return (
    getSortedTargets(clawX, items).find(
      ({ distance }) => distance <= getCatchWindow(),
    ) ?? null
  );
}

function getCatchDistance(clawX: number, item: PlayfieldItem): number {
  const verticalDistance = Math.abs(item.y - CLAW_DROP_Y) * VERTICAL_DISTANCE_WEIGHT;
  return Math.hypot(item.x - clawX, verticalDistance);
}

function getCatchWindow(): number {
  return CATCH_WINDOW;
}

function resolveCatchAttempt(
  distance: number,
  rng: () => number,
) {
  const catchWindow = getCatchWindow();
  const alignmentQuality = clamp(1 - distance / catchWindow, 0, 1);
  const variance = (rng() - 0.5) * CATCH_VARIANCE_RANGE;

  const catchChance = clamp(
    BASE_CATCH_CHANCE + alignmentQuality * ALIGNMENT_STRICTNESS + variance,
    MIN_CATCH_CHANCE,
    MAX_CATCH_CHANCE,
  );
  const initiallyCaught = rng() < catchChance;

  const slipChance = clamp(
    BASE_SLIP_CHANCE - alignmentQuality * ALIGNMENT_SLIP_BONUS,
    MIN_SLIP_CHANCE,
    MAX_SLIP_CHANCE,
  );

  return {
    initiallyCaught,
    slipped: initiallyCaught && rng() < slipChance,
  };
}

function getAttemptMessage(
  distance: number | undefined,
  result: ReturnType<typeof resolveCatchAttempt> | null,
): string {
  if (result?.initiallyCaught && !result.slipped) {
    return randomMessage(gameFeedbackCopy.success);
  }

  if (result?.slipped) {
    return randomMessage(gameFeedbackCopy.slipped);
  }

  if (distance !== undefined && distance <= getNearMissWindow()) {
    return gameFeedbackCopy.nearMiss;
  }

  return randomMessage(gameFeedbackCopy.miss);
}

function getNearMissWindow(): number {
  return CLAW_HITBOX_WIDTH + NEAR_MISS_DISTANCE;
}

function randomMessage(messages: string[]): string {
  return messages[Math.floor(Math.random() * messages.length)];
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
