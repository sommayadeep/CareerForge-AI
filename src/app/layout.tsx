import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./welcome.css";
import "./workspace.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = "https://roleyukti.vercel.app/";
const creator = { "@type": "Person", name: "Sommayadeep Saha", url: "https://github.com/sommayadeep" };
const title = "RoleYukti | Resume Builder and Job Match Tracker";
const description = "RoleYukti is a resume builder and job tracker by Sommayadeep Saha. Match your skills and GitHub projects to a job and create a one-page PDF or LaTeX resume.";
const verification = process.env.GOOGLE_SITE_VERIFICATION?.trim() ||
  "9r3lsabW2R3u6aUISt6EyyI_C3rinfnyXILZJHxF5mw";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  authors: [{ name: creator.name, url: creator.url }],
  creator: creator.name,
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
            creator,
            about: {
              "@type": "WebApplication",
              name: "RoleYukti",
              url: siteUrl,
              creator,
              applicationCategory: "BusinessApplication",
              description,
            },
          }) }}
        />
        {children}
      </body>
    </html>
  );
}
