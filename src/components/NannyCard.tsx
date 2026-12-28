import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Nanny, Review } from "../data/dataAccess.ts";
import { AppointmentForm } from "./AppointmentForm.tsx";
import { HeartButton } from "./HeartButton.tsx";
import { MapPinIcon, StarIcon } from "./icons.tsx";
import { Modal } from "./Modal.tsx";
import styles from "./NannyCard.module.css";
import { NannyPhoto } from "./NannyPhoto.tsx";

export function NannyCard({ nanny }: { nanny: Nanny }) {
  const nameId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAppointmentOpen, setIsAppointmentOpen] = useState(false);
  const appointmentRef = useRef<HTMLButtonElement>(null);

  function closeAppointment() {
    setIsAppointmentOpen(false);
  }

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
          <HeartButton nannyId={nanny.id} nannyName={nanny.name} />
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
        {isExpanded ? (
          <>
            <Reviews nannyName={nanny.name} reviews={nanny.reviews} />
            <button
              ref={appointmentRef}
              className={styles.appointment}
              type="button"
              onClick={() => setIsAppointmentOpen(true)}
            >
              Make an appointment
            </button>
          </>
        ) : (
          <button
            className={styles.readMore}
            type="button"
            onClick={() => setIsExpanded(true)}
          >
            Read more
          </button>
        )}
      </div>
      {isAppointmentOpen && (
        <Modal
          title="Make an appointment with a babysitter"
          text="Arranging a meeting with a caregiver for your child is the first step to creating a safe and comfortable environment. Fill out the form below so we can match you with the perfect care partner."
          isWide
          returnFocusTo={[appointmentRef]}
          onClose={closeAppointment}
        >
          <AppointmentForm nanny={nanny} onSuccess={closeAppointment} />
        </Modal>
      )}
    </article>
  );
}

function Avatar({ name, url }: { name: string; url: string }) {
  return (
    <div className={styles.avatar}>
      <NannyPhoto name={name} url={url} size={96} />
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

function Reviews({
  nannyName,
  reviews,
}: {
  nannyName: string;
  reviews: Review[];
}) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <ul
      className={styles.reviews}
      ref={listRef}
      tabIndex={-1}
      aria-label={`Reviews of ${nannyName}`}
    >
      {reviews.map((review, index) => (
        <li key={index}>
          <div className={styles.reviewer}>
            <span className={styles.initial} aria-hidden="true">
              {review.reviewer.charAt(0)}
            </span>
            <div>
              <p className={styles.reviewerName}>{review.reviewer}</p>
              <p className={styles.reviewRating}>
                <StarIcon className={styles.star} />
                <span className="visually-hidden">Rating: </span>
                {formatReviewRating(review.rating)}
              </p>
            </div>
          </div>
          <p className={styles.comment}>{review.comment}</p>
        </li>
      ))}
    </ul>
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

function formatReviewRating(rating: number) {
  return Number.isInteger(rating) ? rating.toFixed(1) : String(rating);
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
