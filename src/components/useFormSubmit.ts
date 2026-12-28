import { useEffect, useRef } from "react";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "react-hot-toast";

interface FormError<Values extends FieldValues> {
  field: Path<Values> | "root";
  message: string;
}

interface FormSubmitOptions<Values extends FieldValues> {
  request: (values: Values) => Promise<void>;
  setError: UseFormSetError<Values>;
  failureMessage: string;
  toKnownError?: (error: unknown) => FormError<Values> | undefined;
  onSuccess: () => void;
}

export function useFormSubmit<Values extends FieldValues>({
  request,
  setError,
  failureMessage,
  toKnownError,
  onSuccess,
}: FormSubmitOptions<Values>) {
  const isFormOpen = useRef(false);

  useEffect(() => {
    isFormOpen.current = true;
    return () => {
      isFormOpen.current = false;
    };
  }, []);

  return async function submit(values: Values) {
    try {
      await request(values);
    } catch (error) {
      const knownError = toKnownError?.(error);
      if (!knownError) console.error(error);
      const { field, message } = knownError ?? {
        field: "root",
        message: failureMessage,
      };
      if (isFormOpen.current) {
        setError(field, { message }, { shouldFocus: field !== "root" });
      } else {
        toast.error(message, {
          ariaProps: { role: "alert", "aria-live": "assertive" },
        });
      }
      return;
    }
    if (isFormOpen.current) onSuccess();
  };
}
