import type { ActualMeal, LunchRecord, LunchResult, RestaurantOption } from "./types";

const STORAGE_KEY = "babttori.lunchRecords.v1";

export function loadLunchRecords(): LunchRecord[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LunchRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLunchRecords(records: LunchRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function saveResultAsRecord(result: LunchResult): LunchRecord {
  const records = loadLunchRecords();
  const dateKey = toDateKey(new Date(result.playedAt));
  const nextRecord: LunchRecord = {
    id: result.id,
    dateKey,
    result,
    actualMeal: records.find((record) => record.dateKey === dateKey)?.actualMeal,
  };
  const withoutSameDay = records.filter((record) => record.dateKey !== dateKey);
  const nextRecords = [nextRecord, ...withoutSameDay].sort((a, b) =>
    b.dateKey.localeCompare(a.dateKey),
  );

  saveLunchRecords(nextRecords);
  return nextRecord;
}

export function findRecordById(recordId: string): LunchRecord | undefined {
  return loadLunchRecords().find((record) => record.id === recordId);
}

export function getLatestRecord(): LunchRecord | undefined {
  return loadLunchRecords().sort((a, b) => b.dateKey.localeCompare(a.dateKey))[0];
}

export function updateActualMeal(
  recordId: string,
  actualMeal: ActualMeal,
): LunchRecord[] {
  const nextRecords = loadLunchRecords().map((record) =>
    record.id === recordId ? { ...record, actualMeal } : record,
  );
  saveLunchRecords(nextRecords);
  return nextRecords;
}

export function createActualMealFromRecommendation(
  option: RestaurantOption,
): ActualMeal {
  const isRealPlaceWithoutExactMenu = option.source === "kakao";

  return {
    menuName: isRealPlaceWithoutExactMenu ? "현장에서 고른 메뉴" : option.menuName,
    placeName: option.placeName,
    price: null,
    memo: "추천대로 먹었어요.",
    updatedAt: new Date().toISOString(),
  };
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentWeekDays(baseDate = new Date()): string[] {
  const start = new Date(baseDate);
  const day = start.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + mondayOffset);
  start.setHours(0, 0, 0, 0);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return toDateKey(date);
  });
}
