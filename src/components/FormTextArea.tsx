import type { ComponentProps } from "react";
import styles from "./Form.module.css";
import { FormFrame } from "./FormFrame.tsx";

interface FormTextAreaProps extends ComponentProps<"textarea"> {
  /** The design shows it only as a placeholder. */
  label: string;
  error: string | undefined;
}

export function FormTextArea({
  label,
  error,
  ...textAreaProps
}: FormTextAreaProps) {
  return (
    <FormFrame label={label} error={error}>
      {(controlProps) => (
        <textarea
          {...textAreaProps}
          {...controlProps}
          className={`${styles.input} ${styles.textArea}`}
          placeholder={label}
        />
      )}
    </FormFrame>
  );
}
