import { yupResolver } from "@hookform/resolvers/yup";
import { useController, useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import { object, string } from "yup";
import {
  useDataAccess,
  type Appointment,
  type Nanny,
} from "../data/dataAccess.ts";
import styles from "./AppointmentForm.module.css";
import { AuthForm } from "./AuthForm.tsx";
import { Dropdown } from "./Dropdown.tsx";
import { emailRule } from "./emailRule.ts";
import { FormField } from "./FormField.tsx";
import { FormTextArea } from "./FormTextArea.tsx";
import { nameRule } from "./nameRule.ts";
import { NannyPhoto } from "./NannyPhoto.tsx";

const FIRST_HOUR = 8;
const LAST_HOUR = 20;

/** Every 30 minutes, including both ends. */
const meetingTimes = Array.from(
  { length: (LAST_HOUR - FIRST_HOUR) * 2 + 1 },
  (_, index) => {
    const hour = String(FIRST_HOUR + Math.floor(index / 2)).padStart(2, "0");
    return `${hour}:${index % 2 ? "30" : "00"}`;
  },
);

const timeOptions = meetingTimes.map((time) => ({ value: time, label: time }));

function textRule(min: number, max: number, message: string) {
  return string().trim().required(message).min(min, message).max(max, message);
}

const PHONE_MESSAGE = "Enter +380 and 9 digits, for example +380671234567.";
const TIME_MESSAGE = "Choose a meeting time.";
const FAILURE_MESSAGE =
  "Could not send the request. Check your connection and try again.";

// database/rules.json has the same limits.
const schema = object({
  address: textRule(3, 200, "Enter an address from 3 to 200 characters."),
  phone: string()
    .trim()
    .required(PHONE_MESSAGE)
    .matches(/^\+380\d{9}$/, PHONE_MESSAGE),
  childAge: textRule(
    1,
    30,
    "Enter an age from 1 to 30 characters, for example 8 months.",
  ),
  meetingTime: string()
    .required(TIME_MESSAGE)
    .oneOf(meetingTimes, TIME_MESSAGE),
  email: emailRule.max(254, "Enter an email up to 254 characters."),
  parentName: nameRule,
  comment: textRule(1, 1000, "Enter a comment from 1 to 1000 characters."),
});

interface AppointmentFormProps {
  nanny: Nanny;
  onSuccess: () => void;
}

export function AppointmentForm({ nanny, onSuccess }: AppointmentFormProps) {
  const dataAccess = useDataAccess();
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      address: "",
      phone: "",
      childAge: "",
      meetingTime: "",
      email: "",
      parentName: "",
      comment: "",
    },
  });

  // The first invalid field gets the focus, in the order of these calls.
  const address = register("address");
  const phone = register("phone");
  const childAge = register("childAge");
  const {
    field: { ref: timeRef, value: time, onChange: setTime },
  } = useController({
    control,
    name: "meetingTime",
  });
  const email = register("email");
  const parentName = register("parentName");
  const comment = register("comment");

  async function submit(values: Omit<Appointment, "nannyId">) {
    try {
      await dataAccess.createAppointment({ nannyId: nanny.id, ...values });
    } catch (error) {
      console.error(error);
      setError("root", { message: FAILURE_MESSAGE });
      return;
    }
    toast.success(`Your request to meet ${nanny.name} was sent.`);
    onSuccess();
  }

  return (
    <>
      <div className={styles.nanny}>
        <NannyPhoto name={nanny.name} url={nanny.avatar_url} size={44} />
        <div>
          <p className={styles.label}>Your nanny</p>
          <p className={styles.name}>{nanny.name}</p>
        </div>
      </div>
      <AuthForm
        submitLabel="Send"
        isSubmitting={isSubmitting}
        error={errors.root?.message}
        onSubmit={handleSubmit(submit)}
      >
        <div className={styles.pair}>
          <FormField
            label="Address"
            autoComplete="address-line1"
            error={errors.address?.message}
            {...address}
          />
          <FormField
            label="Phone"
            placeholder="Phone, +380…"
            type="tel"
            autoComplete="tel"
            error={errors.phone?.message}
            {...phone}
          />
        </div>
        <div className={styles.pair}>
          <FormField
            label="Child's age"
            autoComplete="off"
            error={errors.childAge?.message}
            {...childAge}
          />
          <Dropdown
            ref={timeRef}
            variant="field"
            label="Meeting time"
            options={timeOptions}
            value={time}
            error={errors.meetingTime?.message}
            onChange={setTime}
          />
        </div>
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...email}
        />
        <FormField
          label="Father's or mother's name"
          autoComplete="name"
          error={errors.parentName?.message}
          {...parentName}
        />
        <FormTextArea
          label="Comment"
          error={errors.comment?.message}
          {...comment}
        />
      </AuthForm>
    </>
  );
}
