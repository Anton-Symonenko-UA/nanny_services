import { useEffect, useRef, useState, type Ref } from "react";
import { Link, NavLink, useLocation, useMatch } from "react-router";
import { useDataAccess, type User } from "../data/dataAccess.ts";
import { useCurrentUser } from "../data/useCurrentUser.ts";
import styles from "./Header.module.css";
import { UserIcon } from "./icons.tsx";
import { Modal } from "./Modal.tsx";
import { RegistrationForm } from "./RegistrationForm.tsx";

function NavLinks() {
  return (
    <ul className={styles.links}>
      <li>
        <NavLink className={styles.link} to="/" end>
          Home
        </NavLink>
      </li>
      <li>
        <NavLink className={styles.link} to="/nannies">
          Nannies
        </NavLink>
      </li>
    </ul>
  );
}

interface AuthControlsProps {
  /** Undefined until the user is known. */
  user: User | null | undefined;
  onRegistration: () => void;
  /** The Registration button of a guest, or the name of a user. */
  focusRef?: Ref<HTMLElement>;
}

function AuthControls({ user, onRegistration, focusRef }: AuthControlsProps) {
  const dataAccess = useDataAccess();

  if (user === undefined) return null;

  if (user === null) {
    return (
      <div className={styles.auth}>
        <button className={styles.logIn} type="button">
          Log In
        </button>
        <button
          ref={focusRef as Ref<HTMLButtonElement>}
          className={styles.registration}
          type="button"
          onClick={onRegistration}
        >
          Registration
        </button>
      </div>
    );
  }

  return (
    <div className={styles.account}>
      <p
        ref={focusRef as Ref<HTMLParagraphElement>}
        className={styles.user}
        tabIndex={-1}
      >
        <span className={styles.userIcon}>
          <UserIcon size={24} />
        </span>
        <span className={styles.userName}>{user.name}</span>
      </p>
      <button
        className={styles.logIn}
        type="button"
        onClick={() => {
          dataAccess.logOut().catch(console.error);
        }}
      >
        Log out
      </button>
    </div>
  );
}

export function Header() {
  const isHome = useMatch("/") !== null;
  const user = useCurrentUser();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
  const authRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  const { key: locationKey } = useLocation();
  const [menuLocationKey, setMenuLocationKey] = useState(locationKey);
  if (menuLocationKey !== locationKey) {
    setMenuLocationKey(locationKey);
    setIsMenuOpen(false);
  }

  useEffect(() => {
    if (!isMenuOpen) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setIsMenuOpen(false);
      burgerRef.current?.focus();
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isMenuOpen]);

  function openRegistration() {
    setIsMenuOpen(false);
    setIsRegistrationOpen(true);
  }

  function closeRegistration() {
    setIsRegistrationOpen(false);
  }

  return (
    <header className={isHome ? styles.overlay : styles.solid}>
      <div className={styles.inner}>
        <Link className={styles.logo} to="/">
          Nanny.Services
        </Link>
        <div className={styles.desktop}>
          <nav aria-label="Main">
            <NavLinks />
          </nav>
          <AuthControls
            user={user}
            focusRef={authRef}
            onRegistration={openRegistration}
          />
        </div>
        <button
          ref={burgerRef}
          className={styles.burger}
          type="button"
          aria-label="Menu"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          <span className={styles.burgerIcon} />
        </button>
      </div>
      {isMenuOpen && (
        <div className={styles.menu}>
          <nav aria-label="Menu">
            <NavLinks />
          </nav>
          <AuthControls user={user} onRegistration={openRegistration} />
        </div>
      )}
      {isRegistrationOpen && (
        <Modal
          title="Registration"
          text="Thank you for your interest in our platform! In order to register, we need some information. Please provide us with the following information."
          // The first one is hidden on a narrow screen.
          returnFocusTo={[authRef, burgerRef]}
          onClose={closeRegistration}
        >
          <RegistrationForm onSuccess={closeRegistration} />
        </Modal>
      )}
    </header>
  );
}
