import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./AppFrame.module.css";

interface AppFrameProps {
  children?: ReactNode;
  showNav?: boolean;
}

export function AppFrame({ children, showNav = true }: AppFrameProps) {
  return (
    <main className={styles.frame}>
      {showNav ? (
        <header className={styles.topBar}>
          <Link className={styles.brand} href="/">
            <span className={styles.brandMark}>밥</span>
            밥또리
          </Link>
          <nav className={styles.nav} aria-label="주요 메뉴">
            <Link href="/game">뽑기</Link>
            <Link href="/history">기록</Link>
          </nav>
        </header>
      ) : null}
      {children}
    </main>
  );
}
