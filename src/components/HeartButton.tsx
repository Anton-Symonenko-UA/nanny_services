import { useFavorites } from "../data/favorites.ts";
import styles from "./HeartButton.module.css";
import { HeartIcon } from "./icons.tsx";

interface HeartButtonProps {
  nannyId: string;
  nannyName: string;
}

export function HeartButton({ nannyId, nannyName }: HeartButtonProps) {
  const { status, nannyIds, toggle } = useFavorites();
  const isSaved = nannyIds.has(nannyId);
  const isKnown = status === "loaded" || status === "guest";

  return (
    <button
      className={styles.heart}
      type="button"
      aria-label={
        status === "failed"
          ? "Could not load favorites. Try again"
          : `Add ${nannyName} to favorites`
      }
      aria-pressed={isKnown ? isSaved : undefined}
      aria-disabled={status === "loading"}
      onClick={() => toggle(nannyId)}
    >
      <HeartIcon isFilled={isSaved} />
    </button>
  );
}
