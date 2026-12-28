import { useEffect, useRef, useState, type Ref } from "react";
import { toast } from "react-hot-toast";
import { Link, NavLink, useLocation, useMatch } from "react-router";
import { useDataAccess, type CurrentUser } from "../data/dataAccess.ts";
import { focusFirst } from "./focusFirst.ts";
import styles from "./Header.module.css";
import { UserIcon } from "./icons.tsx";
import { LogInForm } from "./LogInForm.tsx";
import { Modal } from "./Modal.tsx";
import { RegistrationForm } from "./RegistrationForm.tsx";

interface UserProps {
  user: CurrentUser;
}

function NavLinks({ user }: UserProps) {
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
      {user && (
        <li>
          <NavLink className={styles.link} to="/favorites">
            Favorites
          </NavLink>
        </li>
      )}
    </ul>
  );
}

interface AuthControlsProps extends UserProps {
  onLogIn: () => void;
  onRegistration: () => void;
  onLogOut: () => void;
  logInRef?: Ref<HTMLButtonElement>;
  registrationRef?: Ref<HTMLButtonElement>;
  userRef?: Ref<HTMLParagraphElement>;
}

function AuthControls({
  user,
  onLogIn,
  onRegistration,
  onLogOut,
  logInRef,
  registrationRef,
  userRef,
}: AuthControlsProps) {
  if (user === undefined) return null;

  if (user === null) {
    return (
      <div className={styles.auth}>
        <button
          ref={logInRef}
          className={styles.logIn}
          type="button"
          onClick={onLogIn}
        >
          Log In
        </button>
        <button
          ref={registrationRef}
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
      <p ref={userRef} className={styles.user} tabIndex={-1}>
        <span className={styles.userIcon}>
          <UserIcon size={24} />
        </span>
        <span className={styles.userName}>{user.name}</span>
      </p>
      <button className={styles.logIn} type="button" onClick={onLogOut}>
        Log out
      </button>
    </div>
  );
}

export function Header({ user }: UserProps) {
  const isHome = useMatch("/") !== null;
  const dataAccess = useDataAccess();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<"logIn" | "registration">();
  const logInRef = useRef<HTMLButtonElement>(null);
  const registrationRef = useRef<HTMLButtonElement>(null);
  const userRef = useRef<HTMLParagraphElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const isLoggingOut = useRef(false);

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

  useEffect(() => {
    if (user !== null || !isLoggingOut.current) return;
    isLoggingOut.current = false;
    focusFirst([logInRef, burgerRef]);
  }, [user]);

  const previousUser = useRef(user);
  useEffect(() => {
    const isLoggedIn = previousUser.current === null && user;
    previousUser.current = user;
    if (isLoggedIn && document.activeElement === document.body) {
      focusFirst([userRef, burgerRef]);
    }
  }, [user]);

  async function logOut() {
    isLoggingOut.current = true;
    try {
      await dataAccess.logOut();
      setIsMenuOpen(false);
    } catch (error) {
      isLoggingOut.current = false;
      console.error(error);
      toast.error("Could not log out. Try again.", {
        id: "log-out",
        ariaProps: { role: "alert", "aria-live": "assertive" },
      });
    }
  }

  function openLogIn() {
    setIsMenuOpen(false);
    setActiveModal("logIn");
  }

  function openRegistration() {
    setIsMenuOpen(false);
    setActiveModal("registration");
  }

  function closeModal() {
    setActiveModal(undefined);
  }

  return (
    <header className={isHome ? styles.overlay : styles.solid}>
      <div className={styles.inner}>
        <Link className={styles.logo} to="/">
          Nanny.Services
        </Link>
        <div className={styles.desktop}>
          <nav aria-label="Main">
            <NavLinks user={user} />
          </nav>
          <AuthControls
            user={user}
            logInRef={logInRef}
            registrationRef={registrationRef}
            userRef={userRef}
            onLogOut={logOut}
            onLogIn={openLogIn}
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
            <NavLinks user={user} />
          </nav>
          <AuthControls
            user={user}
            onLogIn={openLogIn}
            onRegistration={openRegistration}
            onLogOut={logOut}
          />
        </div>
      )}
      {activeModal === "logIn" && (
        <Modal
          title="Log In"
          text="Welcome back! Please enter your credentials to access your account and continue your babysitter search."
          returnFocusTo={[logInRef, userRef, burgerRef]}
          onClose={closeModal}
        >
          <LogInForm onSuccess={closeModal} />
        </Modal>
      )}
      {activeModal === "registration" && (
        <Modal
          title="Registration"
          text="Thank you for your interest in our platform! In order to register, we need some information. Please provide us with the following information."
          returnFocusTo={[registrationRef, userRef, burgerRef]}
          onClose={closeModal}
        >
          <RegistrationForm onSuccess={closeModal} />
        </Modal>
      )}
    </header>
  );
}
