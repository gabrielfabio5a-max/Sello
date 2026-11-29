export type IconName =
  | "shield"
  | "compare"
  | "user"
  | "upload"
  | "copy"
  | "check"
  | "external"
  | "alert"
  | "lock"
  | "close"
  | "search"
  | "refresh"
  | "file"
  | "wallet"
  | "download";

const ICONS: Record<IconName, string[]> = {
  shield: [
    "M12 3l7 3v5c0 4.6-3.1 7.7-7 9.2C8.1 18.7 5 15.6 5 11V6l7-3z",
    "M9.5 11.5l1.8 1.8 3.4-3.6",
  ],
  compare: ["M7 4L3 8l4 4", "M3 8h17", "M17 20l4-4-4-4", "M21 16H4"],
  user: ["M12 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7z", "M5 20a7 7 0 0114 0"],
  upload: ["M12 16V4", "M7 9l5-5 5 5", "M4 20h16"],
  copy: [
    "M9 9h10a1 1 0 011 1v10a1 1 0 01-1 1H9a1 1 0 01-1-1V10a1 1 0 011-1z",
    "M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1",
  ],
  check: ["M5 13l4 4L19 7"],
  external: [
    "M14 4h6v6",
    "M20 4l-9 9",
    "M19 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1h5",
  ],
  alert: ["M12 4l9 16H3l9-16z", "M12 10v4", "M12 17.5h.01"],
  lock: ["M5 11h14v9H5z", "M8 11V8a4 4 0 118 0v3"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  search: ["M11 18a7 7 0 100-14 7 7 0 000 14z", "M20 20l-3.5-3.5"],
  refresh: ["M20 5v5h-5", "M20 10a8 8 0 10-2.3 5.7"],
  file: [
    "M14 3H7a1 1 0 00-1 1v16a1 1 0 001 1h10a1 1 0 001-1V7l-4-4z",
    "M14 3v4h4",
    "M9 13h6",
    "M9 17h6",
  ],
  wallet: [
    "M3 7a2 2 0 012-2h13a1 1 0 011 1v2",
    "M3 7v11a2 2 0 002 2h14a1 1 0 001-1V9a1 1 0 00-1-1H5a2 2 0 01-2-2z",
    "M16 13.5h2",
  ],
  download: ["M12 4v12", "M7 11l5 5 5-5", "M4 20h16"],
};

export function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name].map((path, index) => (
        <path key={index} d={path} />
      ))}
    </svg>
  );
}