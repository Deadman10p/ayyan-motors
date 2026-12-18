import React from "react";

export interface LiquidGlassToggleProps {
  /** Size in pixels (default 24) */
  size?: number;
  /** Tone: "light" or "dark" */
  tone?: "light" | "dark";
  /** Controlled checked state */
  checked?: boolean;
  /** Change handler */
  onCheckedChange?: (checked: boolean) => void;
  /** Optional label shown below icons */
  label?: string;
}

const Sun = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>;
const Moon = (props: React.SVGProps<SVGSVGElement>) => <svg {...props} viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/></svg>;

export function LiquidGlassToggle({
  size = 24,
  tone = "light",
  checked,
  onCheckedChange,
  label: labelProp,
}: LiquidGlassToggleProps) {
  const dark = tone === "dark";
  return (
    <button
      type="button"
      onClick={() => onCheckedChange?.(!checked)}
      aria-label={dark ? "Switch to daytime" : "Switch to night"}
      title={dark ? "Daytime" : "Night"}
      style={{
        background: "transparent",
        border: "1px solid var(--line)",
        borderRadius: 999,
        width: size,
        height: size,
        display: "grid",
        placeItems: "center",
        cursor: "pointer",
        // Liquid glass: transparent, no blur, subtle tone-on-tone accent
        color: "var(--accent)",
      }}
    >
      {checked ? <Sun {...{ width: size - 2, height: size - 2 }} aria-hidden /> : <Moon {...{ width: size - 2, height: size - 2 }} aria-hidden />}
      {labelProp && <span style={{ marginTop: 4, fontSize: 11, color: "var(--text-subtle)" }}>{labelProp}</span>}
    </button>
  );
}