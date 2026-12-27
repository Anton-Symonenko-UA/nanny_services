import { useState } from "react";
import { UserIcon } from "./icons.tsx";
import styles from "./NannyPhoto.module.css";

interface NannyPhotoProps {
  name: string;
  url: string;
  /** The side of the square, in pixels. */
  size: number;
}

/** Shows an icon when the photo cannot be loaded. */
export function NannyPhoto({ name, url, size }: NannyPhotoProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const style = { width: size, height: size };

  return hasFailed ? (
    <span
      className={styles.placeholder}
      style={style}
      role="img"
      aria-label={`No photo of ${name}`}
    >
      <UserIcon size={size / 2} />
    </span>
  ) : (
    <img
      className={styles.photo}
      style={style}
      src={url}
      width={size}
      height={size}
      alt={`Photo of ${name}`}
      onError={() => setHasFailed(true)}
    />
  );
}
