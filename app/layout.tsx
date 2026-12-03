import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { ServiceWorkerRegistrar } from "@/components/layout/ServiceWorkerRegistrar";

export const metadata: Metadata = {
  title: "LocalPDF — Your Files. Your Device. Your Privacy.",
  description:
    "Aplikasi web gratis dan open-source untuk mengompres, menggabungkan, dan memisahkan PDF langsung di browser tanpa unggah ke server.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased">
        <ServiceWorkerRegistrar />
        <Navbar />
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}