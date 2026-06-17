import { NextResponse } from "next/server";
import {
  createKakaoSearchQueries,
  normalizeKakaoPlaces,
  type KakaoPlaceDocument,
} from "@/lib/places/kakao";
import type { BudgetTierId, PlaceSource, RestaurantOption } from "@/lib/types";

export const dynamic = "force-dynamic";

const KAKAO_KEYWORD_SEARCH_URL =
  "https://dapi.kakao.com/v2/local/search/keyword.json";
const DEFAULT_RADIUS_METERS = 1000;
const MAX_RADIUS_METERS = 2000;
const MAX_QUERY_COUNT = 3;
const MIN_RECOMMENDATION_COUNT = 3;

interface PlacesApiResponse {
  options: RestaurantOption[];
  source: PlaceSource;
  reason?: string;
}

interface KakaoKeywordSearchResponse {
  documents?: KakaoPlaceDocument[];
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const latitude = Number(searchParams.get("lat"));
  const longitude = Number(searchParams.get("lng"));
  const budgetTier = parseBudgetTier(searchParams.get("budgetTier"));
  const recommendedTags = parseTags(searchParams.get("tags"));
  const radiusMeters = clampNumber(
    Number(searchParams.get("radius") ?? DEFAULT_RADIUS_METERS),
    100,
    MAX_RADIUS_METERS,
  );

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return NextResponse.json<PlacesApiResponse>(
      {
        options: [],
        source: "mock",
        reason: "invalid-location",
      },
      { status: 400 },
    );
  }

  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) {
    return NextResponse.json<PlacesApiResponse>({
      options: [],
      source: "mock",
      reason: "missing-kakao-key",
    });
  }

  try {
    const queries = createKakaoSearchQueries(recommendedTags, budgetTier).slice(
      0,
      MAX_QUERY_COUNT,
    );
    const responses = await Promise.all(
      queries.map((query) =>
        searchKakaoKeyword({
          apiKey,
          query,
          latitude,
          longitude,
          radiusMeters,
        }),
      ),
    );
    const documents = responses.flatMap((response) => response.documents ?? []);
    const options = normalizeKakaoPlaces(documents, {
      budgetTier,
      recommendedTags,
    });
    const hasEnoughOptions = options.length >= MIN_RECOMMENDATION_COUNT;

    return NextResponse.json<PlacesApiResponse>({
      options: hasEnoughOptions ? options : [],
      source: hasEnoughOptions ? "kakao" : "mock",
      reason: hasEnoughOptions ? undefined : "insufficient-kakao-result",
    });
  } catch (error) {
    return NextResponse.json<PlacesApiResponse>({
      options: [],
      source: "mock",
      reason:
        error instanceof KakaoPlaceSearchError && error.isAuthorizationError()
          ? "kakao-not-authorized"
          : "kakao-request-failed",
    });
  }
}

async function searchKakaoKeyword({
  apiKey,
  query,
  latitude,
  longitude,
  radiusMeters,
}: {
  apiKey: string;
  query: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}): Promise<KakaoKeywordSearchResponse> {
  const url = new URL(KAKAO_KEYWORD_SEARCH_URL);
  url.searchParams.set("query", query);
  url.searchParams.set("x", String(longitude));
  url.searchParams.set("y", String(latitude));
  url.searchParams.set("radius", String(radiusMeters));
  url.searchParams.set("sort", "distance");
  url.searchParams.set("size", "15");

  const response = await fetch(url, {
    headers: {
      Authorization: `KakaoAK ${apiKey}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new KakaoPlaceSearchError(response.status);
  }

  return response.json() as Promise<KakaoKeywordSearchResponse>;
}

class KakaoPlaceSearchError extends Error {
  constructor(readonly status: number) {
    super("Kakao place search failed");
  }

  isAuthorizationError() {
    return this.status === 401 || this.status === 403;
  }
}

function parseBudgetTier(value: string | null): BudgetTierId {
  if (
    value === "survival" ||
    value === "normal" ||
    value === "solid" ||
    value === "royal"
  ) {
    return value;
  }

  return "normal";
}

function parseTags(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 6);
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
