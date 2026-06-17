import { getMockRestaurantOptions } from "@/lib/places/mockPlaceRepository";
import type {
  BudgetTierId,
  PlaceSource,
  RestaurantOption,
  UserCoordinates,
} from "@/lib/types";

interface SearchNearbyPlacesInput {
  location: UserCoordinates | null;
  budgetTier: BudgetTierId;
  recommendedTags: string[];
}

export interface SearchNearbyPlacesResult {
  options: RestaurantOption[];
  source: PlaceSource;
  notice: string;
}

interface PlacesApiResponse {
  options?: RestaurantOption[];
  source?: PlaceSource;
  reason?: string;
}

export async function searchNearbyPlaces({
  location,
  budgetTier,
  recommendedTags,
}: SearchNearbyPlacesInput): Promise<SearchNearbyPlacesResult> {
  if (!location) {
    return createMockPlaceResult("위치 없이 기본 추천으로 골랐어요.");
  }

  try {
    const params = new URLSearchParams({
      lat: String(location.latitude),
      lng: String(location.longitude),
      budgetTier,
      tags: recommendedTags.join(","),
      radius: "1000",
    });
    const response = await fetch(`/api/places?${params.toString()}`);

    if (!response.ok) {
      return createMockPlaceResult("근처 검색이 잠깐 삐끗해서 기본 추천으로 골랐어요.");
    }

    const data = (await response.json()) as PlacesApiResponse;
    if (data.source === "kakao" && data.options && data.options.length >= 3) {
      return {
        options: data.options,
        source: "kakao",
        notice: "현재 위치 근처 후보로 골랐어요.",
      };
    }

    return createMockPlaceResult(getFallbackNotice(data.reason));
  } catch {
    return createMockPlaceResult("근처 검색이 잠깐 삐끗해서 기본 추천으로 골랐어요.");
  }
}

function createMockPlaceResult(notice: string): SearchNearbyPlacesResult {
  return {
    options: getMockRestaurantOptions(),
    source: "mock",
    notice,
  };
}

function getFallbackNotice(reason: string | undefined): string {
  if (reason === "missing-kakao-key") {
    return "아직 실제 장소 키가 없어서 기본 추천으로 보여드릴게요.";
  }

  if (reason === "kakao-not-authorized") {
    return "카카오맵/로컬 API가 아직 앱에서 꺼져 있어서 기본 추천으로 골랐어요.";
  }

  if (reason === "insufficient-kakao-result") {
    return "근처 후보가 부족해서 기본 추천으로 골랐어요.";
  }

  if (reason === "invalid-location") {
    return "위치를 읽지 못해서 기본 추천으로 골랐어요.";
  }

  return "기본 추천으로 골랐어요.";
}
