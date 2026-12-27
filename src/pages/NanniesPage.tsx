import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { NannyCard } from "../components/NannyCard.tsx";
import { useDataAccess, type NanniesPage as Page } from "../data/dataAccess.ts";
import styles from "./NanniesPage.module.css";

const PAGE_SIZE = 3;

type Status = "loading" | "failed" | "loaded";

export function NanniesPage() {
  const dataAccess = useDataAccess();
  const [list, setList] = useState<Page>({ nannies: [] });
  const [status, setStatus] = useState<Status>("loading");
  // Every new request object, equal or not, sends a new database query.
  const [request, setRequest] = useState({ previous: list });
  const listRef = useRef<HTMLUListElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const { previous } = request;
    let isStale = false;
    dataAccess
      .getNanniesPage({
        sort: "name-asc",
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
    setRequest({ previous: list });
  }

  return (
    <main>
      <h1 className="visually-hidden">Nannies</h1>
      {status === "loading" && list.nannies.length === 0 && (
        <p className={styles.message} role="status">
          Loading nannies...
        </p>
      )}
      {status === "failed" && list.nannies.length === 0 && (
        <div className={styles.message} role="alert">
          <p>Could not load nannies. Check your connection and try again.</p>
          <button className={styles.button} type="button" onClick={load}>
            Try again
          </button>
        </div>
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
