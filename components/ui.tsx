"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BIRDS, type BirdKey } from "../lib/birds";

/** Shared SVG filters for the crayon look. Rendered once in the layout. */
export function CrayonDefs() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <filter id="crayon" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} />
          <feDisplacementMap in="SourceGraphic" scale={4} />
        </filter>
        <filter id="crayonBtn" x="-10%" y="-10%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves={2} />
          <feDisplacementMap in="SourceGraphic" scale={3.5} />
        </filter>
        <filter id="crayonEdge" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves={2} />
          <feDisplacementMap in="SourceGraphic" scale={6} />
        </filter>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves={3} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Keyboard handling (iOS Safari + Android):
 * - --app-h stays at the full screen height, so the card frame does not shrink;
 *   the keyboard simply covers the bottom of it.
 * - --kb is the keyboard height; elements with .kb-lift move up by it.
 * - --vv-top cancels Safari's page shift when it pans to the focused input.
 */
export function ViewportHeight() {
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    let full = window.innerHeight;
    const typing = () => {
      const el = document.activeElement as HTMLElement | null;
      return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");
    };
    const set = () => {
      // Only re-measure the full height while no keyboard can be open.
      if (!typing() || window.innerHeight > full) full = window.innerHeight;
      const vh = vv ? vv.height : full;
      const top = vv ? vv.offsetTop : 0;
      const kb = Math.max(0, Math.round(full - vh - top));
      const open = kb > 80;
      root.style.setProperty("--app-h", `${full}px`);
      root.style.setProperty("--kb", `${open ? kb : 0}px`);
      root.style.setProperty("--vv-top", `${open ? top : 0}px`);
      root.classList.toggle("kb-open", open);
      if (window.scrollY) window.scrollTo(0, 0);
    };
    const onOut = () => setTimeout(set, 50);
    set();
    vv?.addEventListener("resize", set);
    vv?.addEventListener("scroll", set);
    window.addEventListener("resize", set);
    document.addEventListener("focusin", set);
    document.addEventListener("focusout", onOut);
    return () => {
      vv?.removeEventListener("resize", set);
      vv?.removeEventListener("scroll", set);
      window.removeEventListener("resize", set);
      document.removeEventListener("focusin", set);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return null;
}

export function Grain() {
  return (
    <svg aria-hidden="true" className="grain">
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
}

export function Frame({ color = "#2B2523", width = 2.5 }: { color?: string; width?: number }) {
  return (
    <div className="frame" aria-hidden="true">
      <svg>
        <rect x="0" y="0" width="100%" height="100%" rx="28" fill="none" stroke={color} strokeWidth={width} filter="url(#crayonEdge)" />
      </svg>
    </div>
  );
}

export function Bird({ kind, flip = false, width, className }: { kind: BirdKey; flip?: boolean; width: number; className?: string }) {
  const b = BIRDS[kind];
  const [, , vw, vh] = b.viewBox.split(" ").map(Number);
  const height = Math.round((width * vh) / vw);
  return (
    <div className={className} style={{ width, height, transform: flip ? "scaleX(-1)" : undefined }}>
      <svg
        role="img"
        aria-label={b.name}
        viewBox={b.viewBox}
        className={b.svgClass}
        style={{ width, height, overflow: "visible" }}
        dangerouslySetInnerHTML={{ __html: `<g filter="url(#crayon)">${b.inner}</g>` }}
      />
    </div>
  );
}

type BtnProps = {
  children: ReactNode;
  fill?: string;
  shadow?: boolean;
  large?: boolean;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  style?: React.CSSProperties;
  ariaLabel?: string;
};
export function CrayonButton({ children, fill = "#f7f0e7", shadow = true, large, href, onClick, disabled, type = "button", style, ariaLabel }: BtnProps) {
  const bg = (
    <svg className="bg" aria-hidden="true">
      <g filter="url(#crayonBtn)">
        {shadow && <rect y="4" width="100%" height="100%" rx="15" fill="#2B2523" />}
        <rect width="100%" height="100%" rx="15" fill={fill} stroke="#2B2523" strokeWidth="2.5" />
      </g>
    </svg>
  );
  const cls = `cbtn${large ? " lg" : ""}`;
  if (href)
    return (
      <Link href={href} className={cls} style={style} aria-label={ariaLabel}>
        {bg}
        {children}
      </Link>
    );
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled} style={style} aria-label={ariaLabel}>
      {bg}
      {children}
    </button>
  );
}

const ICONS: Record<string, ReactNode> = {
  study: (
    <>
      <path d="M12 2.5c3.6 0 7 5.4 7 11.2A7 7 0 0 1 5 13.7C5 7.9 8.4 2.5 12 2.5Z" />
      <circle cx="9.8" cy="11" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="14.6" cy="15.6" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  records: <path d="M6 3h12v18l-6-4-6 4z" />,
  my: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
};

export function GNB() {
  const path = usePathname();
  const tabs = [
    { href: "/", key: "study", label: "Study" },
    { href: "/records", key: "records", label: "Records" },
    { href: "/my", key: "my", label: "My" },
  ];
  return (
    <div className="gnb-wrap">
      <nav aria-label="Main" className="gnb">
        <svg className="bg" aria-hidden="true">
          <g filter="url(#crayonBtn)">
            <rect width="100%" height="100%" rx="31" fill="#F4EDE4" stroke="#5a4e48" strokeWidth="2" />
          </g>
        </svg>
        {tabs.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <Link key={t.key} href={t.href} aria-current={active ? "page" : undefined} aria-label={active ? undefined : t.label}>
              <svg className="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[t.key]}
              </svg>
              {active && <span>{t.label}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function Toast({ kind = "ok", title, sub, action }: { kind?: "ok" | "error" | "info"; title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  const color = kind === "ok" ? "#A9C99B" : kind === "error" ? "#F08A5D" : "#c9b8a4";
  return (
    <div className="toast" role={kind === "error" ? "alert" : "status"}>
      <svg aria-hidden="true" viewBox="0 0 24 24" style={{ flex: "none", width: 20, height: 20, marginTop: 1 }} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" />
        {kind === "ok" && <path d="M8 12.3l2.8 2.8L16.2 9.6" />}
        {kind === "error" && (
          <>
            <path d="M12 7.5v5.5" />
            <circle cx="12" cy="16.6" r="0.6" fill={color} />
          </>
        )}
        {kind === "info" && (
          <>
            <path d="M12 11v5.5" />
            <circle cx="12" cy="7.6" r="0.6" fill={color} />
          </>
        )}
      </svg>
      <span style={{ flex: 1, minWidth: 0, fontWeight: sub ? 600 : 500 }}>
        {title}
        {sub && <span className="sub">{sub}</span>}
      </span>
      {action}
    </div>
  );
}

/**
 * Turns "waiting" into "show the loader": only after `delay` ms (fast loads never flash),
 * and once shown it stays at least `min` ms so it doesn't blink.
 */
export function useDelayedFlag(active: boolean, delay = 400, min = 600) {
  const [shown, setShown] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    if (active && !shown) {
      const t = setTimeout(() => {
        since.current = Date.now();
        setShown(true);
      }, delay);
      return () => clearTimeout(t);
    }
    if (!active && shown) {
      const t = setTimeout(() => setShown(false), Math.max(0, min - (Date.now() - since.current)));
      return () => clearTimeout(t);
    }
  }, [active, shown, delay, min]);
  return shown;
}

/** The egg rocking on its base + three dots (design ⑨). */
export function EggLoader({ size = 80, label = "Loading" }: { size?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: Math.round(size * 0.22) }}>
      <div className="rock" aria-hidden="true">
        <Bird kind="egg" width={size} />
      </div>
      <div aria-hidden="true" style={{ display: "flex", gap: 8 }}>
        <span className="dot" />
        <span className="dot" style={{ animationDelay: ".2s" }} />
        <span className="dot" style={{ animationDelay: ".4s" }} />
      </div>
    </div>
  );
}
