import type { ProductFormInput } from "@/lib/schemas/admin";

/**
 * Lote de lanzamiento (diciembre 2026): 5 pares, 1 unidad de cada uno, en una sola talla US.
 *
 * Reglas con que se armó (no cambiar sin datos nuevos):
 * - La talla es la original de la etiqueta (US). No se agregan equivalencias que no estén verificadas.
 * - Solo se afirma lo que se ve en las fotos o está en la página oficial del fabricante.
 *   No se afirman materiales, garantía, autenticidad ni comodidad sin comprobante.
 * - Sin precio anterior tachado: 7H STORE nunca vendió estos productos a otro precio (Ley 1480 de 2011, arts. 29 y 30).
 * - Precio PRELIMINAR del estudio de mercado, pendiente de que el dueño cargue sus costos y lo apruebe.
 *   Por eso se cargan INACTIVOS (borrador): no se ven en la tienda hasta que alguien los active desde el panel.
 */
export interface LaunchProduct extends ProductFormInput {
  slug: string;
  sku: string;
  /** Rango recomendado en el estudio de mercado (COP). El precio cargado es preliminar. */
  rangoRecomendadoCOP: [number, number];
}

const img = (slug: string, n: number) => Array.from({ length: n }, (_, i) => `/productos/${slug}/${String(i + 1).padStart(2, "0")}.webp`);

const UNICA = "Unidad única: cuando se vende, se agota.";

export const LOTE_WHATSAPP_2026_12: LaunchProduct[] = [
  {
    slug: "nautica-slide-camuflado-hombre-us-9",
    sku: "7H-NAU-SLIDE-H09",
    name: "Nautica sandalia slide camuflada hombre",
    brand: "Nautica",
    description:
      "Sandalia tipo slide de Nautica para hombre, con estampado camuflado en tonos gris y negro, según las fotos. Talla disponible: US 9 (talla original de la etiqueta). " +
      UNICA,
    priceCOP: 129_900,
    rangoRecomendadoCOP: [109_900, 139_900],
    compareAtPriceCOP: null,
    category: "calzado",
    gender: "HOMBRE",
    images: img("nautica-slide-camuflado-hombre-us-9", 3),
    tags: ["nautica", "sandalia", "slide", "hombre", "camuflado"],
    variants: [{ size: "US 9", stock: 1 }],
    color: "Camuflado gris y negro",
    active: false,
  },
  {
    slug: "adidas-nmd-r1-hombre-us-9-5",
    sku: "7H-ADI-NMDR1-H095",
    name: "adidas NMD_R1 hombre",
    brand: "adidas",
    description:
      "Tenis adidas NMD_R1 para hombre (la referencia NMD R1 se lee en el talón). Combinación de grises con detalles en verde claro, según las fotos. Talla disponible: US 9.5 (talla original de la etiqueta). " +
      UNICA,
    priceCOP: 369_900,
    rangoRecomendadoCOP: [349_900, 399_900],
    compareAtPriceCOP: null,
    category: "calzado",
    gender: "HOMBRE",
    images: img("adidas-nmd-r1-hombre-us-9-5", 5),
    tags: ["adidas", "nmd", "nmd r1", "tenis", "hombre", "originals"],
    variants: [{ size: "US 9.5", stock: 1 }],
    model: "NMD_R1",
    color: "Gris con detalles verde claro",
    active: false,
  },
  {
    slug: "reebok-zig-dynamica-5-hombre-us-8",
    sku: "7H-RBK-ZD5-H08",
    name: "Reebok Zig Dynamica 5 hombre",
    brand: "Reebok",
    description:
      "Tenis Reebok Zig Dynamica 5 para hombre en color beige, con la suela en zigzag característica de la línea Zig. Talla disponible: US 8 (talla original de la etiqueta). " +
      UNICA,
    priceCOP: 259_900,
    rangoRecomendadoCOP: [249_900, 279_900],
    compareAtPriceCOP: null,
    category: "calzado",
    gender: "HOMBRE",
    images: img("reebok-zig-dynamica-5-hombre-us-8", 5),
    tags: ["reebok", "zig dynamica", "zig dynamica 5", "tenis", "hombre"],
    variants: [{ size: "US 8", stock: 1 }],
    model: "Zig Dynamica 5",
    color: "Beige",
    active: false,
  },
  {
    slug: "puma-softride-symmetry-fuzion-mujer-us-8-5",
    sku: "7H-PUM-SRSF-M085",
    name: "PUMA Softride Symmetry Fuzion mujer",
    brand: "PUMA",
    description:
      "Tenis PUMA Softride Symmetry Fuzion para mujer, en blanco cálido con talón jaspeado, según las fotos. En el producto se leen las marcas SOFTRIDE y FUZIONFIT+. Talla disponible: US 8.5 (talla original de la etiqueta). " +
      UNICA,
    priceCOP: 249_900,
    rangoRecomendadoCOP: [239_900, 269_900],
    compareAtPriceCOP: null,
    category: "calzado",
    gender: "MUJER",
    images: img("puma-softride-symmetry-fuzion-mujer-us-8-5", 5),
    tags: ["puma", "softride", "symmetry", "fuzion", "tenis", "mujer"],
    variants: [{ size: "US 8.5", stock: 1 }],
    model: "Softride Symmetry Fuzion",
    color: "Blanco cálido con talón jaspeado",
    features: ["SOFTRIDE (marcado en el talón)", "FUZIONFIT+ (marcado en el lateral)"],
    active: false,
  },
  {
    slug: "reebok-zig-dynamica-5-mujer-us-9",
    sku: "7H-RBK-ZD5-M09",
    name: "Reebok Zig Dynamica 5 mujer",
    brand: "Reebok",
    description:
      "Tenis Reebok Zig Dynamica 5 para mujer en blanco hueso con detalles rosados, con la suela en zigzag característica de la línea Zig. Talla disponible: US 9 (talla original de la etiqueta). " +
      UNICA,
    priceCOP: 259_900,
    rangoRecomendadoCOP: [249_900, 279_900],
    compareAtPriceCOP: null,
    category: "calzado",
    gender: "MUJER",
    images: img("reebok-zig-dynamica-5-mujer-us-9", 5),
    tags: ["reebok", "zig dynamica", "zig dynamica 5", "tenis", "mujer"],
    variants: [{ size: "US 9", stock: 1 }],
    model: "Zig Dynamica 5",
    color: "Blanco hueso con detalles rosados",
    active: false,
  },
];
