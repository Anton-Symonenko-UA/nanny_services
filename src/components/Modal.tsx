import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { focusFirst, type FocusTargets } from "./focusFirst.ts";
import { CrossIcon } from "./icons.tsx";
import styles from "./Modal.module.css";

const CONTROLS = "a[href], button, input, select, textarea";

const SetBusyContext = createContext<(isBusy: boolean) => void>(() => {});

/** While `isBusy` is true, the user cannot close the modal around the caller. */
export function useBusyModal(isBusy: boolean) {
  const setIsBusy = useContext(SetBusyContext);
  useEffect(() => setIsBusy(isBusy), [setIsBusy, isBusy]);
}

interface ModalProps {
  title: string;
  text: string;
  /** After closing, the first of these that can take the focus gets it. */
  returnFocusTo: FocusTargets;
  onClose: () => void;
  children: ReactNode;
}

/** Open while it is rendered. */
export function Modal({
  title,
  text,
  returnFocusTo,
  onClose,
  children,
}: ModalProps) {
  const id = useId();
  const modalRef = useRef<HTMLDivElement>(null);
  const isPressOnBackdrop = useRef(false);
  const [isBusy, setIsBusy] = useState(false);

  function close() {
    if (!isBusy) onClose();
  }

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
    // Keeps the place of the scrollbar, so that the page does not move.
    if (window.innerWidth > clientWidth) style.scrollbarGutter = "stable";
    style.overflow = "hidden";
    return () => {
      style.overflow = overflow;
      style.scrollbarGutter = scrollbarGutter;
    };
  }, []);

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // Escape can also cancel the text composition of an input method, or close
    // an open list inside the modal, which then prevents the default.
    if (
      event.key === "Escape" &&
      !event.isComposing &&
      !event.defaultPrevented
    ) {
      close();
    }
    if (event.key === "Tab") keepFocusInside(event, modalRef.current);
  });

  // On the document, because the focus can leave the modal, for example when
  // the focused control disappears.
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
        // A drag from the modal to the backdrop also ends with a click here.
        if (event.target === event.currentTarget && isPressOnBackdrop.current) {
          close();
        }
      }}
    >
      <div
        ref={modalRef}
        className={styles.modal}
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
          // The disabled attribute would take the keyboard focus away.
          aria-disabled={isBusy}
          onClick={close}
        >
          <CrossIcon />
        </button>
        <h2 className={styles.title} id={`${id}-title`}>
          {title}
        </h2>
        <p className={styles.text} id={`${id}-text`}>
          {text}
        </p>
        <SetBusyContext value={setIsBusy}>{children}</SetBusyContext>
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
