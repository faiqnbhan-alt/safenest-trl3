import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "./globals.css";
import { HelpBar } from "@/components/HelpBar";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: { default: "SafeNest", template: "%s | SafeNest" },
  description: "Your thoughts deserve a home, not a judge. A research prototype using synthetic conversations.",
};
export const viewport: Viewport = { themeColor: "#3a1131", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <HelpBar />
        <Nav />
        <main id="main" className="flex flex-1 flex-col">{children}</main>
        <footer className="border-t border-lavender px-4 py-3 text-center text-xs text-plum-soft">
          Research prototype using made-up conversations. An early warning, never a diagnosis. Not a medical device.
        </footer>
      </body>
    </html>
  );
}
