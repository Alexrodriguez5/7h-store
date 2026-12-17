import { unstable_cache } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sortSizes, totalStock } from "@/lib/sizes";
import { CATALOG_TTL_SECONDS, TAG_CATEGORIES, TAG_PRODUCTS } from "@/lib/cache";
import type { Category, Gender, Product, ProductInfo } from "@/types";

type Row = {
  id: string; slug: string; sku?: string | null; name: string; brand: string; description: string; priceCOP: number; compareAtPriceCOP: number | null; gender: string;
  isAccessory: boolean; images: string[]; sizes: string[]; stock: number; tags: string[]; featured: boolean; category: { slug: string };
  variants: { id: string; size: string; stock: number }[]; weightGrams?: number | null;
  createdAt?: Date | string; badges?: string[]; videoUrl?: string | null;
  model?: string | null; material?: string | null; color?: string | null; origin?: string | null; condition?: string | null; warranty?: string | null; features?: string[];
};

/** Ficha de información sin campos vacíos (lo que no está registrado no se muestra). */
function infoOf(p: Row): ProductInfo | undefined {
  const info: ProductInfo = {};
  for (const k of ["model", "material", "color", "origin", "condition", "warranty"] as const) {
    const v = p[k]?.trim();
    if (v) info[k] = v;
  }
  const features = (p.features ?? []).map((f) => f.trim()).filter(Boolean);
  if (features.length) info.features = features;
  return Object.keys(info).length ? info : undefined;
}

/** Con variantes, el stock y las tallas salen de ellas (las agotadas se envían con stock 0 para mostrarlas deshabilitadas). */
export function mapProduct(p: Row): Product {
  const hasVariants = p.variants.length > 0;
  const sizes = hasVariants ? sortSizes(p.variants.map((v) => v.size)) : p.sizes;
  return {
    id: p.id, slug: p.slug, sku: p.sku ?? undefined, name: p.name, brand: p.brand, description: p.description, priceCOP: p.priceCOP,
    compareAtPriceCOP: p.compareAtPriceCOP ?? undefined, category: p.category.slug, gender: p.gender.toLowerCase() as Gender,
    isAccessory: p.isAccessory, images: p.images, sizes: sizes.length ? sizes : undefined,
    variants: hasVariants ? sizes.map((s) => { const v = p.variants.find((x) => x.size === s)!; return { id: v.id, size: v.size, stock: v.stock }; }) : undefined,
    stock: totalStock(p.variants, p.stock), tags: p.tags, featured: p.featured, weightGrams: p.weightGrams ?? null,
    createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : undefined, badges: p.badges ?? [], info: infoOf(p), videoUrl: p.videoUrl ?? undefined,
  };
}

/** Solo los campos que usa la tienda (sin fechas ni datos internos). */
const select = {
  id: true, slug: true, sku: true, name: true, brand: true, description: true, priceCOP: true, compareAtPriceCOP: true, gender: true, isAccessory: true,
  images: true, sizes: true, stock: true, tags: true, featured: true, category: { select: { slug: true } }, variants: { select: { id: true, size: true, stock: true } }, weightGrams: true,
  createdAt: true, badges: true, videoUrl: true, model: true, material: true, color: true, origin: true, condition: true, warranty: true, features: true,
} satisfies Prisma.ProductSelect;

/** Visible en la tienda: producto activo dentro de una categoría activa. */
/** Visible en la tienda: activo, en categoría activa y que NO sea el producto privado de una oferta personalizada. */
const visible = { active: true, customOnly: false, category: { active: true } } satisfies Prisma.ProductWhereInput;

const cacheOpts = (...tags: string[]) => ({ tags, revalidate: CATALOG_TTL_SECONDS });

/**
 * Datos del catálogo con caché de Next: la base de datos solo se consulta cuando el admin cambia
 * algo, cuando un pedido reserva/libera stock (invalidación por etiqueta) o cada 5 minutos.
 */
export const getProducts = unstable_cache(
  async (): Promise<Product[]> => (await prisma.product.findMany({ where: visible, select, orderBy: { createdAt: "desc" } })).map(mapProduct),
  ["public:products:all"],
  cacheOpts(TAG_PRODUCTS),
);

export const getFeaturedProducts = unstable_cache(
  async (): Promise<Product[]> => (await prisma.product.findMany({ where: { ...visible, featured: true }, select, take: 8, orderBy: { createdAt: "desc" } })).map(mapProduct),
  ["public:products:featured"],
  cacheOpts(TAG_PRODUCTS),
);

/**
 * Ficha y relacionados salen de la lista completa ya cacheada (una sola clave, una sola consulta).
 * Antes cada producto y cada categoría tenía su propia clave: al vencer la caché, las precargas de enlaces
 * lanzaban una consulta por producto a la vez y saturaban el pool de conexiones (BUG-01).
 * Si el catálogo supera unos cientos de productos, conviene volver a consultas por producto con paginación.
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  return (await getProducts()).find((p) => p.slug === slug) ?? null;
}

export async function getProductsByCategory(category: string, excludeId?: string): Promise<Product[]> {
  return (await getProducts()).filter((p) => p.category === category && p.id !== excludeId).slice(0, 4);
}

/** Categorías visibles en la tienda (menú, pie de página, portada y filtros). */
export const getActiveCategories = unstable_cache(
  async (): Promise<Category[]> =>
    prisma.category.findMany({ where: { active: true }, select: { slug: true, label: true, imageUrl: true }, orderBy: [{ sortOrder: "asc" }, { label: "asc" }] }),
  ["public:categories:active"],
  cacheOpts(TAG_CATEGORIES),
);
