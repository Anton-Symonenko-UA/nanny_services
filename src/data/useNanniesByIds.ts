import { useEffect, useState } from "react";
import { useDataAccess, type Nanny } from "./dataAccess.ts";
import type { LoadStatus } from "./loadStatus.ts";

export function useNanniesByIds(nannyIds: ReadonlySet<string>) {
  const dataAccess = useDataAccess();
  const [known, setKnown] = useState<ReadonlyMap<string, Nanny | null>>(
    new Map(),
  );
  const [attempt, setAttempt] = useState(0);
  const [failedRequest, setFailedRequest] = useState<string>();

  const missingIds = [...nannyIds]
    .filter((id) => !known.has(id))
    .sort()
    .join("/");
  const request = `${attempt}/${missingIds}`;

  useEffect(() => {
    if (!missingIds) return;
    const ids = missingIds.split("/");
    let isStale = false;
    dataAccess.getNanniesByIds(ids).then(
      (found) => {
        if (isStale) return;
        const nannies = new Map(found.map((nanny) => [nanny.id, nanny]));
        setKnown(
          (known) =>
            new Map([
              ...known,
              ...ids.map((id) => [id, nannies.get(id) ?? null] as const),
            ]),
        );
      },
      (error: unknown) => {
        if (isStale) return;
        console.error(error);
        setFailedRequest(request);
      },
    );
    return () => {
      isStale = true;
    };
  }, [dataAccess, missingIds, request]);

  let status: LoadStatus = "loaded";
  if (missingIds) status = failedRequest === request ? "failed" : "loading";

  return {
    status,
    nannies: [...nannyIds].flatMap((id) => known.get(id) ?? []),
    retry: () => setAttempt(attempt + 1),
  };
}
