export const eventConfig = {
  /** Which form variant is active on / : 'a' | 'b' | 'c' */
  activeVariant: (process.env.NEXT_PUBLIC_FORM_VARIANT as "a" | "b" | "c") || "a",

  /** Feature flags */
  features: {
    /** Must be scanned at gate before submission? */
    checkInGating: process.env.NEXT_PUBLIC_CHECKIN_GATING === "true",
    /** Show Rap Name Card on done screen and pass? */
    rapNameCard: process.env.NEXT_PUBLIC_RAP_NAME_CARD !== "false",
    /** Enable coupons on the Rap Name Card? */
    coupons: process.env.NEXT_PUBLIC_COUPONS === "true",
    /** Show WhatsApp opt-in in the form? */
    whatsappOptIn: process.env.NEXT_PUBLIC_WHATSAPP_OPTIN !== "false",
    /** Show "Can't decide" in product picker? */
    cantDecide: process.env.NEXT_PUBLIC_CANT_DECIDE === "true",
  },

  /** First event date — for the hero countdown (fallback; admin-set dates live in the colleges table) */
  firstEventDate: new Date("2027-01-15T10:00:00+05:30"),

  /** Wild Stone product catalog */
  products: [
    { id: "edge", name: "Edge", color: "#1a4b8c" },
    { id: "king", name: "King", color: "#2d8a4e" },
    { id: "icon", name: "Icon", color: "#c41e3a" },
    { id: "hydra-energy", name: "Hydra Energy", color: "#0d7a7a" },
    { id: "night-rider", name: "Night Rider", color: "#b8860b" },
  ] as const,

  /** Years of study for the form */
  years: ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "PG"] as const,

  /** Rap name parts for Option C generator */
  rapNamePrefixes: ["Lil", "Slim", "MC", "Big", "DJ", "Young", "OG", "Don"],
  rapNameSuffixes: [
    "Chief", "Hydra", "Icon", "King", "Edge", "Rider", "Shadow",
    "Flame", "Storm", "Venom", "Blaze", "Cipher", "Crown", "Volt",
  ],
};

export function generateRapName(fragrance: string, _artist: string): string {
  const { rapNamePrefixes, rapNameSuffixes } = eventConfig;
  // Simple deterministic generation based on inputs
  const prefixIdx =
    (fragrance.length + _artist.length) % rapNamePrefixes.length;
  const suffixIdx =
    Math.abs(fragrance.charCodeAt(0) - _artist.charCodeAt(0)) %
    rapNameSuffixes.length;
  return `${rapNamePrefixes[prefixIdx]} ${rapNameSuffixes[suffixIdx]}`;
}
