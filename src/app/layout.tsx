import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "GymApp",
  description: "Fotografa as refeições e acompanha as macros",
  appleWebApp: { capable: true, title: "GymApp", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f2f3ef",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full bg-chalk font-sans text-ink">{children}</body>
    </html>
  );
}
