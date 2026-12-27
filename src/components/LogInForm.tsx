import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { object, string } from "yup";
import {
  useDataAccess,
  WrongCredentialsError,
  type Credentials,
} from "../data/dataAccess.ts";
import { emailRule } from "./emailRule.ts";
import styles from "./Form.module.css";
import { FormField } from "./FormField.tsx";

const WRONG_CREDENTIALS_MESSAGE =
  "Wrong email or password. Check them and try again.";
// Also shown when Firebase blocks the login after too many attempts.
const FAILURE_MESSAGE =
  "Could not log in. Check your connection, or try again later.";

const schema = object({
  email: emailRule,
  password: string().required("Enter your password."),
});

export function LogInForm({ onSuccess }: { onSuccess: () => void }) {
  const dataAccess = useDataAccess();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function submit(credentials: Credentials) {
    try {
      await dataAccess.logIn(credentials);
    } catch (error) {
      if (error instanceof WrongCredentialsError) {
        setError("root", { message: WRONG_CREDENTIALS_MESSAGE });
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
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register("email")}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="current-password"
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
        Log In
      </button>
    </form>
  );
}
