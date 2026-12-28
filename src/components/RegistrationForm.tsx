import { yupResolver } from "@hookform/resolvers/yup";
import { useForm } from "react-hook-form";
import { object, string } from "yup";
import {
  EmailInUseError,
  useDataAccess,
  type Registration,
} from "../data/dataAccess.ts";
import { RequestForm } from "./RequestForm.tsx";
import { emailRule } from "./emailRule.ts";
import { FormField } from "./FormField.tsx";
import { nameRule } from "./nameRule.ts";
import { useFormSubmit } from "./useFormSubmit.ts";

const PASSWORD_MESSAGE = "Enter a password of at least 6 characters.";
const EMAIL_IN_USE_MESSAGE =
  "This email is already registered. Log in, or use another email.";
const FAILURE_MESSAGE =
  "Could not register. Check your connection and try again.";

const schema = object({
  name: nameRule,
  email: emailRule,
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

  const submit = useFormSubmit<Registration>({
    request: dataAccess.register,
    setError,
    failureMessage: FAILURE_MESSAGE,
    toKnownError: (error) =>
      error instanceof EmailInUseError
        ? { field: "email", message: EMAIL_IN_USE_MESSAGE }
        : undefined,
    onSuccess,
  });

  return (
    <RequestForm
      submitLabel="Sign Up"
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={handleSubmit(submit)}
    >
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
    </RequestForm>
  );
}
