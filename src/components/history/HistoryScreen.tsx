"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AppFrame } from "@/components/ui/AppFrame";
import { PixelButton, PixelLink } from "@/components/ui/PixelButton";
import { historyCopy } from "@/lib/copy";
import {
  createActualMealFromRecommendation,
  getCurrentWeekDays,
  loadLunchRecords,
  toDateKey,
  updateActualMeal,
} from "@/lib/storage";
import type { ActualMeal, LunchRecord } from "@/lib/types";
import styles from "./HistoryScreen.module.css";

const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

export function HistoryScreen() {
  const [records, setRecords] = useState<LunchRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const todayKey = toDateKey(new Date());
  const weekDays = useMemo(() => getCurrentWeekDays(), []);

  useEffect(() => {
    setRecords(loadLunchRecords());
  }, []);

  const recordsByDate = useMemo(() => {
    return new Map(records.map((record) => [record.dateKey, record]));
  }, [records]);

  const handleAteRecommended = (record: LunchRecord) => {
    const firstRecommendation = record.result.recommendations[0];
    if (!firstRecommendation) return;
    setRecords(
      updateActualMeal(record.id, createActualMealFromRecommendation(firstRecommendation)),
    );
    setEditingId(null);
  };

  const handleSaveActualMeal = (record: LunchRecord, meal: ActualMeal) => {
    setRecords(updateActualMeal(record.id, meal));
    setEditingId(null);
  };

  return (
    <AppFrame>
      <section className={styles.screen}>
        <div className={styles.intro}>
          <h1>{historyCopy.title}</h1>
          <p>{historyCopy.intro}</p>
        </div>

        <div className={styles.week}>
          {weekDays.map((dateKey) => {
            const record = recordsByDate.get(dateKey);
            return (
              <article className={styles.day} key={dateKey}>
                <div className={styles.dayHeader}>
                  <div className={styles.date}>
                    <span className={styles.weekday}>{formatWeekday(dateKey)}요일</span>
                    <span className={styles.dateText}>{formatDate(dateKey)}</span>
                  </div>
                  {dateKey === todayKey ? <span className={styles.today}>오늘</span> : null}
                </div>

                {record ? (
                  <>
                    <div className={styles.columns}>
                      <div className={styles.slot}>
                        <span className={styles.slotTitle}>{historyCopy.recommendation}</span>
                        <p className={styles.mainText}>{record.result.personalityTitle}</p>
                        <p className={styles.subText}>
                          {record.result.budgetTier.title} · {record.result.budgetTier.priceRange}
                        </p>
                        <div className={styles.tagRow}>
                          {record.result.recommendedTags.slice(0, 4).map((tag) => (
                            <span className={styles.tag} key={tag}>
                              {tag}
                            </span>
                          ))}
                        </div>
                        <p className={styles.subText}>
                          첫 후보:{" "}
                          {record.result.recommendations[0]?.placeName ??
                            historyCopy.firstPickFallback}{" "}
                          ·{" "}
                          {record.result.recommendations[0]?.menuName ?? ""}
                        </p>
                      </div>

                      <div className={styles.slot}>
                        <span className={styles.slotTitle}>{historyCopy.actualMeal}</span>
                        {record.actualMeal ? (
                          <>
                            <p className={styles.mainText}>{record.actualMeal.menuName}</p>
                            <p className={styles.subText}>
                              {record.actualMeal.placeName}
                              {record.actualMeal.price
                                ? ` · ${record.actualMeal.price.toLocaleString("ko-KR")}원`
                                : ""}
                            </p>
                            {record.actualMeal.memo ? (
                              <p className={styles.subText}>{record.actualMeal.memo}</p>
                            ) : null}
                          </>
                        ) : (
                          <p className={styles.empty}>{historyCopy.emptyActual}</p>
                        )}
                      </div>
                    </div>

                    {editingId === record.id ? (
                      <ActualMealForm
                        initialMeal={record.actualMeal}
                        onCancel={() => setEditingId(null)}
                        onSave={(meal) => handleSaveActualMeal(record, meal)}
                      />
                    ) : (
                      <div className={styles.quickActions}>
                        <PixelButton
                          onClick={() => handleAteRecommended(record)}
                          size="small"
                          variant="secondary"
                        >
                          {historyCopy.ateRecommended}
                        </PixelButton>
                        <PixelButton
                          onClick={() => setEditingId(record.id)}
                          size="small"
                          variant="quiet"
                        >
                          {historyCopy.manualInput}
                        </PixelButton>
                      </div>
                    )}
                  </>
                ) : (
                  <div className={styles.slot}>
                    <span className={styles.slotTitle}>{historyCopy.recommendation}</span>
                    <p className={styles.empty}>{historyCopy.emptyDay}</p>
                    {dateKey === todayKey ? (
                      <PixelLink href="/game" size="small" variant="primary">
                        오늘 점심 뽑기
                      </PixelLink>
                    ) : null}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </AppFrame>
  );
}

function ActualMealForm({
  initialMeal,
  onCancel,
  onSave,
}: {
  initialMeal?: ActualMeal;
  onCancel: () => void;
  onSave: (meal: ActualMeal) => void;
}) {
  const [menuName, setMenuName] = useState(initialMeal?.menuName ?? "");
  const [placeName, setPlaceName] = useState(initialMeal?.placeName ?? "");
  const [price, setPrice] = useState(initialMeal?.price?.toString() ?? "");
  const [memo, setMemo] = useState(initialMeal?.memo ?? "");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({
      menuName: menuName.trim() || historyCopy.unnamedMenu,
      placeName: placeName.trim() || historyCopy.unknownPlace,
      price: price.trim() ? Number(price) : null,
      memo: memo.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span>{historyCopy.menuName}</span>
        <input
          className={styles.input}
          onChange={(event) => setMenuName(event.target.value)}
          placeholder={historyCopy.menuPlaceholder}
          value={menuName}
        />
      </label>
      <label className={styles.field}>
        <span>{historyCopy.placeName}</span>
        <input
          className={styles.input}
          onChange={(event) => setPlaceName(event.target.value)}
          placeholder={historyCopy.placePlaceholder}
          value={placeName}
        />
      </label>
      <label className={styles.field}>
        <span>{historyCopy.price}</span>
        <input
          className={styles.input}
          inputMode="numeric"
          min="0"
          onChange={(event) => setPrice(event.target.value)}
          placeholder={historyCopy.pricePlaceholder}
          type="number"
          value={price}
        />
      </label>
      <label className={styles.field}>
        <span>{historyCopy.memo}</span>
        <textarea
          className={styles.textarea}
          onChange={(event) => setMemo(event.target.value)}
          placeholder={historyCopy.memoPlaceholder}
          value={memo}
        />
      </label>
      <div className={styles.formActions}>
        <PixelButton type="submit" size="small" variant="primary">
          {historyCopy.save}
        </PixelButton>
        <PixelButton onClick={onCancel} size="small" variant="quiet">
          {historyCopy.cancel}
        </PixelButton>
      </div>
    </form>
  );
}

function formatDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

function formatWeekday(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return WEEKDAY_LABELS[date.getDay()];
}

function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}
