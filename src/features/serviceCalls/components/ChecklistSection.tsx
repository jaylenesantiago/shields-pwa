import type { ReactNode } from "react";

export default function ChecklistSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} style={{ border: "1px solid #ddd", borderRadius: 12, padding: 10 }}>
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>{title}</summary>
      <div style={{ height: 10 }} />
      <div style={{ display: "grid", gap: 10 }}>{children}</div>
    </details>
  );
}
