import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = "https://roleyukti.vercel.app/";
const title = "RoleYukti | Resume Builder and Job Match Tracker";
const description = "Compare job descriptions with your skills and GitHub projects, build tailored one-page PDF resumes, and track applications in RoleYukti.";
const verification = process.env.GOOGLE_SITE_VERIFICATION?.trim() ||
  "9r3lsabW2R3u6aUISt6EyyI_C3rinfnyXILZJHxF5mw";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: "RoleYukti",
  alternates: { canonical: siteUrl },
  verification: { google: verification },
  openGraph: {
    type: "website",
    siteName: "RoleYukti",
    url: siteUrl,
    title,
    description,
    images: [{ url: "/roleyukti-logo.png", alt: "RoleYukti" }],
  },
  icons: { icon: "/roleyukti-symbol.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "RoleYukti",
            url: siteUrl,
            description,
          }) }}
        />
        {children}
      </body>
    </html>
  );
}
