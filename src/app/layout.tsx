export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "@/providers/LanguageProvider";
import { UserProvider } from "@/providers/UserProvider";
import { Analytics } from "@vercel/analytics/react";
import HelmetWrapper from "@/components/HelmetWrapper";

export const metadata: Metadata = {
  title: "JLPT Mock",
  description: "JLPT Mock Test Platform",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <LanguageProvider>
          <HelmetWrapper>
            <UserProvider>{children}</UserProvider>
          </HelmetWrapper>
        </LanguageProvider>
        <Analytics />
      </body>
    </html>
  );
}
