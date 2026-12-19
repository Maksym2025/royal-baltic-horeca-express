import type { ReactNode } from "react";
import "./shell.css";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="store-admin-root" dir="ltr" lang="ru">
      {children}
    </div>
  );
}
