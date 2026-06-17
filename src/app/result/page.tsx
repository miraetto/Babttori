import { Suspense } from "react";
import { ResultScreen } from "@/components/result/ResultScreen";

export default function ResultPage() {
  return (
    <Suspense fallback={null}>
      <ResultScreen />
    </Suspense>
  );
}
