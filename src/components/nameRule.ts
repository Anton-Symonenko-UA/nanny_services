import { string } from "yup";

const MESSAGE = "Enter a name from 2 to 50 characters.";

export const nameRule = string()
  .trim()
  .required(MESSAGE)
  .min(2, MESSAGE)
  .max(50, MESSAGE);
