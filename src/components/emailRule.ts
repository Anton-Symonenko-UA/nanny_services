import { string } from "yup";

const MESSAGE = "Enter a valid email, for example name@example.com.";

export const emailRule = string()
  .trim()
  .required(MESSAGE)
  .email(MESSAGE)
  // The rule above accepts a domain without a dot, but Firebase rejects it.
  .matches(/\.[^.@]+$/, MESSAGE);
