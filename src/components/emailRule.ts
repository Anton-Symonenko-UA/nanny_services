import { string } from "yup";

const MESSAGE = "Enter a valid email, for example name@example.com.";

export const emailRule = string()
  .trim()
  .required(MESSAGE)
  .email(MESSAGE)
  .matches(/\.[^.@]+$/, MESSAGE);
