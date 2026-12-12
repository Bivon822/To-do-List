import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Tick", template: "%s · Tick" },
  description: "Simple to-do lists that stay in sync on every device.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f5f2",
};

// The app always launches in the light theme, whatever the system setting.
// Dark mode is only used if the user switched to it in this browser tab
// (kept in sessionStorage so it survives page changes and refreshes, but not a new launch).
// Runs before paint so a chosen dark theme is applied without a flash.
const themeScript = `(function(){try{localStorage.removeItem('theme');if(sessionStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
