import styles from "./NannyList.module.css";

interface LoadErrorProps {
  /** What did not load. */
  subject: string;
  onRetry: () => void;
}

export function LoadError({ subject, onRetry }: LoadErrorProps) {
  return (
    <div className={styles.message} role="alert">
      <p>Could not load {subject}. Check your connection and try again.</p>
      <button className={styles.button} type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
