import { Link } from "react-router";
import heroUrl from "../assets/hero.jpg";
import { ArrowIcon, CheckIcon } from "../components/icons.tsx";
import styles from "./HomePage.module.css";

export function HomePage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.textSide}>
          <h1 className={styles.headline}>Make Life Easier for the Family:</h1>
          <p className={styles.slogan}>
            Find Babysitters Online for All Occasions
          </p>
          <Link className={styles.getStarted} to="/nannies">
            Get started
            <ArrowIcon className={styles.arrow} />
          </Link>
        </div>
        <div className={styles.photoSide}>
          <img
            className={styles.photo}
            src={heroUrl}
            width="1398"
            height="1472"
            alt=""
          />
          <div className={styles.badge}>
            <span className={styles.badgeIcon}>
              <CheckIcon />
            </span>
            <p className={styles.badgeText}>
              <span className={styles.badgeLabel}>Experienced nannies</span>{" "}
              <span className={styles.badgeValue}>15,000</span>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
