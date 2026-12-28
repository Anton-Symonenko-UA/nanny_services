export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="16"
      viewBox="0 0 14 16"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0.798645 15.3756L1.59728 15.9774L12.43 1.60199L11.6313 1.00017L10.8327 0.398356L9.59635e-06 14.7738L0.798645 15.3756ZM12.6216 0.860997C12.5447 0.314088 12.0391 -0.0669602 11.4921 0.00990267L2.57973 1.26246C2.03282 1.33932 1.65177 1.84499 1.72864 2.3919C1.8055 2.93881 2.31117 3.31986 2.85808 3.243L10.7802 2.12961L11.8936 10.0518C11.9705 10.5987 12.4761 10.9797 13.023 10.9029C13.57 10.826 13.951 10.3203 13.8741 9.77341L12.6216 0.860997Z"
      />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7.5 12.5L5 15L12.5 22.5L25 10L22.5 7.5L12.5 17.5L7.5 12.5Z"
      />
    </svg>
  );
}

export function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden="true"
    >
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M5 7.5L10 12.5L15 7.5"
      />
    </svg>
  );
}

export function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden="true"
    >
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M10 5V10L13.33 11.67M18.33 10A8.33 8.33 0 1 1 1.67 10A8.33 8.33 0 1 1 18.33 10Z"
      />
    </svg>
  );
}

export function CrossIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.5"
        d="M5 5L19 19M19 5L5 19"
      />
    </svg>
  );
}

const EYE_OUTLINE =
  "M1.5 10C3.2 6.4 6.3 4.2 10 4.2C13.7 4.2 16.8 6.4 18.5 10C16.8 13.6 13.7 15.8 10 15.8C6.3 15.8 3.2 13.6 1.5 10Z";
const EYE_PUPIL = "M12.5 10A2.5 2.5 0 1 1 7.5 10A2.5 2.5 0 1 1 12.5 10Z";

export function EyeIcon({ isOff }: { isOff: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d={EYE_OUTLINE + EYE_PUPIL + (isOff ? "M3 17L17 3" : "")}
      />
    </svg>
  );
}

export function HeartIcon({ isFilled }: { isFilled: boolean }) {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill={isFilled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M20.8 4.6A5.5 5.5 0 0 0 13 4.6L12 5.7L11 4.6A5.5 5.5 0 0 0 3.2 12.4L12 21.2L20.8 12.4A5.5 5.5 0 0 0 20.8 4.6Z"
      />
    </svg>
  );
}

export function MapPinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      >
        <path d="M14 6.66663C14 11.3333 8 15.3333 8 15.3333C8 15.3333 2 11.3333 2 6.66663C2 5.07533 2.63214 3.5492 3.75736 2.42399C4.88258 1.29877 6.4087 0.666626 8 0.666626C9.5913 0.666626 11.1174 1.29877 12.2426 2.42399C13.3679 3.5492 14 5.07533 14 6.66663Z" />
        <path d="M10 6.66663C10 7.7712 9.10457 8.66663 8 8.66663C6.89543 8.66663 6 7.7712 6 6.66663C6 5.56206 6.89543 4.66663 8 4.66663C9.10457 4.66663 10 5.56206 10 6.66663Z" />
      </g>
    </svg>
  );
}

export function StarIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M5.31256 4.67641L1.32535 5.36629C0.929206 5.43484 0.771841 5.91915 1.05204 6.20745L3.87226 9.10921C3.98031 9.22039 4.03068 9.3754 4.00861 9.52886L3.43262 13.5341C3.37539 13.932 3.78737 14.2314 4.14815 14.054L7.77938 12.2685C7.9185 12.2001 8.0815 12.2001 8.22062 12.2685L11.8519 14.054C12.2126 14.2314 12.6246 13.932 12.5674 13.5341L11.9914 9.52886C11.9693 9.3754 12.0197 9.22039 12.1277 9.10921L14.948 6.20745C15.2282 5.91915 15.0708 5.43484 14.6747 5.36629L10.6874 4.67641C10.5347 4.64997 10.4028 4.55417 10.3305 4.41705L8.44222 0.838169C8.25462 0.482596 7.74538 0.482595 7.55778 0.838169L5.66954 4.41705C5.59719 4.55417 5.46533 4.64997 5.31256 4.67641Z"
      />
    </svg>
  );
}

export function UserIcon({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 4C13.0609 4 14.0783 4.42143 14.8284 5.17157C15.5786 5.92172 16 6.93913 16 8C16 9.06087 15.5786 10.0783 14.8284 10.8284C14.0783 11.5786 13.0609 12 12 12C10.9391 12 9.92172 11.5786 9.17157 10.8284C8.42143 10.0783 8 9.06087 8 8C8 6.93913 8.42143 5.92172 9.17157 5.17157C9.92172 4.42143 10.9391 4 12 4ZM12 14C16.42 14 20 15.79 20 18V20H4V18C4 15.79 7.58 14 12 14Z"
      />
    </svg>
  );
}
