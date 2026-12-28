import type { ReactNode, SubmitEventHandler } from "react";
import styles from "./Form.module.css";

interface RequestFormProps {
  submitLabel: string;
  isSubmitting: boolean;
  error: string | undefined;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  children: ReactNode;
}

export function RequestForm({
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  children,
}: RequestFormProps) {
  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        if (isSubmitting) event.preventDefault();
        else onSubmit(event);
      }}
    >
      <div className={styles.fields}>{children}</div>
      {error !== undefined && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <button
        className={styles.submit}
        type="submit"
        aria-disabled={isSubmitting}
      >
        {submitLabel}
      </button>
      <p className="visually-hidden" role="status">
        {isSubmitting && "Please wait…"}
      </p>
    </form>
  );
}
