import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import styles from "./Dropdown.module.css";
import formStyles from "./Form.module.css";
import { FieldError } from "./FormFrame.tsx";
import { ChevronDownIcon, ClockIcon } from "./icons.tsx";

const TYPE_AHEAD_MS = 500;

interface DropdownProps<Value extends string> {
  label: string;
  options: { value: Value; label: string; content?: ReactNode }[];
  value: Value | "";
  onChange: (value: Value) => void;
  variant?: "filter" | "field";
  placeholder?: string;
  error?: string;
  ref?: Ref<HTMLElement>;
}

export function Dropdown<Value extends string>({
  label,
  options,
  value,
  onChange,
  variant = "filter",
  placeholder = label,
  error,
  ref,
}: DropdownProps<Value>) {
  const id = useId();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const isOpen = activeIndex !== null;
  const rootRef = useRef<HTMLDivElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const selectedIndex = options.findIndex((option) => option.value === value);
  const openingIndex = Math.max(selectedIndex, 0);
  const lastIndex = options.length - 1;
  const isField = variant === "field";

  useImperativeHandle(ref, () => controlRef.current!, []);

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

  useEffect(() => {
    if (isOpen && isField) {
      popupRef.current?.scrollIntoView?.({ block: "nearest" });
    }
  }, [isOpen, isField]);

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
          <span aria-hidden="true">{placeholder}</span>
        )}
        {isField ? (
          <ClockIcon className={styles.clock} />
        ) : (
          <ChevronDownIcon className={styles.chevron} />
        )}
      </div>
      <div
        ref={popupRef}
        className={styles.popup}
        hidden={!isOpen}
        onMouseDown={(event) => event.preventDefault()}
      >
        {isField && (
          <p className={styles.title} aria-hidden="true">
            {label}
          </p>
        )}
        <ul
          ref={listRef}
          id={`${id}-list`}
          className={styles.list}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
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
              {option.content ?? option.label}
            </li>
          ))}
        </ul>
      </div>
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
