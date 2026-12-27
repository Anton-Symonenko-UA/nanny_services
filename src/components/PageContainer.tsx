import { Outlet } from "react-router";
import styles from "./PageContainer.module.css";

export function PageContainer() {
  return (
    <div className={styles.container}>
      <Outlet />
    </div>
  );
}
