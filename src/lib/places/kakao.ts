import { getPlaceThumbnailUrls } from "@/lib/places/placeThumbnails";
import type { BudgetTierId, RestaurantOption } from "@/lib/types";

export interface KakaoPlaceDocument {
  id: string;
  place_name: string;
  category_name: string;
  category_group_code?: string;
  category_group_name?: string;
  phone?: string;
  address_name?: string;
  road_address_name?: string;
  x: string;
  y: string;
  place_url?: string;
  distance?: string;
}

interface NormalizeKakaoPlacesContext {
  budgetTier: BudgetTierId;
  recommendedTags: string[];
}

const TAG_KEYWORDS: Record<string, string[]> = {
  밥: ["한식", "백반", "덮밥"],
  면: ["국수", "라멘", "우동", "파스타"],
  고기: ["고기", "제육", "돈까스"],
  채소: ["샐러드", "포케"],
  국물: ["국밥", "찌개", "탕"],
  매운맛: ["매운 음식", "떡볶이"],
  디저트: ["디저트", "베이커리"],
  카페인: ["카페", "커피"],
  가성비: ["분식", "김밥", "백반"],
  플렉스: ["스테이크", "초밥"],
  든든: ["한식", "국밥"],
};

const BUDGET_KEYWORDS: Record<BudgetTierId, string[]> = {
  survival: ["분식", "김밥", "백반"],
  normal: ["점심", "한식"],
  solid: ["국밥", "라멘", "덮밥"],
  royal: ["초밥", "스테이크", "파스타"],
};

export function createKakaoSearchQueries(
  recommendedTags: string[],
  budgetTier: BudgetTierId,
): string[] {
  const tagKeywords = recommendedTags.flatMap((tag) => TAG_KEYWORDS[tag] ?? []);
  const keywords = [...tagKeywords, ...BUDGET_KEYWORDS[budgetTier], "점심"];
  const uniqueKeywords = Array.from(new Set(keywords));

  return uniqueKeywords.slice(0, 3);
}

export function normalizeKakaoPlaces(
  documents: KakaoPlaceDocument[],
  context: NormalizeKakaoPlacesContext,
): RestaurantOption[] {
  const seen = new Set<string>();

  return documents
    .filter((document) => {
      if (seen.has(document.id)) return false;
      seen.add(document.id);
      return Boolean(document.place_name);
    })
    .map((document) => {
      const tags = inferTags(document, context.recommendedTags);
      const category = getCategoryLeaf(document.category_name) ?? "음식점";

      return {
        id: `kakao-${document.id}`,
        source: "kakao",
        externalId: document.id,
        placeName: document.place_name,
        menuName: "현장에서 고른 메뉴",
        orderGuide: createOrderGuide(document, tags),
        category,
        tags,
        budgetTier: context.budgetTier,
        distanceMeters: parseNumber(document.distance, 9999),
        thumbnailUrls: getPlaceThumbnailUrls({
          category,
          tags,
          budgetTier: context.budgetTier,
        }),
        placeUrl: document.place_url,
        addressName: document.address_name,
        roadAddressName: document.road_address_name,
        phone: document.phone,
        latitude: parseNumber(document.y),
        longitude: parseNumber(document.x),
      };
    });
}

function inferTags(
  document: KakaoPlaceDocument,
  recommendedTags: string[],
): string[] {
  const category = document.category_name;
  const placeName = document.place_name;
  const haystack = `${category} ${placeName}`;
  const tags = new Set(recommendedTags);

  addTagWhen(tags, haystack, ["한식", "백반", "덮밥", "김밥"], ["밥"]);
  addTagWhen(tags, haystack, ["국수", "라멘", "우동", "소바", "파스타"], ["면"]);
  addTagWhen(tags, haystack, ["고기", "육류", "제육", "돈까스", "치킨"], ["고기", "단백질"]);
  addTagWhen(tags, haystack, ["샐러드", "포케"], ["채소", "가벼운"]);
  addTagWhen(tags, haystack, ["국밥", "찌개", "탕", "순대"], ["국물", "속풀이"]);
  addTagWhen(tags, haystack, ["매운", "떡볶이", "낙지"], ["매운맛", "칼칼"]);
  addTagWhen(tags, haystack, ["분식", "김밥"], ["가성비", "혼밥"]);
  addTagWhen(tags, haystack, ["카페", "커피"], ["카페인", "커피"]);
  addTagWhen(tags, haystack, ["디저트", "베이커리", "빵"], ["디저트", "달달"]);

  if (tags.size === 0) tags.add("점심");

  return Array.from(tags).slice(0, 6);
}

function addTagWhen(
  tags: Set<string>,
  haystack: string,
  keywords: string[],
  values: string[],
) {
  if (!keywords.some((keyword) => haystack.includes(keyword))) return;
  values.forEach((value) => tags.add(value));
}

function createOrderGuide(document: KakaoPlaceDocument, tags: string[]): string {
  const category = getCategoryLeaf(document.category_name);
  const hasTag = (tag: string) => tags.includes(tag);

  if (hasTag("국물")) {
    return "국물 있는 메뉴부터 봐주세요. 오늘 조합이 그쪽으로 손 흔들고 있어요.";
  }

  if (hasTag("매운맛")) {
    return "매콤한 메뉴가 있으면 먼저 체크해보세요. 오늘의 주인공 후보예요.";
  }

  if (hasTag("면")) {
    return "면 메뉴 쪽이 잘 맞아요. 메뉴판에서 면류부터 훑어보세요.";
  }

  if (hasTag("채소") || hasTag("가벼운")) {
    return "가볍게 먹을 수 있는 메뉴부터 봐주세요. 오후의 나를 배려하는 선택이에요.";
  }

  if (hasTag("고기") || hasTag("단백질")) {
    return "고기나 단백질 들어간 메뉴가 잘 맞아요. 오후 체력 충전용으로요.";
  }

  if (category && category !== "음식점" && category !== "카페") {
    return `${category} 안에서 예산 맞는 메뉴부터 봐주세요. 지갑이 보고 있어요.`;
  }

  return "메뉴판에서 오늘 힌트랑 맞는 메뉴를 골라보세요.";
}

function getCategoryLeaf(categoryName: string): string | null {
  const parts = categoryName
    .split(">")
    .map((part) => part.trim())
    .filter(Boolean);

  return parts.length > 0 ? parts[parts.length - 1] : null;
}

function parseNumber(value: string | undefined, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
