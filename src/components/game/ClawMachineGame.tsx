"use client";

import { useEffect, useReducer, type CSSProperties } from "react";
import { IngredientSprite } from "@/components/IngredientSprite";
import { PixelButton } from "@/components/ui/PixelButton";
import { PixelCard } from "@/components/ui/PixelCard";
import { gameCopy } from "@/lib/copy";
import { INGREDIENT_META, getSortedIngredientCounts, getTotalCount } from "@/lib/ingredients";
import type { IngredientCounts } from "@/lib/types";
import {
  advanceConveyor,
  createInitialGameState,
  driftClaw,
  getCurrentTargetItemId,
  moveClaw,
  startDrop,
  tickClaw,
  type ClawGameState,
  type MoveDirection,
} from "@/lib/game/clawMachine";
import styles from "./ClawMachineGame.module.css";

type GameAction =
  | { type: "move"; direction: MoveDirection }
  | { type: "drop" }
  | { type: "tick" }
  | { type: "drift" }
  | { type: "conveyor" };

function gameReducer(state: ClawGameState, action: GameAction): ClawGameState {
  switch (action.type) {
    case "move":
      return moveClaw(state, action.direction);
    case "drop":
      return startDrop(state);
    case "tick":
      return tickClaw(state);
    case "drift":
      return driftClaw(state);
    case "conveyor":
      return advanceConveyor(state);
    default:
      return state;
  }
}

interface ClawMachineGameProps {
  onComplete: (counts: IngredientCounts) => void;
  saving?: boolean;
}

export function ClawMachineGame({ onComplete, saving = false }: ClawMachineGameProps) {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createInitialGameState(Math.random),
  );
  const totalCaught = getTotalCount(state.caughtCounts);
  const canAim = state.phase === "aiming" && state.attemptsLeft > 0;
  const isFinished = state.phase === "finished";
  const targetItemId =
    state.phase === "aiming" || state.phase === "dropping"
      ? getCurrentTargetItemId(state)
      : null;
  const hasRecentCatch = state.lastCaughtIds.length > 0;

  useEffect(() => {
    if (state.phase !== "dropping" && state.phase !== "returning") return;

    const interval = window.setInterval(() => {
      dispatch({ type: "tick" });
    }, 85);

    return () => window.clearInterval(interval);
  }, [state.phase]);

  useEffect(() => {
    if (!canAim) return;

    const interval = window.setInterval(() => {
      dispatch({ type: "conveyor" });
    }, 120);

    return () => window.clearInterval(interval);
  }, [canAim]);

  useEffect(() => {
    if (!canAim) return;

    const interval = window.setInterval(() => {
      dispatch({ type: "drift" });
    }, 620);

    return () => window.clearInterval(interval);
  }, [canAim]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        dispatch({ type: "move", direction: "left" });
      }
      if (event.key === "ArrowRight") {
        dispatch({ type: "move", direction: "right" });
      }
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        dispatch({ type: "drop" });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <section className={styles.game} aria-label="밥또리 인형뽑기 게임">
      <div className={styles.hud}>
        <div className={styles.hudItem}>
          <span className={styles.hudLabel}>{gameCopy.remainingAttempts}</span>
          <strong className={styles.hudValue}>{state.attemptsLeft}회</strong>
        </div>
        <div className={styles.hudItem}>
          <span className={styles.hudLabel}>{gameCopy.caughtIngredients}</span>
          <strong className={styles.hudValue}>{totalCaught}개</strong>
        </div>
      </div>

      <details className={styles.rulesDisclosure}>
        <summary className={styles.rulesToggle}>
          {gameCopy.rulesButton}
        </summary>
        <PixelCard className={styles.rulesCard} soft>
          <h2 className={styles.rulesTitle}>{gameCopy.rulesTitle}</h2>
          <p className={styles.rulesBody}>{gameCopy.rulesBody}</p>
          <ul className={styles.rulesList}>
            {gameCopy.rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </PixelCard>
      </details>

      <div className={`${styles.machine} ${hasRecentCatch ? styles.machineCaught : ""}`}>
        <div className={styles.machineHeader}>
          <span className={styles.machineTitle}>LUNCH CLAW 08</span>
          <span className={styles.lampRow} aria-hidden="true">
            <span className={styles.lamp} />
            <span className={styles.lamp} />
            <span className={styles.lamp} />
          </span>
        </div>

        <div className={styles.playfield}>
          <div className={styles.floor} />
          <div className={styles.conveyorBelt} aria-hidden="true" />

          {state.items.map((item) => (
            <IngredientSprite
              key={item.id}
              className={`${styles.prize} ${
                item.id === targetItemId ? styles.targetedPrize : ""
              } ${item.grabbed ? styles.grabbed : ""}`}
              ingredient={item.ingredient}
              showLabel
              size={34}
              style={
                {
                  "--item-x": `${item.x}%`,
                  "--item-y": `${item.y}%`,
                } as CSSProperties
              }
            />
          ))}

          <div className={styles.rail} />
          <div
            className={styles.claw}
            style={
              {
                "--claw-x": `${state.clawX}%`,
                "--claw-y": `${state.clawY}%`,
              } as CSSProperties
            }
          >
            <span className={styles.cable} />
            <span className={styles.clawHead} />
            <span className={styles.armLeft} />
            <span className={styles.armRight} />
          </div>
          {hasRecentCatch ? (
            <div
              aria-hidden="true"
              className={styles.catchBurst}
              style={
                {
                  "--burst-x": `${state.clawX}%`,
                  "--burst-y": `${Math.min(state.clawY + 24, 88)}%`,
                } as CSSProperties
              }
            >
              <span className={styles.burstLabel}>쏙!</span>
              <span className={`${styles.catchSparkle} ${styles.sparkleOne}`} />
              <span className={`${styles.catchSparkle} ${styles.sparkleTwo}`} />
              <span className={`${styles.catchSparkle} ${styles.sparkleThree}`} />
              <span className={`${styles.catchSparkle} ${styles.sparkleFour}`} />
              <span className={`${styles.catchSparkle} ${styles.sparkleFive}`} />
            </div>
          ) : null}
          <div
            className={`${styles.tray} ${hasRecentCatch ? styles.trayCaught : ""}`}
            aria-hidden="true"
          />
        </div>

        <div className={styles.message}>
          <span>{state.message}</span>
          <span className={styles.caughtRow} aria-label="방금 뽑은 재료">
            {state.lastCaughtIds.map((id) => {
              const item = state.items.find((candidate) => candidate.id === id);
              return item ? (
                <IngredientSprite key={id} ingredient={item.ingredient} size={24} />
              ) : null;
            })}
          </span>
        </div>
      </div>

      <div className={styles.controls}>
        <PixelButton
          aria-label="집게 왼쪽 이동"
          disabled={!canAim}
          onClick={() => dispatch({ type: "move", direction: "left" })}
          variant="quiet"
        >
          ←
        </PixelButton>
        <PixelButton
          aria-label="집게 내리기"
          disabled={!canAim}
          onClick={() => dispatch({ type: "drop" })}
          variant="primary"
        >
          {gameCopy.dropAction}
        </PixelButton>
        <PixelButton
          aria-label="집게 오른쪽 이동"
          disabled={!canAim}
          onClick={() => dispatch({ type: "move", direction: "right" })}
          variant="quiet"
        >
          →
        </PixelButton>
      </div>

      <PixelCard className={styles.summary} soft>
        <h2 className={styles.summaryTitle}>{gameCopy.summaryTitle}</h2>
        <div className={styles.ingredientGrid}>
          {getSortedIngredientCounts(state.caughtCounts).length > 0 ? (
            getSortedIngredientCounts(state.caughtCounts).map((item) => (
              <div className={styles.ingredientCount} key={item.type}>
                <span>{INGREDIENT_META[item.type].label}</span>
                <strong>{item.count}</strong>
              </div>
            ))
          ) : (
            <div className={styles.ingredientCount}>{gameCopy.emptyBasket}</div>
          )}
        </div>
      </PixelCard>

      {isFinished ? (
        <div className={styles.finished}>
          <PixelButton full onClick={() => onComplete(state.caughtCounts)} disabled={saving}>
            {saving ? gameCopy.calculating : gameCopy.resultAction}
          </PixelButton>
        </div>
      ) : null}
    </section>
  );
}
