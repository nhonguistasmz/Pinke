import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from "@/firebase";
import { ConversationProvider } from "@/lib/conversation-provider";
import { cn } from "@/lib/utils";
import ClientLayout from "./client-layout";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: 'Pinke AI',
  description: 'Uma assistente de IA amigável e casual.',
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
         <meta name="application-name" content="Pinke AI" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Pinke AI" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-config" content="/logo.svg" />
        <meta name="msapplication-TileColor" content="#262626" />
        <meta name="msapplication-tap-highlight" content="no" />
        <meta name="theme-color" content="#a855f7" />
      </head>
      <body className={cn("font-body antialiased", inter.variable)}>
        <FirebaseClientProvider>
          <ConversationProvider>
            <ClientLayout>{children}</ClientLayout>
          </ConversationProvider>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
