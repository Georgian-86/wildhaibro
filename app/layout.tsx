import type { Metadata, Viewport } from "next";
import { Goldman, Lexend, Tourney, Zen_Dots } from "next/font/google";
import "./globals.css";

const zen = Zen_Dots({ weight: "400", subsets: ["latin"], variable: "--f-zen", display: "swap" });
const goldman = Goldman({ weight: ["400", "700"], subsets: ["latin"], variable: "--f-goldman", display: "swap" });
const lexend = Lexend({ subsets: ["latin"], variable: "--f-lexend", display: "swap" });
const tourney = Tourney({ subsets: ["latin"], variable: "--f-tourney", display: "swap" });

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://wildhaibro.vigorspace.co"),
  title: "WILD HAI BRO | Kolkata Campus Tour",
  description:
    "Recognising the raw, representing the wild. Wild Stone's campus rap activation — games, vibes, and free perfume. Register now.",
  openGraph: {
    title: "WILD HAI BRO | Kolkata Campus Tour",
    description:
      "Rap games, street vibes, Wild Stone perfumes. 10 Kolkata colleges. Get your free pass.",
    type: "website",
    siteName: "Wild Hai Bro",
    images: [
      {
        url: "/campaign/all_bottles.jpg",
        width: 1200,
        height: 630,
        alt: "WILD HAI BRO — Kolkata Campus Tour by Wild Stone",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "WILD HAI BRO | Kolkata Campus Tour",
    description: "Rap games, street vibes, Wild Stone perfumes. Get your free pass.",
    images: ["/campaign/all_bottles.jpg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${zen.variable} ${goldman.variable} ${lexend.variable} ${tourney.variable}`}>
      <body className="min-h-screen bg-ink text-bone font-[family-name:var(--font-body)] antialiased selection:bg-wild-orange selection:text-ink">
        {children}
      </body>
    </html>
  );
}
