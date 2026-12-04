import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./birds.css";
import { CrayonDefs, ViewportHeight } from "../components/ui";

export const metadata: Metadata = {
  title: "IELTS Words",
  description: "My IELTS vocab, with Australian birds",
  appleWebApp: { capable: true, title: "IELTS Words", statusBarStyle: "default" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  interactiveWidget: "overlays-content",
  themeColor: "#F4EDE4",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800;9..144,900&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <CrayonDefs />
        <ViewportHeight />
        {children}
      </body>
    </html>
  );
}
