import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { focusFirst, type FocusTargets } from "./focusFirst.ts";
import { CrossIcon } from "./icons.tsx";
import styles from "./Modal.module.css";

const CONTROLS = "a[href], button, input, select, textarea";

interface ModalProps {
  title: string;
  text: string;
  isWide?: boolean;
  returnFocusTo: FocusTargets;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({
  title,
  text,
  isWide = false,
  returnFocusTo,
  onClose,
  children,
}: ModalProps) {
  const id = useId();
  const modalRef = useRef<HTMLDivElement>(null);
  const isPressOnBackdrop = useRef(false);

  const returnFocus = useEffectEvent(() => focusFirst(returnFocusTo));

  useEffect(() => {
    const modal = modalRef.current;
    const field = modal?.querySelector<HTMLElement>("input, select, textarea");
    (field ?? modal)?.focus();
    return () => returnFocus();
  }, []);

  useEffect(() => {
    const { style, clientWidth } = document.documentElement;
    const { overflow, scrollbarGutter } = style;
    if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
    style.overflow = "hidden";
    return () => {
      style.overflow = overflow;
      style.scrollbarGutter = scrollbarGutter;
    };
  }, []);

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.key === "Escape" &&
      !event.isComposing &&
      !event.defaultPrevented
    ) {
      onClose();
    }
    if (event.key === "Tab") keepFocusInside(event, modalRef.current);
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  return createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        isPressOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && isPressOnBackdrop.current) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className={isWide ? `${styles.modal} ${styles.wide}` : styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        tabIndex={-1}
      >
        <button
          className={styles.close}
          type="button"
          aria-label="Close"
          onClick={onClose}
        >
          <CrossIcon />
        </button>
        <h2 className={styles.title} id={`${id}-title`}>
          {title}
        </h2>
        <p className={styles.text} id={`${id}-text`}>
          {text}
        </p>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function keepFocusInside(event: KeyboardEvent, modal: HTMLElement | null) {
  const controls = modal?.querySelectorAll<HTMLElement>(CONTROLS);
  if (!modal || !controls?.length) return;
  const first = controls[0];
  const last = controls[controls.length - 1];
  const active = document.activeElement;
  const isOutside = active === modal || !modal.contains(active);
  if (isOutside || active === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}
