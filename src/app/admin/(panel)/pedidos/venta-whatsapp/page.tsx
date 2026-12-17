import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/guard";
import { prisma } from "@/lib/prisma";
import { PageHeader, btnGhost } from "@/components/admin/ui";
import { WhatsAppSaleForm, type SaleProductOption } from "@/components/admin/WhatsAppSaleForm";
import { expireOverdueOrders } from "@/lib/services/whatsapp-sales";

export const metadata = { title: "Venta por WhatsApp" };

export default async function WhatsAppSalePage({ searchParams }: { searchParams: Promise<{ producto?: string }> }) {
  await requireAdminPage();
  await expireOverdueOrders().catch(() => 0);
  const { producto } = await searchParams;
  const rows = await prisma.product.findMany({
    where: { customOnly: false },
    select: { id: true, name: true, brand: true, sku: true, priceCOP: true, stock: true, active: true, variants: { select: { size: true, stock: true }, orderBy: { size: "asc" } } },
    orderBy: [{ active: "desc" }, { createdAt: "desc" }],
  });
  const products: SaleProductOption[] = rows
    .map((p) => {
      const sizes = p.variants.filter((v) => v.stock > 0).map((v) => v.size);
      const available = p.variants.length ? p.variants.reduce((n, v) => n + v.stock, 0) : p.stock;
      return { id: p.id, label: `${p.brand} · ${p.name}${p.sku ? ` (${p.sku})` : ""}${p.active ? "" : " · borrador"}`, priceCOP: p.priceCOP, sizes, hasSizes: p.variants.length > 0, available };
    })
    .filter((p) => p.available > 0);

  return (
    <>
      <PageHeader
        title="Venta por WhatsApp"
        subtitle="Registra la compra que coordinaste por chat. La unidad se descuenta del inventario al guardar."
        action={<Link href="/admin/pedidos" className={btnGhost}>Volver a pedidos</Link>}
      />
      <WhatsAppSaleForm products={products} initialProductId={producto} />
    </>
  );
}
