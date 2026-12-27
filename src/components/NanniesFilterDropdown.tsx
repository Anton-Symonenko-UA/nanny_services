import { nanniesFilters, type NanniesFilter } from "../data/nanniesFilters.ts";
import { Dropdown } from "./Dropdown.tsx";
import styles from "./NannyList.module.css";

const options = Object.entries(nanniesFilters).map(([value, { label }]) => ({
  value: value as NanniesFilter,
  label,
}));

interface NanniesFilterDropdownProps {
  value: NanniesFilter;
  onChange: (value: NanniesFilter) => void;
}

export function NanniesFilterDropdown({
  value,
  onChange,
}: NanniesFilterDropdownProps) {
  return (
    <div className={styles.filters}>
      <Dropdown
        label="Filters"
        options={options}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
