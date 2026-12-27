import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useMatch } from "react-router";
import styles from "./Header.module.css";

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

function AuthButtons() {
  return (
    <div className={styles.auth}>
      <button className={styles.logIn} type="button">
        Log In
      </button>
      <button className={styles.registration} type="button">
        Registration
      </button>
    </div>
  );
}

export function Header() {
  const isHome = useMatch("/") !== null;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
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
          <AuthButtons />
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
          <AuthButtons />
        </div>
      )}
    </header>
  );
}
