import { useEffect, useState } from "react";
import { NannyCard } from "../components/NannyCard.tsx";
import { useDataAccess, type Nanny } from "../data/dataAccess.ts";
import styles from "./NanniesPage.module.css";

const PAGE_SIZE = 3;

type Loading =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "loaded"; nannies: Nanny[] };

export function NanniesPage() {
  const dataAccess = useDataAccess();
  const [loading, setLoading] = useState<Loading>({ status: "loading" });
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    let isStale = false;
    dataAccess.getNanniesPage({ sort: "name-asc", limit: PAGE_SIZE }).then(
      ({ nannies }) => {
        if (!isStale) setLoading({ status: "loaded", nannies });
      },
      (error: unknown) => {
        if (isStale) return;
        console.error(error);
        setLoading({ status: "failed" });
      },
    );
    return () => {
      isStale = true;
    };
  }, [dataAccess, attempt]);

  function retry() {
    setLoading({ status: "loading" });
    setAttempt(attempt + 1);
  }

  return (
    <main>
      <h1 className="visually-hidden">Nannies</h1>
      {loading.status === "loading" && (
        <p className={styles.message} role="status">
          Loading nannies...
        </p>
      )}
      {loading.status === "failed" && (
        <div className={styles.message} role="alert">
          <p>Could not load nannies. Check your connection and try again.</p>
          <button className={styles.retry} type="button" onClick={retry}>
            Try again
          </button>
        </div>
      )}
      {loading.status === "loaded" && (
        <ul className={styles.list}>
          {loading.nannies.map((nanny) => (
            <li key={nanny.id}>
              <NannyCard nanny={nanny} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
