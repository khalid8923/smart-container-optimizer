import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Smart Container Optimizer | Advanced Calculus Project",
  description:
    "Find the most efficient container shape for a fixed volume. Compare a cube, a closed cylinder, and a sphere with live 3D models, real optimization results, and step-by-step calculus derivations.",
  applicationName: "Smart Container Optimizer",
  keywords: [
    "surface area optimization",
    "fixed volume",
    "calculus project",
    "isoperimetric",
    "container optimization",
  ],
  authors: [{ name: "Smart Container Optimizer" }],
  openGraph: {
    title: "Smart Container Optimizer",
    description:
      "Which shape uses the least material for a fixed volume? Explore the calculus with live 3D models and exact derivations.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFFFF",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakartaSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
