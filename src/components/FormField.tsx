import { useId, useState, type ComponentProps } from "react";
import styles from "./Form.module.css";
import { EyeIcon } from "./icons.tsx";

interface FormFieldProps extends ComponentProps<"input"> {
  /** The design shows it only as a placeholder. */
  label: string;
  error: string | undefined;
}

export function FormField({
  label,
  error,
  type,
  ...inputProps
}: FormFieldProps) {
  const id = useId();
  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label className="visually-hidden" htmlFor={id}>
        {label}
      </label>
      <div className={styles.control}>
        <input
          {...inputProps}
          id={id}
          className={
            isPassword ? `${styles.input} ${styles.withToggle}` : styles.input
          }
          type={isPassword && isPasswordShown ? "text" : type}
          placeholder={label}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : `${id}-error`}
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
      </div>
      {error !== undefined && (
        <p className={styles.error} id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
