/* Site-wide constants. */
export const BRAND = "Gradnex";
/** The logo on an 800 x 800 red square: a ring cut at a slant, and the slanted bar of the G. */
export const LOGO_PATH = "M598 199A272 272 0 1 0 598 583L519 504A160 160 0 1 1 519 278ZM407 392H567L678 503H519Z";
/** The logo for documents people download, which cannot use our components. */
export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 800 800"><rect width="800" height="800" rx="190" fill="#fd0101"/><path d="${LOGO_PATH}" fill="#fff"/></svg>`;

export const CONTACT = {
  email: "hello@example.com",
  phone: "+91 90000 00000",
  whatsapp: "https://wa.me/919000000000",
  address: "2nd floor, 14 Residency Road, Bengaluru 560025",
};

/* Public status page for outages and maintenance (hosted separately so it stays up). */
export const STATUS_URL = "https://status.example.com";

export const PUBLIC_NAV = [
  { href: "/courses", label: "Courses" },
  { href: "/tutors", label: "Tutors" },
  { href: "/teach", label: "Teach with us" },
  { href: "/help", label: "Help" },
] as const;

export const FOOTER_LINKS = {
  Learn: [
    { href: "/courses", label: "All courses" },
    { href: "/demo", label: "Free demo class" },
    { href: "/tutors", label: "Tutors" },
    { href: "/blog", label: "Blog & resources" },
  ],
  Company: [
    { href: "/about", label: "About us" },
    { href: "/teach", label: "Teach with us" },
    { href: "/contact", label: "Contact" },
    { href: "/verify", label: "Verify a certificate" },
  ],
  Support: [
    { href: "/help", label: "Help & FAQ" },
    { href: "/refund-policy", label: "Refund policy" },
    { href: "/terms", label: "Terms of service" },
    { href: "/privacy", label: "Privacy policy" },
  ],
} as const;

/* ₹ formatting from paise */
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const rupees = (paise: number) => inr.format(Math.round(paise / 100));

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const dayPattern = (days: number[]) => days.map((d) => DAY_NAMES[d]).join(", ");

/* "19:00" IST → "7:00 PM" */
export function istTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}

/* "2027-01-04" → "Mon, 4 Jan" (date-only, no time zone shifts) */
export function shortDate(iso: string) {
  const [y, mo, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(dt);
}
