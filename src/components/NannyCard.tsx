import { useId, useState, type ReactNode } from "react";
import type { Nanny } from "../data/dataAccess.ts";
import { MapPinIcon, StarIcon, UserIcon } from "./icons.tsx";
import styles from "./NannyCard.module.css";

export function NannyCard({ nanny }: { nanny: Nanny }) {
  const nameId = useId();

  return (
    <article className={styles.card} aria-labelledby={nameId}>
      <Avatar name={nanny.name} url={nanny.avatar_url} />
      <div className={styles.content}>
        <div className={styles.top}>
          <div>
            <p className={styles.label}>Nanny</p>
            <h2 className={styles.name} id={nameId}>
              {nanny.name}
            </h2>
          </div>
          <ul className={styles.summary}>
            <li>
              <MapPinIcon />
              <span>{nanny.location}</span>
            </li>
            <li>
              <StarIcon className={styles.star} />
              <span>Rating: {nanny.rating}</span>
            </li>
            <li>
              <span>
                Price / 1 hour:{" "}
                <span className={styles.price}>{nanny.price_per_hour}$</span>
              </span>
            </li>
          </ul>
        </div>
        <dl className={styles.facts}>
          <Fact label="Age">
            <span className={styles.age}>{fullYearsSince(nanny.birthday)}</span>
          </Fact>
          <Fact label="Experience">{nanny.experience}</Fact>
          <Fact label="Kids Age">{nanny.kids_age}</Fact>
          <Fact label="Characters">
            {nanny.characters.map(capitalize).join(", ")}
          </Fact>
          <Fact label="Education">{nanny.education}</Fact>
        </dl>
        <p className={styles.about}>{nanny.about}</p>
      </div>
    </article>
  );
}

function Avatar({ name, url }: { name: string; url: string }) {
  const [hasFailed, setHasFailed] = useState(false);

  return (
    <div className={styles.avatar}>
      {hasFailed ? (
        <span
          className={styles.placeholder}
          role="img"
          aria-label={`No photo of ${name}`}
        >
          <UserIcon />
        </span>
      ) : (
        <img
          className={styles.photo}
          src={url}
          width="96"
          height="96"
          alt={`Photo of ${name}`}
          onError={() => setHasFailed(true)}
        />
      )}
      <span className={styles.dot} />
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <dt>{label}: </dt>
      <dd>{children}</dd>
    </div>
  );
}

function fullYearsSince(birthday: string) {
  const born = new Date(birthday);
  const today = new Date();
  const years = today.getUTCFullYear() - born.getUTCFullYear();
  const months = today.getUTCMonth() - born.getUTCMonth();
  const days = today.getUTCDate() - born.getUTCDate();
  return months < 0 || (months === 0 && days < 0) ? years - 1 : years;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
