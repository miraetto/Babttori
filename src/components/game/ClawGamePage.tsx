"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AppFrame } from "@/components/ui/AppFrame";
import { PixelButton } from "@/components/ui/PixelButton";
import { PixelCard } from "@/components/ui/PixelCard";
import { gameCopy } from "@/lib/copy";
import { requestCurrentLocation } from "@/lib/location";
import { searchNearbyPlaces } from "@/lib/places/placeRepository";
import { calculateLunchProfile, calculateLunchResult } from "@/lib/recommendation";
import { saveResultAsRecord } from "@/lib/storage";
import type { IngredientCounts, UserCoordinates } from "@/lib/types";
import styles from "@/app/game/page.module.css";

const LOCATION_OPT_OUT_KEY = "babttori.locationOptOut.v1";

const ClawMachineGame = dynamic(
  () => import("./ClawMachineGame").then((module) => module.ClawMachineGame),
  {
    loading: () => (
      <PixelCard className={styles.locationCard} soft>
        {gameCopy.gameLoading}
      </PixelCard>
    ),
    ssr: false,
  },
);

type LocationState =
  | { status: "idle"; message: string; coordinates?: undefined }
  | { status: "requesting"; message: string; coordinates?: undefined }
  | { status: "ready"; message: string; coordinates: UserCoordinates }
  | { status: "fallback"; message: string; coordinates?: undefined };

export function ClawGamePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [locationState, setLocationState] = useState<LocationState>({
    status: "idle",
    message: gameCopy.locationBody,
  });
  const [locationOptedOut, setLocationOptedOut] = useState(false);

  const requestLocation = useCallback(async () => {
    setLocationState({
      status: "requesting",
      message: gameCopy.locationRequesting,
    });
    const result = await requestCurrentLocation();

    if (result.status === "ready") {
      setLocationState({
        status: "ready",
        message: gameCopy.locationReady,
        coordinates: result.coordinates,
      });
      return;
    }

    setLocationState({
      status: "fallback",
      message: result.message || gameCopy.locationFallback,
    });
  }, []);

  useEffect(() => {
    const optedOut =
      window.localStorage.getItem(LOCATION_OPT_OUT_KEY) === "true";
    setLocationOptedOut(optedOut);

    if (optedOut) {
      setLocationState({
        status: "fallback",
        message: gameCopy.locationDisabled,
      });
      return;
    }

    void requestLocation();
  }, [requestLocation]);

  const handleLocationAction = () => {
    if (locationOptedOut) {
      window.localStorage.removeItem(LOCATION_OPT_OUT_KEY);
      setLocationOptedOut(false);
      void requestLocation();
      return;
    }

    if (locationState.status === "ready") {
      window.localStorage.setItem(LOCATION_OPT_OUT_KEY, "true");
      setLocationOptedOut(true);
      setLocationState({
        status: "fallback",
        message: gameCopy.locationDisabled,
      });
      return;
    }

    void requestLocation();
  };

  const handleComplete = async (counts: IngredientCounts) => {
    setSaving(true);
    const profile = calculateLunchProfile(counts);
    const placeResult = await searchNearbyPlaces({
      location: locationState.status === "ready" ? locationState.coordinates : null,
      budgetTier: profile.budgetTier.id,
      recommendedTags: profile.recommendedTags,
    });
    const result = calculateLunchResult(counts, new Date(), {
      restaurantOptions: placeResult.options,
      recommendationSource: placeResult.source,
      recommendationNotice: placeResult.notice,
      searchLocation: locationState.status === "ready" ? locationState.coordinates : undefined,
    });
    const record = saveResultAsRecord(result);
    router.push(`/result?id=${record.id}`);
  };

  return (
    <AppFrame>
      <section className={styles.intro}>
        <h1 className={styles.title}>{gameCopy.title}</h1>
        <p className={styles.copy}>{gameCopy.intro}</p>
      </section>
      <PixelCard className={styles.locationCard} soft>
        <div className={styles.locationText}>
          <h2>{gameCopy.locationTitle}</h2>
          <p>{locationState.message}</p>
        </div>
        <PixelButton
          className={styles.locationButton}
          disabled={saving || locationState.status === "requesting"}
          onClick={handleLocationAction}
          size="small"
          variant={locationOptedOut ? "secondary" : "quiet"}
        >
          {getLocationActionLabel(locationState, locationOptedOut)}
        </PixelButton>
      </PixelCard>
      <ClawMachineGame onComplete={handleComplete} saving={saving} />
    </AppFrame>
  );
}

function getLocationActionLabel(
  locationState: LocationState,
  locationOptedOut: boolean,
) {
  if (locationState.status === "requesting") return gameCopy.locationRequesting;
  if (locationOptedOut) return gameCopy.locationEnableAction;
  if (locationState.status === "ready") return gameCopy.locationDisableAction;
  return gameCopy.locationAction;
}
