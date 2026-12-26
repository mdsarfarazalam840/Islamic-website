import type { Metadata } from "next"
import { Inter, Playfair_Display, Noto_Naskh_Arabic } from "next/font/google"
import { Navbar } from "@/components/layout/Navbar"
import { ErrorBoundary } from "@/components/shared/ErrorBoundary"
import { Footer } from "@/components/layout/Footer"
import { MobileNav } from "@/components/layout/MobileNav"
import { Providers } from "@/components/providers"
import { serializeJsonLd } from "@/lib/utils/seo"
import { siteConfig } from "@/config/site"
import "./globals.css"

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
})

const playfair = Playfair_Display({
  variable: "--font-display",
  subsets: ["latin"],
})

const notoNaskhArabic = Noto_Naskh_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
})

// Next emits metadata icon hrefs verbatim (no basePath prefix), so under the
// GitHub Pages project site these must be prefixed by hand — otherwise every
// icon 404s.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() ?? ""

const icon = (file: string) => `${basePath}/images/icons/${file}`

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Noor — Quran & Hadith",
  description:
    "Read the Holy Quran with translations in English, Hindi, and Urdu. Explore authentic Hadith collections and Islamic video library.",
  icons: {
    icon: [
      { url: icon("favicon.svg"), type: "image/svg+xml" },
      { url: icon("favicon-32.png"), sizes: "32x32", type: "image/png" },
      { url: icon("icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: icon("icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    // iOS ignores SVG and manifest icons when adding to the home screen; it
    // wants a 180x180 PNG at this name.
    apple: [{ url: icon("apple-touch-icon.png"), sizes: "180x180", type: "image/png" }],
  },
  // Every route canonicalises to itself, so the Pages mirror and any
  // query-string variants collapse onto one URL per page.
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    url: siteConfig.url,
    images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: "Noor — Quran & Hadith" }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Noor — Quran & Hadith",
    url: siteConfig.url,
    description:
      "Read the Holy Quran with translations in English, Hindi, and Urdu. Explore authentic Hadith collections and Islamic video library.",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  }

  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} ${notoNaskhArabic.variable}`}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <head>
        <link rel="manifest" href={basePath + "/manifest.json"} />
        <meta name="theme-color" content="#0a1628" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#f0ede5" media="(prefers-color-scheme: light)" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Noor" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      </head>
      <body className="min-h-dvh flex flex-col bg-background text-foreground antialiased" suppressHydrationWarning>
        <Providers>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-secondary focus:text-background focus:rounded-lg focus:font-medium focus:outline-none"
          >
            Skip to main content
          </a>
          <Navbar />
          <ErrorBoundary>
            {/* Nav clearance lives on the Footer, which is what actually ends
                the page — see Footer.tsx. */}
            <main id="main-content" className="flex-1 pt-16" role="main">
              {children}
            </main>
          </ErrorBoundary>
          <Footer />
          <MobileNav />
        </Providers>
      </body>
    </html>
  )
}
