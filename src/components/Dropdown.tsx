import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react";
import styles from "./Dropdown.module.css";
import formStyles from "./Form.module.css";
import { FieldError } from "./FormFrame.tsx";
import { ChevronDownIcon } from "./icons.tsx";

const TYPE_AHEAD_MS = 500;

interface DropdownProps<Value extends string> {
  label: string;
  options: { value: Value; label: string }[];
  /** Empty until the user chooses an option. */
  value: Value | "";
  /** Called only when the chosen option differs from the current value. */
  onChange: (value: Value) => void;
  /** "field" looks like a form field: the label is only a placeholder. */
  variant?: "filter" | "field";
  error?: string;
  /** The control, to give it the focus. */
  ref?: Ref<HTMLElement>;
}

/**
 * Follows the "select-only combobox" pattern: the focus stays on the control,
 * and aria-activedescendant points to the active option of the open list.
 * https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/
 */
export function Dropdown<Value extends string>({
  label,
  options,
  value,
  onChange,
  variant = "filter",
  error,
  ref,
}: DropdownProps<Value>) {
  const id = useId();
  // The list is open when it has an active option.
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const isOpen = activeIndex !== null;
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const selectedIndex = options.findIndex((option) => option.value === value);
  const openingIndex = Math.max(selectedIndex, 0);
  const lastIndex = options.length - 1;
  const isField = variant === "field";

  useImperativeHandle(ref, () => controlRef.current!, []);

  // On touch screens a tap outside does not always take the focus away.
  useEffect(() => {
    if (!isOpen) return;
    function closeOutside(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setActiveIndex(null);
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [isOpen]);

  function choose(index: number) {
    setActiveIndex(null);
    const chosen = options[index];
    if (chosen && chosen.value !== value) onChange(chosen.value);
  }

  /** Returns whether the key was used to find an option. */
  function typeAhead(key: string, time: number) {
    const isContinued = time - typed.current.time < TYPE_AHEAD_MS;
    const continued = (isContinued ? typed.current.text : "") + key;
    for (const text of [continued, key]) {
      const index = options.findIndex((option) =>
        option.label.toLowerCase().startsWith(text.toLowerCase()),
      );
      if (index >= 0) {
        typed.current = { text, time };
        setActiveIndex(index);
        return true;
      }
    }
    return false;
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key.length === 1 && typeAhead(key, event.timeStamp)) {
      event.preventDefault();
      return;
    }
    switch (key) {
      case "Enter":
      case " ":
        if (isOpen) choose(activeIndex);
        else setActiveIndex(openingIndex);
        break;
      case "ArrowDown":
        setActiveIndex(
          isOpen ? Math.min(activeIndex + 1, lastIndex) : openingIndex,
        );
        break;
      case "ArrowUp":
        setActiveIndex(isOpen ? Math.max(activeIndex - 1, 0) : openingIndex);
        break;
      case "Home":
        setActiveIndex(0);
        break;
      case "End":
        setActiveIndex(lastIndex);
        break;
      case "Escape":
        if (!isOpen) return;
        setActiveIndex(null);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  // The field can be at the bottom edge of a scrolling modal.
  useEffect(() => {
    if (isOpen && isField) {
      listRef.current?.scrollIntoView?.({ block: "nearest" });
    }
  }, [isOpen, isField]);

  // Keeps the active option visible on a low screen.
  useEffect(() => {
    if (activeIndex === null) return;
    listRef.current?.children[activeIndex]?.scrollIntoView?.({
      block: "nearest",
    });
  }, [activeIndex]);

  return (
    <div
      className={
        isField
          ? `${styles.dropdown} ${styles.field}`
          : `${styles.dropdown} ${styles.filter}`
      }
      ref={rootRef}
    >
      <span
        id={`${id}-label`}
        className={isField ? "visually-hidden" : styles.label}
        onClick={() => controlRef.current?.focus()}
      >
        {label}
      </span>
      <div
        ref={controlRef}
        className={
          isField ? `${formStyles.input} ${styles.control}` : styles.control
        }
        role="combobox"
        tabIndex={0}
        aria-labelledby={`${id}-label`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : `${id}-error`}
        aria-activedescendant={isOpen ? `${id}-${activeIndex}` : undefined}
        onClick={() => setActiveIndex(isOpen ? null : openingIndex)}
        onKeyDown={handleKeyDown}
        onBlur={() => setActiveIndex(null)}
      >
        {options[selectedIndex]?.label ?? (
          // Without aria-hidden the label is announced as the chosen value.
          <span className={styles.placeholder} aria-hidden="true">
            {label}
          </span>
        )}
        <ChevronDownIcon className={styles.chevron} />
      </div>
      <ul
        ref={listRef}
        id={`${id}-list`}
        className={styles.list}
        role="listbox"
        // Browsers let Tab stop at a list that scrolls.
        tabIndex={-1}
        aria-labelledby={`${id}-label`}
        hidden={!isOpen}
        // Keeps the focus on the control while an option is pressed.
        onMouseDown={(event) => event.preventDefault()}
      >
        {options.map((option, index) => (
          <li
            key={option.value}
            id={`${id}-${index}`}
            className={styles.option}
            role="option"
            aria-selected={index === selectedIndex}
            data-active={index === activeIndex}
            onPointerMove={() => setActiveIndex(index)}
            onClick={() => choose(index)}
          >
            {option.label}
          </li>
        ))}
      </ul>
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
