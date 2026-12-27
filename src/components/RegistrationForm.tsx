import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { object, string } from "yup";
import {
  EmailInUseError,
  useDataAccess,
  type Registration,
} from "../data/dataAccess.ts";
import styles from "./Form.module.css";
import { FormField } from "./FormField.tsx";

const NAME_MESSAGE = "Enter a name from 2 to 50 characters.";
const EMAIL_MESSAGE = "Enter a valid email, for example name@example.com.";
const PASSWORD_MESSAGE = "Enter a password of at least 6 characters.";
const EMAIL_IN_USE_MESSAGE =
  "This email is already registered. Log in, or use another email.";
const FAILURE_MESSAGE =
  "Could not register. Check your connection and try again.";

const schema = object({
  name: string()
    .trim()
    .required(NAME_MESSAGE)
    .min(2, NAME_MESSAGE)
    .max(50, NAME_MESSAGE),
  email: string()
    .trim()
    .required(EMAIL_MESSAGE)
    .email(EMAIL_MESSAGE)
    // The rule above accepts a domain without a dot, but Firebase rejects it.
    .matches(/\.[^.@]+$/, EMAIL_MESSAGE),
  password: string().required(PASSWORD_MESSAGE).min(6, PASSWORD_MESSAGE),
});

export function RegistrationForm({ onSuccess }: { onSuccess: () => void }) {
  const dataAccess = useDataAccess();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { name: "", email: "", password: "" },
  });

  async function submit(registration: Registration) {
    try {
      await dataAccess.register(registration);
    } catch (error) {
      if (error instanceof EmailInUseError) {
        setError(
          "email",
          { message: EMAIL_IN_USE_MESSAGE },
          { shouldFocus: true },
        );
      } else {
        console.error(error);
        setError("root", { message: FAILURE_MESSAGE });
      }
      return;
    }
    onSuccess();
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        if (isSubmitting) event.preventDefault();
        else void handleSubmit(submit)(event);
      }}
    >
      <div className={styles.fields}>
        <FormField
          label="Name"
          autoComplete="name"
          error={errors.name?.message}
          {...register("name")}
        />
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
      </div>
      {errors.root && (
        <p className={styles.error} role="alert">
          {errors.root.message}
        </p>
      )}
      {/* The disabled attribute would take the keyboard focus away. */}
      <button
        className={styles.submit}
        type="submit"
        aria-disabled={isSubmitting}
      >
        Sign Up
      </button>
    </form>
  );
}
