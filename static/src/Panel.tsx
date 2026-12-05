import { useEffect, useState, type ReactNode } from "react";
export function Panel({
  title,
  children,
  expanded = false,
}: {
  title: string;
  children: ReactNode;
  expanded?: boolean;
}) {
  const [open, setOpen] = useState(
    () => expanded || matchMedia("(min-width: 901px)").matches,
  );
  useEffect(() => {
    const desktop = matchMedia("(min-width: 901px)");
    function resize() {
      setOpen(expanded || desktop.matches);
    }
    resize();
    desktop.addEventListener("change", resize);
    return () => desktop.removeEventListener("change", resize);
  }, [expanded]);
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{title}</summary>
      {children}
    </details>
  );
}
