import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LoadError } from "../components/LoadError.tsx";
import { NanniesFilterDropdown } from "../components/NanniesFilterDropdown.tsx";
import { ListMessage, LoadMore, NannyList } from "../components/NannyList.tsx";
import { useDataAccess, type NanniesPage as Page } from "../data/dataAccess.ts";
import type { NanniesFilter } from "../data/nanniesFilters.ts";
import type { LoadStatus } from "../data/loadStatus.ts";
import { PAGE_SIZE } from "../data/nanniesPage.ts";

const EMPTY_LIST: Page = { nannies: [] };

export function NanniesPage() {
  const dataAccess = useDataAccess();
  const [list, setList] = useState(EMPTY_LIST);
  const [status, setStatus] = useState<LoadStatus>("loading");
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
      <NanniesFilterDropdown value={request.filter} onChange={changeFilter} />
      <section ref={resultsRef} tabIndex={-1} aria-label="Search results">
        {status === "loading" && list.nannies.length === 0 && (
          <ListMessage>Loading nannies...</ListMessage>
        )}
        {status === "failed" && list.nannies.length === 0 && (
          <LoadError subject="nannies" onRetry={retryFirstPage} />
        )}
        {status === "loaded" && list.nannies.length === 0 && (
          <ListMessage>No nannies found</ListMessage>
        )}
        <NannyList nannies={list.nannies} ref={listRef} />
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
        <LoadMore
          ref={moreButtonRef}
          // The disabled attribute would take the keyboard focus away.
          aria-disabled={status === "loading"}
          onClick={status === "loading" ? undefined : load}
          error={
            status === "failed" &&
            "Could not load more nannies. Check your connection and try again."
          }
        >
          {status === "failed" ? "Try again" : "Load more"}
        </LoadMore>
      )}
    </main>
  );
}
