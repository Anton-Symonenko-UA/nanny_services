import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Dropdown } from "../components/Dropdown.tsx";
import { NannyCard } from "../components/NannyCard.tsx";
import { useDataAccess, type NanniesPage as Page } from "../data/dataAccess.ts";
import { nanniesFilters, type NanniesFilter } from "../data/nanniesFilters.ts";
import styles from "./NanniesPage.module.css";

const PAGE_SIZE = 3;
const EMPTY_LIST: Page = { nannies: [] };

const filterOptions = Object.entries(nanniesFilters).map(
  ([value, { label }]) => ({ value: value as NanniesFilter, label }),
);

type Status = "loading" | "failed" | "loaded";

export function NanniesPage() {
  const dataAccess = useDataAccess();
  const [list, setList] = useState(EMPTY_LIST);
  const [status, setStatus] = useState<Status>("loading");
  // Every new request object, equal or not, sends a new database query.
  const [request, setRequest] = useState<{
    filter: NanniesFilter;
    previous: Page;
  }>({ filter: "name-asc", previous: EMPTY_LIST });
  const resultsRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const { filter, previous } = request;
    let isStale = false;
    dataAccess
      .getNanniesPage({
        filter,
        limit: PAGE_SIZE,
        after: previous.nextCursor,
      })
      .then(
        (page) => {
          if (isStale) return;
          const losesFocus =
            !page.nextCursor &&
            moreButtonRef.current !== null &&
            moreButtonRef.current === document.activeElement;
          flushSync(() => {
            setList({
              nannies: [...previous.nannies, ...page.nannies],
              nextCursor: page.nextCursor,
            });
            setStatus("loaded");
          });
          if (losesFocus) {
            const firstNew = listRef.current?.children[previous.nannies.length];
            if (firstNew instanceof HTMLElement) {
              firstNew.focus({ preventScroll: true });
            }
          }
        },
        (error: unknown) => {
          if (isStale) return;
          console.error(error);
          setStatus("failed");
        },
      );
    return () => {
      isStale = true;
    };
  }, [dataAccess, request]);

  function load() {
    setStatus("loading");
    setRequest({ filter: request.filter, previous: list });
  }

  function retryFirstPage() {
    // The focused button is about to leave the page.
    resultsRef.current?.focus({ preventScroll: true });
    load();
  }

  function changeFilter(filter: NanniesFilter) {
    setList(EMPTY_LIST);
    setStatus("loading");
    setRequest({ filter, previous: EMPTY_LIST });
  }

  return (
    <main>
      <h1 className="visually-hidden">Nannies</h1>
      <div className={styles.filters}>
        <Dropdown
          label="Filters"
          options={filterOptions}
          value={request.filter}
          onChange={changeFilter}
        />
      </div>
      <section ref={resultsRef} tabIndex={-1} aria-label="Search results">
        {status === "loading" && list.nannies.length === 0 && (
          <p className={styles.message} role="status">
            Loading nannies...
          </p>
        )}
        {status === "failed" && list.nannies.length === 0 && (
          <div className={styles.message} role="alert">
            <p>Could not load nannies. Check your connection and try again.</p>
            <button
              className={styles.button}
              type="button"
              onClick={retryFirstPage}
            >
              Try again
            </button>
          </div>
        )}
        {status === "loaded" && list.nannies.length === 0 && (
          <p className={styles.message} role="status">
            No nannies found
          </p>
        )}
        {list.nannies.length > 0 && (
          <ul className={styles.list} ref={listRef}>
            {list.nannies.map((nanny) => (
              <li key={nanny.id} tabIndex={-1}>
                <NannyCard nanny={nanny} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="visually-hidden" aria-live="polite">
        {list.nannies.length > PAGE_SIZE &&
          status === "loaded" &&
          `Showing ${list.nannies.length} nannies`}
        {list.nannies.length > 0 &&
          status === "loading" &&
          "Loading more nannies..."}
      </p>
      {list.nextCursor && (
        <div className={styles.more}>
          {status === "failed" && (
            <p role="alert">
              Could not load more nannies. Check your connection and try again.
            </p>
          )}
          {/* The disabled attribute would take the keyboard focus away. */}
          <button
            ref={moreButtonRef}
            className={styles.button}
            type="button"
            aria-disabled={status === "loading"}
            onClick={status === "loading" ? undefined : load}
          >
            {status === "failed" ? "Try again" : "Load more"}
          </button>
        </div>
      )}
    </main>
  );
}
