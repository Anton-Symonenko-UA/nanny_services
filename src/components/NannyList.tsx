import type { ComponentProps, ReactNode, Ref } from "react";
import type { Nanny } from "../data/dataAccess.ts";
import { NannyCard } from "./NannyCard.tsx";
import styles from "./NannyList.module.css";

interface NannyListProps {
  nannies: Nanny[];
  ref: Ref<HTMLUListElement>;
  /** Called when a card, or a control inside it, gets the focus. */
  onCardFocus?: (nannyId: string) => void;
}

/** The items can take the focus of a control that leaves the page. */
export function NannyList({ nannies, ref, onCardFocus }: NannyListProps) {
  if (nannies.length === 0) return null;
  return (
    <ul className={styles.list} ref={ref}>
      {nannies.map((nanny) => (
        <li
          key={nanny.id}
          tabIndex={-1}
          onFocus={() => onCardFocus?.(nanny.id)}
        >
          <NannyCard nanny={nanny} />
        </li>
      ))}
    </ul>
  );
}

/** Takes the place of the list while there is nothing to show. */
export function ListMessage({ children }: { children: ReactNode }) {
  return (
    <p className={styles.message} role="status">
      {children}
    </p>
  );
}

interface LoadMoreProps extends ComponentProps<"button"> {
  /** Shown above the button. */
  error?: ReactNode;
}

export function LoadMore({ error, ...buttonProps }: LoadMoreProps) {
  return (
    <div className={styles.more}>
      {error && <p role="alert">{error}</p>}
      <button className={styles.button} type="button" {...buttonProps} />
    </div>
  );
}
