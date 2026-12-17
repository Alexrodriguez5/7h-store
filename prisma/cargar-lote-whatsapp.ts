/**
 * Carga los 5 productos del lote de lanzamiento por WhatsApp (diciembre 2026).
 *
 *   npm run lote:whatsapp              ← simulación: valida y muestra qué haría (no escribe)
 *   npm run lote:whatsapp -- --aplicar ← crea los que falten
 *
 * Seguro de repetir: un producto que ya existe (mismo slug o SKU) se OMITE y nunca se modifica,
 * así no se pisa el stock de una venta ni un precio que ya ajustaste en el panel.
 * Quedan INACTIVOS: revisa el precio en /admin/productos y actívalos cuando lo apruebes.
 * Requiere haber corrido antes docs/MIGRACION-VENTA-WHATSAPP.sql (columna sku y método WHATSAPP).
 */
import { PrismaClient } from "@prisma/client";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { productInput, type ProductInput } from "../src/lib/schemas/admin";
import { createProduct } from "../src/lib/services/admin-products";
import { LOTE_WHATSAPP_2026_12 } from "../src/content/lanzamientos/lote-whatsapp-2026-12";

const prisma = new PrismaClient();
const apply = process.argv.includes("--aplicar");

/** Valida el lote con las MISMAS reglas del formulario del panel y comprueba que las fotos existan. */
function validateLote(root = process.cwd()): ProductInput[] {
  return LOTE_WHATSAPP_2026_12.map((entry) => {
    const p: Record<string, unknown> & { slug: string } = { ...entry };
    delete p.rangoRecomendadoCOP;
    const r = productInput.safeParse(p);
    if (!r.success) throw new Error(`${p.slug}: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
    for (const src of r.data.images) {
      if (src.startsWith("/") && !existsSync(join(root, "public", src))) throw new Error(`${p.slug}: falta la imagen public${src}`);
    }
    return r.data;
  });
}

async function main() {
  const parsed = validateLote();
  let created = 0;
  for (const data of parsed) {
    const exists = await prisma.product.findFirst({
      where: { OR: [{ slug: data.slug! }, ...(data.sku ? [{ sku: data.sku }] : [])] },
      select: { id: true },
    });
    if (exists) {
      console.log(`= ${data.slug}: ya existe, se omite (no se modifica).`);
      continue;
    }
    const resumen = `${data.sku} · ${data.variants.map((v) => `${v.size} x${v.stock}`).join(", ")} · ${data.priceCOP} COP (preliminar) · inactivo`;
    if (!apply) {
      console.log(`+ ${data.slug}: se crearía · ${resumen}`);
      continue;
    }
    await createProduct(data, prisma);
    created++;
    console.log(`+ ${data.slug}: creado · ${resumen}`);
  }
  console.log(apply ? `Listo: ${created} producto(s) creados.` : "Simulación: no se escribió nada. Agrega --aplicar para crear.");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
