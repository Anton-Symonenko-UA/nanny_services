import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router";
import { LoadError } from "../components/LoadError.tsx";
import { NannyCard } from "../components/NannyCard.tsx";
import styles from "../components/NannyList.module.css";
import { useFavorites } from "../data/favorites.ts";
import { applyFilter } from "../data/nanniesPage.ts";
import { useNanniesByIds } from "../data/useNanniesByIds.ts";

export function FavoritesPage() {
  const favorites = useFavorites();
  const saved = useNanniesByIds(favorites.nannyIds);
  const nannies = applyFilter(saved.nannies, "name-asc");
  const status =
    favorites.status === "loaded" ? saved.status : favorites.status;

  const resultsRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const focusedIdRef = useRef<string>(undefined);
  const shownIdsRef = useRef<string[]>([]);

  // A removed card takes the focus with it. The card in its place gets it.
  useLayoutEffect(() => {
    const index = shownIdsRef.current.indexOf(focusedIdRef.current ?? "");
    const shownIds = nannies.map(({ id }) => id);
    shownIdsRef.current = shownIds;
    if (index === -1 || shownIds.includes(focusedIdRef.current!)) return;
    if (document.activeElement !== document.body) return;
    const cards = listRef.current?.children;
    const next = cards?.[Math.min(index, cards.length - 1)];
    const target = next instanceof HTMLElement ? next : resultsRef.current;
    target?.focus({ preventScroll: true });
  });

  function retry() {
    // The focused button is about to leave the page.
    resultsRef.current?.focus({ preventScroll: true });
    if (favorites.status === "failed") favorites.retry();
    else saved.retry();
  }

  return (
    <main>
      <h1 className="visually-hidden">Favorites</h1>
      <section ref={resultsRef} tabIndex={-1} aria-label="Saved nannies">
        {nannies.length > 0 && (
          <ul className={styles.list} ref={listRef}>
            {nannies.map((nanny) => (
              <li
                key={nanny.id}
                tabIndex={-1}
                onFocus={() => {
                  focusedIdRef.current = nanny.id;
                }}
              >
                <NannyCard nanny={nanny} />
              </li>
            ))}
          </ul>
        )}
        {status === "loading" && (
          <p className={styles.message} role="status">
            Loading nannies...
          </p>
        )}
        {status === "failed" && (
          <LoadError
            subject={favorites.status === "failed" ? "favorites" : "nannies"}
            onRetry={retry}
          />
        )}
        {status === "loaded" && nannies.length === 0 && (
          <div className={styles.message}>
            <p role="status">
              You have no favorites yet. Save a nanny with the heart to see it
              here.
            </p>
            <Link to="/nannies">Go to Nannies</Link>
          </div>
        )}
      </section>
    </main>
  );
}
