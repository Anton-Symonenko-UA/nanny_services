import { useId, type ReactNode } from "react";
import styles from "./Form.module.css";

interface FormFrameProps {
  /** The design shows it only as a placeholder. */
  label: string;
  error: string | undefined;
  /** Renders the control with the props that connect the label and the error. */
  children: (controlProps: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}

/** The hidden label and the error message around a control of a form. */
export function FormFrame({ label, error, children }: FormFrameProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div>
      <label className="visually-hidden" htmlFor={id}>
        {label}
      </label>
      <div className={styles.control}>
        {children({
          id,
          "aria-invalid": error !== undefined,
          "aria-describedby": error === undefined ? undefined : errorId,
        })}
      </div>
      <FieldError id={errorId} error={error} />
    </div>
  );
}

interface FieldErrorProps {
  id: string;
  error: string | undefined;
}

export function FieldError({ id, error }: FieldErrorProps) {
  if (error === undefined) return null;
  return (
    <p className={`${styles.error} ${styles.fieldError}`} id={id}>
      {error}
    </p>
  );
}
