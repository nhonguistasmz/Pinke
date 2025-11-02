import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from "@/firebase";
import { ConversationProvider } from "@/lib/conversation-provider";
import { cn } from "@/lib/utils";
import ClientLayout from "./client-layout"; // Import the new ClientLayout

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: 'Pinke AI',
  description: 'Uma assistente de IA amigável e casual.',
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
