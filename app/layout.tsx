import "@fontsource-variable/outfit";
import "./globals.css";
import "./career.css";
export const metadata = {
  title: "SusuGuru · Becoming Her",
  description: "A private home for intentional growth.",
  manifest: "/manifest.webmanifest",
  other: { "apple-mobile-web-app-capable": "yes" },
  icons: { icon: "/icon-192.png", apple: "/icon-180.png" },
  appleWebApp: { capable: true, title: "SusuGuru", statusBarStyle: "default" },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8f6f0",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
