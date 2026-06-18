import { IngredientSprite } from "@/components/IngredientSprite";
import { AppFrame } from "@/components/ui/AppFrame";
import { PixelLink } from "@/components/ui/PixelButton";
import { homeCopy } from "@/lib/copy";
import Link from "next/link";
import styles from "./page.module.css";

const previewIngredients = [
  "rice",
  "noodle",
  "meat",
  "veggie",
  "soup",
  "spicy",
  "random",
] as const;

export default function Home() {
  return (
    <AppFrame showNav={false}>
      <main className={styles.home}>
        <section className={styles.hero} aria-labelledby="home-title">
          <div className={styles.titleBlock}>
            <span className={styles.eyebrow}>{homeCopy.eyebrow}</span>
            <h1 className={styles.title} id="home-title">
              밥또리
            </h1>
            <p className={styles.subtitle}>{homeCopy.subtitle}</p>
          </div>

          <Link
            aria-label="오늘 점심 뽑기 게임으로 이동"
            className={styles.machinePreview}
            href="/game"
          >
            <span className={styles.previewSign}>BABTTORI PRIZE</span>
            <span className={styles.previewHint}>{homeCopy.previewAction}</span>
            <div className={styles.previewWindow}>
              <span className={styles.previewClaw} aria-hidden="true">
                <span className={styles.previewCable} />
                <span className={styles.previewClawHead} />
                <span className={styles.previewArmLeft} />
                <span className={styles.previewArmRight} />
              </span>
              <div className={styles.previewItems}>
                {previewIngredients.map((ingredient) => (
                  <IngredientSprite ingredient={ingredient} key={ingredient} showLabel />
                ))}
              </div>
            </div>
          </Link>

          <div className={styles.actions}>
            <PixelLink full href="/history" variant="secondary">
              {homeCopy.historyAction}
            </PixelLink>
            <p className={styles.microcopy}>{homeCopy.microcopy}</p>
          </div>
        </section>
      </main>
    </AppFrame>
  );
}
