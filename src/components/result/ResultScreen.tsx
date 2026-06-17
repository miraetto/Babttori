"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { IngredientSprite } from "@/components/IngredientSprite";
import { AppFrame } from "@/components/ui/AppFrame";
import { PixelCard } from "@/components/ui/PixelCard";
import { PixelLink } from "@/components/ui/PixelButton";
import { resultCopy } from "@/lib/copy";
import { INGREDIENT_META, getSortedIngredientCounts } from "@/lib/ingredients";
import { findRecordById, getLatestRecord } from "@/lib/storage";
import type { LunchRecord, RestaurantOption, UserCoordinates } from "@/lib/types";
import styles from "./ResultScreen.module.css";

export function ResultScreen() {
  const searchParams = useSearchParams();
  const [record, setRecord] = useState<LunchRecord | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const id = searchParams.get("id");
    setRecord(id ? findRecordById(id) ?? null : getLatestRecord() ?? null);
    setLoaded(true);
  }, [searchParams]);

  if (!loaded) {
    return <AppFrame />;
  }

  if (!record) {
    return (
      <AppFrame>
        <section className={styles.empty}>
          <h1>{resultCopy.emptyTitle}</h1>
          <p>{resultCopy.emptyBody}</p>
          <PixelLink href="/game" variant="primary">
            {resultCopy.startAction}
          </PixelLink>
        </section>
      </AppFrame>
    );
  }

  const { result } = record;
  const ingredients = getSortedIngredientCounts(result.counts);
  const menuHint = getResultMenuHint(result.recommendations, result.recommendedTags);

  return (
    <AppFrame>
      <section className={styles.screen}>
        <div className={styles.hero}>
          <span className={styles.kicker}>
            {result.totalItems}
            {resultCopy.collectedSuffix}
          </span>
          <h1 className={styles.title}>{result.personalityTitle}</h1>
          <p className={styles.summary}>{result.personalitySummary}</p>
          <div className={styles.budget}>
            <span className={styles.budgetLabel}>{resultCopy.budgetTitle}</span>
            <span className={styles.budgetTitle}>{result.budgetTier.title}</span>
            <span className={styles.budgetRange}>{result.budgetTier.priceRange}</span>
          </div>
        </div>

        <PixelCard className={styles.section}>
          <h2 className={styles.sectionTitle}>{resultCopy.ingredientsTitle}</h2>
          <div className={styles.ingredientList}>
            {ingredients.length > 0 ? (
              ingredients.map((item) => (
                <div className={styles.ingredientItem} key={item.type}>
                  <IngredientSprite ingredient={item.type} size={30} />
                  <span>{INGREDIENT_META[item.type].label}</span>
                  <strong>{item.count}</strong>
                </div>
              ))
            ) : (
              <div className={styles.ingredientItem}>{resultCopy.emptyIngredients}</div>
            )}
          </div>
        </PixelCard>

        <PixelCard className={styles.section} soft>
          <h2 className={styles.sectionTitle}>{resultCopy.tagsTitle}</h2>
          <div className={styles.tags}>
            {result.recommendedTags.map((tag) => (
              <span className={styles.tag} key={tag}>
                #{tag}
              </span>
            ))}
          </div>
          <p className={styles.menuHint}>{menuHint}</p>
        </PixelCard>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>{resultCopy.recommendationsTitle}</h2>
          {result.recommendationNotice ? (
            <p className={styles.recommendationNotice}>{result.recommendationNotice}</p>
          ) : null}
          <div className={styles.recommendations}>
            {result.recommendations.map((option) => (
              <RecommendationCard
                key={option.id}
                option={option}
                origin={result.searchLocation}
              />
            ))}
          </div>
        </section>

        <div className={styles.actions}>
          <PixelLink href="/history" variant="secondary" full>
            {resultCopy.saveAction}
          </PixelLink>
          <PixelLink href="/game" variant="quiet" full>
            {resultCopy.retryAction}
          </PixelLink>
        </div>
      </section>
    </AppFrame>
  );
}

function RecommendationCard({
  option,
  origin,
}: {
  option: RestaurantOption;
  origin?: UserCoordinates;
}) {
  const thumbnailUrls = option.thumbnailUrls?.slice(0, 2) ?? [];
  const kakaoMapUrl = getKakaoMapUrl(option);
  const cardContent = (
    <>
      <div className={styles.thumbnailStrip} aria-label={`${option.placeName} 썸네일`}>
        <MapPreview option={option} origin={origin} />
        {thumbnailUrls.map((thumbnailUrl, index) => (
          <img
            alt=""
            className={styles.thumbnail}
            key={thumbnailUrl}
            loading={index === 0 ? "eager" : "lazy"}
            src={thumbnailUrl}
          />
        ))}
      </div>
      <div className={styles.recommendationTop}>
        <h3 className={styles.place}>{option.placeName}</h3>
        <span className={styles.distance}>{option.distanceMeters}m</span>
      </div>
    </>
  );

  return (
    <a
      aria-label={`${option.placeName} 카카오지도 열기`}
      className={`${styles.recommendation} ${styles.clickableRecommendation}`}
      href={kakaoMapUrl}
      rel="noreferrer"
      target="_blank"
    >
      {cardContent}
    </a>
  );
}

function getKakaoMapUrl(option: RestaurantOption): string {
  if (option.placeUrl) return option.placeUrl;

  const searchKeyword = [
    option.placeName,
    option.roadAddressName ?? option.addressName ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return `https://map.kakao.com/link/search/${encodeURIComponent(searchKeyword)}`;
}

function MapPreview({
  option,
  origin,
}: {
  option: RestaurantOption;
  origin?: UserCoordinates;
}) {
  const marker = getMapMarkerInfo(option, origin);

  return (
    <div
      className={styles.mapPreview}
      style={
        {
          "--pin-x": `${marker.x}%`,
          "--pin-y": `${marker.y}%`,
          "--route-angle": `${marker.routeAngle}deg`,
          "--route-length": `${marker.routeLength}%`,
        } as CSSProperties
      }
    >
      <span className={styles.mapRoads} aria-hidden="true" />
      <span className={styles.mapCenter} aria-hidden="true">
        나
      </span>
      <span className={styles.mapRoute} aria-hidden="true" />
      <span className={styles.mapPin} aria-hidden="true" />
      <span className={styles.mapInfo}>
        <span>{marker.hasDirection ? "내 위치 기준" : "거리 기준"}</span>
        <strong>{marker.directionLabel}</strong>
        <em>
          {option.distanceMeters}m · 도보 {marker.walkMinutes}분
        </em>
      </span>
    </div>
  );
}

function getResultMenuHint(
  recommendations: RestaurantOption[],
  recommendedTags: string[],
): string {
  const guidedHint = recommendations.find((option) => option.orderGuide)?.orderGuide;
  if (guidedHint) return guidedHint;

  if (recommendedTags.includes("국물")) {
    return "국물 있는 메뉴부터 봐주세요. 오늘은 따끈한 쪽이 잘 맞아요.";
  }

  if (recommendedTags.includes("매운맛")) {
    return "매콤한 메뉴가 보이면 우선 후보에 올려보세요. 혀가 먼저 출근할지도 몰라요.";
  }

  if (recommendedTags.includes("면")) {
    return "면 메뉴 먼저 훑어보세요. 오늘 흐름이 그쪽으로 기울었어요.";
  }

  if (recommendedTags.includes("채소") || recommendedTags.includes("가벼운")) {
    return "가볍게 먹을 수 있는 메뉴가 잘 맞아요. 오후의 나를 위한 작은 친절이에요.";
  }

  if (recommendedTags.includes("고기") || recommendedTags.includes("단백질")) {
    return "고기나 단백질 들어간 메뉴가 든든하게 맞아요. 배가 회의록에 남길 맛이에요.";
  }

  if (recommendedTags.includes("가성비")) {
    return "예산 안에서 든든한 한 끼를 먼저 노려보세요. 지갑이 안도의 숨을 쉬어요.";
  }

  return "메뉴판에서 오늘 힌트랑 맞는 걸 골라보세요.";
}

function getMapMarkerInfo(
  option: RestaurantOption,
  origin?: UserCoordinates,
): {
  x: number;
  y: number;
  routeAngle: number;
  routeLength: number;
  directionLabel: string;
  walkMinutes: number;
  hasDirection: boolean;
} {
  const walkMinutes = Math.max(1, Math.round(option.distanceMeters / 75));

  if (
    origin &&
    typeof option.latitude === "number" &&
    typeof option.longitude === "number"
  ) {
    const metersPerDegreeLatitude = 111_320;
    const metersPerDegreeLongitude =
      metersPerDegreeLatitude * Math.cos((origin.latitude * Math.PI) / 180);
    const eastMeters = (option.longitude - origin.longitude) * metersPerDegreeLongitude;
    const northMeters = (option.latitude - origin.latitude) * metersPerDegreeLatitude;
    const rangeMeters = 1000;
    const x = clamp(50 + (eastMeters / rangeMeters) * 34, 14, 86);
    const y = clamp(50 - (northMeters / rangeMeters) * 34, 14, 86);
    const routeLength = clamp(Math.hypot(x - 50, y - 50), 14, 44);

    return {
      x,
      y,
      routeAngle: getRouteAngle(x, y),
      routeLength,
      directionLabel: getDirectionLabel(eastMeters, northMeters),
      walkMinutes,
      hasDirection: true,
    };
  }

  const hash = hashString(option.id);
  const angle = (hash % 360) * (Math.PI / 180);
  const radius = clamp(12 + option.distanceMeters / 38, 18, 40);
  const x = clamp(50 + Math.cos(angle) * radius, 14, 86);
  const y = clamp(50 + Math.sin(angle) * radius, 14, 86);

  return {
    x,
    y,
    routeAngle: getRouteAngle(x, y),
    routeLength: clamp(radius, 14, 44),
    directionLabel: getDistanceLabel(option.distanceMeters),
    walkMinutes,
    hasDirection: false,
  };
}

function getRouteAngle(x: number, y: number): number {
  return (Math.atan2(y - 50, x - 50) * 180) / Math.PI;
}

function getDirectionLabel(eastMeters: number, northMeters: number): string {
  const bearing = (Math.atan2(eastMeters, northMeters) * 180) / Math.PI;
  const normalizedBearing = (bearing + 360) % 360;
  const directions = [
    "북쪽",
    "북동쪽",
    "동쪽",
    "남동쪽",
    "남쪽",
    "남서쪽",
    "서쪽",
    "북서쪽",
  ];
  const index = Math.round(normalizedBearing / 45) % directions.length;
  return directions[index];
}

function getDistanceLabel(distanceMeters: number): string {
  if (distanceMeters <= 300) return "가까워요";
  if (distanceMeters <= 650) return "살짝 걸어요";
  return "멀진 않아요";
}

function hashString(value: string): number {
  return Array.from(value).reduce(
    (hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0,
    7,
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
