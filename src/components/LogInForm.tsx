import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { object, string } from "yup";
import {
  useDataAccess,
  WrongCredentialsError,
  type Credentials,
} from "../data/dataAccess.ts";
import { RequestForm } from "./RequestForm.tsx";
import { emailRule } from "./emailRule.ts";
import { FormField } from "./FormField.tsx";
import { useFormSubmit } from "./useFormSubmit.ts";

const WRONG_CREDENTIALS_MESSAGE =
  "Wrong email or password. Check them and try again.";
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

  const submit = useFormSubmit<Credentials>({
    request: dataAccess.logIn,
    setError,
    failureMessage: FAILURE_MESSAGE,
    toKnownError: (error) =>
      error instanceof WrongCredentialsError
        ? { field: "root", message: WRONG_CREDENTIALS_MESSAGE }
        : undefined,
    onSuccess,
  });

  return (
    <RequestForm
      submitLabel="Log In"
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={handleSubmit(submit)}
    >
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
    </RequestForm>
  );
}
