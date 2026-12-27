import { useState, type ComponentProps } from "react";
import styles from "./Form.module.css";
import { FormFrame } from "./FormFrame.tsx";
import { EyeIcon } from "./icons.tsx";

interface FormFieldProps extends ComponentProps<"input"> {
  /** The design shows it only as a placeholder. */
  label: string;
  /** Replaces the label in the empty field, for example with a format. */
  placeholder?: string;
  error: string | undefined;
}

export function FormField({
  label,
  error,
  placeholder = label,
  type,
  ...inputProps
}: FormFieldProps) {
  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const isPassword = type === "password";

  return (
    <FormFrame label={label} error={error}>
      {(controlProps) => (
        <>
          <input
            {...inputProps}
            {...controlProps}
            className={
              isPassword ? `${styles.input} ${styles.withToggle}` : styles.input
            }
            type={isPassword && isPasswordShown ? "text" : type}
            placeholder={placeholder}
          />
          {isPassword && (
            <button
              className={styles.toggle}
              type="button"
              aria-label={isPasswordShown ? "Hide password" : "Show password"}
              onClick={() => setIsPasswordShown(!isPasswordShown)}
            >
              <EyeIcon isOff={!isPasswordShown} />
            </button>
          )}
        </>
      )}
    </FormFrame>
  );
}
