import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { LoadError } from "../components/LoadError.tsx";
import { NanniesFilterDropdown } from "../components/NanniesFilterDropdown.tsx";
import { NannyCard } from "../components/NannyCard.tsx";
import styles from "../components/NannyList.module.css";
import { useFavorites } from "../data/favorites.ts";
import type { NanniesFilter } from "../data/nanniesFilters.ts";
import { applyFilter, PAGE_SIZE } from "../data/nanniesPage.ts";
import { useNanniesByIds } from "../data/useNanniesByIds.ts";

const MORE_BUTTON = "more";

export function FavoritesPage() {
  const favorites = useFavorites();
  const saved = useNanniesByIds(favorites.nannyIds);
  const [filter, setFilter] = useState<NanniesFilter>("name-asc");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const matching = applyFilter(saved.nannies, filter);
  const nannies = matching.slice(0, limit);
  const hasMore = matching.length > limit;
  const status =
    favorites.status === "loaded" ? saved.status : favorites.status;

  const resultsRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // The card, by its ID, or the "Load more" button.
  const lastFocusedRef = useRef<string>(undefined);
  const shownRef = useRef<string[]>([]);

  // A removed card, or the button after the last page, takes the focus with it.
  // The card in its place gets it: after the last page, the first new one.
  useLayoutEffect(() => {
    const index = shownRef.current.indexOf(lastFocusedRef.current ?? "");
    const shown = nannies.map(({ id }) => id);
    if (hasMore) shown.push(MORE_BUTTON);
    shownRef.current = shown;
    if (index === -1 || shown.includes(lastFocusedRef.current!)) return;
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

  function changeFilter(filter: NanniesFilter) {
    setFilter(filter);
    setLimit(PAGE_SIZE);
  }

  return (
    <main>
      <h1 className="visually-hidden">Favorites</h1>
      <NanniesFilterDropdown value={filter} onChange={changeFilter} />
      <section ref={resultsRef} tabIndex={-1} aria-label="Saved nannies">
        {nannies.length > 0 && (
          <ul className={styles.list} ref={listRef}>
            {nannies.map((nanny) => (
              <li
                key={nanny.id}
                tabIndex={-1}
                onFocus={() => {
                  lastFocusedRef.current = nanny.id;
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
        {status === "loaded" &&
          saved.nannies.length > 0 &&
          nannies.length === 0 && (
            <p className={styles.message} role="status">
              No nannies found
            </p>
          )}
        {status === "loaded" && saved.nannies.length === 0 && (
          <div className={styles.message}>
            <p role="status">
              You have no favorites yet. Save a nanny with the heart to see it
              here.
            </p>
            <Link to="/nannies">Go to Nannies</Link>
          </div>
        )}
      </section>
      <p className="visually-hidden" aria-live="polite">
        {nannies.length > PAGE_SIZE && `Showing ${nannies.length} nannies`}
      </p>
      {hasMore && (
        <div className={styles.more}>
          <button
            className={styles.button}
            type="button"
            onFocus={() => {
              lastFocusedRef.current = MORE_BUTTON;
            }}
            onClick={() => setLimit(limit + PAGE_SIZE)}
          >
            Load more
          </button>
        </div>
      )}
    </main>
  );
}
