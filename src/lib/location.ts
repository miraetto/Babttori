import type { UserCoordinates } from "@/lib/types";

export type LocationRequestResult =
  | { status: "ready"; coordinates: UserCoordinates }
  | { status: "unsupported" | "denied" | "error"; message: string };

export function requestCurrentLocation(): Promise<LocationRequestResult> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve({
      status: "unsupported",
      message: "이 브라우저에서는 위치를 쓸 수 없어요. 기본 추천으로 갈게요.",
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          status: "ready",
          coordinates: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
        });
      },
      (error) => {
        resolve({
          status: error.code === error.PERMISSION_DENIED ? "denied" : "error",
          message:
            error.code === error.PERMISSION_DENIED
              ? "위치 없이 기본 추천으로 갈게요."
              : "위치를 못 읽었어요. 기본 추천으로 갈게요.",
        });
      },
      {
        enableHighAccuracy: false,
        maximumAge: 1000 * 60 * 10,
        timeout: 7000,
      },
    );
  });
}
