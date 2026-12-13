import type { Red } from "@/db/esquema";

export const NOMBRE_RED: Record<Red, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
};

/** Logo de cada red, en un solo color (hereda el del texto). */
export function IconoRed({
  red,
  className = "size-5",
}: {
  red: Red;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      {red === "instagram" && (
        <g fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
        </g>
      )}
      {red === "facebook" && (
        <path
          fill="currentColor"
          transform="translate(12 12) scale(1.25) translate(-12 -12.6)"
          d="M13.5 21v-7.5H16l.4-3h-2.9V8.7c0-.9.3-1.5 1.5-1.5h1.5V4.5c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.2H8v3h2.5V21Z"
        />
      )}
      {red === "tiktok" && (
        <path
          fill="currentColor"
          d="M16.6 3c.3 2.3 1.7 3.8 4 4v3.2a7 7 0 0 1-4-1.3v6.4c0 3.2-2.6 5.7-5.8 5.7a5.7 5.7 0 0 1-5.8-5.6c0-3.4 3-6 6.5-5.6v3.3c-1.6-.4-3.2.7-3.2 2.3 0 1.3 1.1 2.3 2.4 2.3 1.4 0 2.5-1 2.5-2.6V3Z"
        />
      )}
    </svg>
  );
}
