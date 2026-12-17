import type { Metadata, Viewport } from "next";
import { BUSINESS } from "@/lib/business";
import { jsonLdScript, siteUrl } from "@/lib/seo";
import localFont from "next/font/local";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { isOnlineCheckout } from "@/lib/sales-mode";
import { AuraWidget } from "@/components/aura/AuraWidget";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { CartProvider } from "@/components/ui/CartProvider";
import { PublicOnly } from "@/components/layout/PublicOnly";
import { getActiveCategories } from "@/services/products";
import type { Category } from "@/types";
import { Suspense } from "react";
import "./globals.css";

/**
 * Todas las páginas se renderizan en cada visita (nunca quedan "congeladas" desde el build),
 * pero los datos del catálogo salen de la caché de Next y solo se consultan a la base de datos
 * cuando el admin cambia algo o cambia el stock (ver lib/cache.ts).
 */
export const dynamic = "force-dynamic";
/**
 * Sistema tipográfico 7H (alojado en la tienda, licencia OFL; no depende de Google en el build):
 * - Newsreader (variable 200 a 800): titulares y frases editoriales. Serifa de lectura con carácter
 *   de revista, sin cursivas decorativas ni degradados.
 * - Manrope (variable 300 a 800): navegación, precios, botones y formularios.
 * Solo se descargan 2 archivos woff2 (~58 kB + ~50 kB) y se precargan.
 */
const display = localFont({ src: "./fonts/newsreader-normal-200-800.woff2", weight: "200 800", variable: "--font-newsreader", display: "swap", adjustFontFallback: "Times New Roman" });
const sans = localFont({ src: "./fonts/manrope-normal-300-800.woff2", weight: "300 800", variable: "--font-manrope", display: "swap" });
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "7H STORE — Calidad. Estilo. Confianza.", template: "%s | 7H STORE" },
  // Descripción que Google muestra en el resultado (≈150 caracteres): qué es la tienda, en una frase.
  description:
    "Moda, calzado, accesorios y tecnología originales de Estados Unidos. Precios finales en pesos, pagos seguros y envío con guía a toda Colombia.",
  applicationName: "7H STORE",
  keywords: ["productos importados", "productos originales de EE.UU.", "tienda online Colombia", "7H STORE", "tenis originales", "relojes", "tecnología"],
  openGraph: {
    title: "7H STORE — Calidad. Estilo. Confianza.",
    description: "Moda, calzado, accesorios y tecnología originales de Estados Unidos. Precios finales en pesos, pagos seguros y envío con guía a toda Colombia.",
    type: "website",
    locale: "es_CO",
    siteName: "7H STORE",
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "7H STORE", description: "Calidad. Estilo. Confianza." },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#0A0A0A", width: "device-width", initialScale: 1 };
async function loadCategories(): Promise<Category[]> {
  try {
    return await getActiveCategories();
  } catch (e) {
    // Si la base de datos no responde, la tienda sigue mostrándose (sin menú de categorías).
    console.error(
      "[layout] no se pudieron cargar las categorías:",
      e instanceof Error ? e.message : e,
    );
    return [];
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const categories = await loadCategories();
  return (
    <html lang="es-CO" className={`${display.variable} ${sans.variable}`}>
      {/* Extensiones del navegador (p. ej. Monica, Grammarly) agregan atributos al <body>; se ignora esa diferencia. */}
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScript([
              { "@context": "https://schema.org", "@type": "Organization", name: "7H STORE", url: siteUrl(), // Google exige un logo en PNG/JPG (no SVG) de al menos 112 px.
              logo: `${siteUrl()}/logo-512.png`, slogan: BUSINESS.slogan, sameAs: [BUSINESS.instagram.url] },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: "7H STORE",
                url: siteUrl(),
                inLanguage: "es-CO",
                potentialAction: { "@type": "SearchAction", target: `${siteUrl()}/catalogo?q={search_term_string}`, "query-input": "required name=search_term_string" },
              },
            ]),
          }}
        />
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-gold focus:px-4 focus:py-3 focus:text-ink"
        >
          Saltar al contenido
        </a>
        <CartProvider>
          <PublicOnly>
            <Suspense fallback={<div className="h-[92px] bg-ink" aria-hidden="true" />}>
              <Header categories={categories} />
            </Suspense>
          </PublicOnly>
          {children}
          <PublicOnly>
            <Footer categories={categories} />
            {isOnlineCheckout() && <CartDrawer />}
            <AuraWidget />
          </PublicOnly>
        </CartProvider>
      </body>
    </html>
  );
}
