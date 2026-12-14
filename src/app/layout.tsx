import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { NavProgress } from "./nav-progress";

export const metadata: Metadata = {
  // Each page sets a short title from its nav label, so browser tabs can be told apart during a demo (L9).
  title: { default: "Plant Load Radar", template: "%s · Plant Load Radar" },
  description:
    "Demo: who gets the plant's capacity when there isn't enough, decided by the ringgit at stake.",
};

// D-32: apply the saved theme before first paint, so a light-mode visitor never sees a dark flash. Dark is the default.
const THEME_SCRIPT = `try{var d=document.documentElement;if(localStorage.getItem("plr.theme")==="light")d.dataset.theme="light";if(localStorage.getItem("plr.view")==="all")d.dataset.view="all"}catch(e){}`;

// System font stack on purpose: no build-time font download, so the demo builds offline.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
