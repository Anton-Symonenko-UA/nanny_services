import type { ReactNode, SubmitEventHandler } from "react";
import styles from "./Form.module.css";
import { useBusyModal } from "./Modal.tsx";

interface AuthFormProps {
  submitLabel: string;
  isSubmitting: boolean;
  /** A message about the whole form, not about one field. */
  error: string | undefined;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
  /** The fields. */
  children: ReactNode;
}

/** Sends one request at a time, and keeps its modal open meanwhile. */
export function AuthForm({
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  children,
}: AuthFormProps) {
  useBusyModal(isSubmitting);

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
      {/* The disabled attribute would take the keyboard focus away. */}
      <button
        className={styles.submit}
        type="submit"
        aria-disabled={isSubmitting}
      >
        {submitLabel}
      </button>
      {/* Always rendered: screen readers announce only changes inside it. */}
      <p className="visually-hidden" role="status">
        {isSubmitting && "Please wait…"}
      </p>
    </form>
  );
}
