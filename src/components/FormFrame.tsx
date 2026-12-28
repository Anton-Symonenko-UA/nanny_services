import { useId, type ReactNode } from "react";
import styles from "./Form.module.css";

interface FormFrameProps {
  label: string;
  error: string | undefined;
  children: (controlProps: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}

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
