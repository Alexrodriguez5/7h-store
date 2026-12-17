import Image from "next/image";
import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/guard";
import { listProductsAdmin } from "@/lib/services/admin-queries";
import { sortSizes } from "@/lib/sizes";
import { formatCOP } from "@/lib/format";
import { stockStatus } from "@/lib/badges";
import { ProductRowActions } from "@/components/admin/ProductRowActions";
import { Badge, EmptyRow, PageHeader, btnPrimary, tdCls, thCls } from "@/components/admin/ui";

export const metadata = { title: "Productos" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  await requireAdminPage();
  const [products, { guardado }] = await Promise.all([listProductsAdmin(), searchParams]);
  return (
    <>
      <PageHeader title="Productos" subtitle={`${products.length} producto(s) en total.`} action={<Link href="/admin/productos/nuevo" className={btnPrimary}>+ Nuevo producto</Link>} />
      {(() => {
        const flagged = products.filter((p) => p.active && p.issues.some((i) => i.level === "alta"));
        return flagged.length > 0 ? (
          <div role="status" className="mb-5 rounded-2xl border border-warning/40 bg-warning/5 p-4 text-sm">
            <p className="font-semibold">{flagged.length} producto(s) activos necesitan revisión antes de vender</p>
            <p className="mt-1 text-xs text-ink-soft">Descripciones genéricas, descuentos muy altos o precios fuera de lo normal en su categoría. Nada se cambió solo: revisa y corrige con la información real del proveedor.</p>
          </div>
        ) : null;
      })()}
      {guardado && <p role="status" className="mb-5 border border-success/40 bg-white p-3 text-sm text-success">«{guardado.slice(0, 120)}» se guardó. Los cambios ya se ven en la tienda.</p>}
      <div className="overflow-x-auto rounded-2xl border border-ink/[.07] bg-white shadow-soft">
        <table className="w-full min-w-[960px]">
          <thead className="border-b border-ink/10"><tr><th className={thCls}>Producto</th><th className={thCls}>Categoría</th><th className={thCls}>Precio</th><th className={thCls}>Stock</th><th className={thCls}>Estado</th><th className={thCls}>Acciones</th></tr></thead>
          <tbody className="divide-y divide-ink/10">
            {products.length === 0 && <EmptyRow cols={6}>Aún no hay productos. Crea el primero.</EmptyRow>}
            {products.map((p) => {
              const soldSizes = sortSizes(p.variants.filter((v) => v.stock === 0).map((v) => v.size));
              return (
                <tr key={p.id} className={p.active ? "" : "bg-ivory-200/40"}>
                  <td className={tdCls}>
                    <div className="flex items-center gap-3">
                      <div className="relative h-14 w-11 shrink-0 overflow-hidden bg-ivory-200">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="44px" className="object-cover" />}</div>
                      <div>
                        <p className="font-semibold">{p.name}</p><p className="text-[11px] text-ink-soft">{p.brand}{p.sku && ` · ${p.sku}`}{p.featured && " · Destacado"}</p>
                        {p.issues.length > 0 && (
                          <ul className="mt-1 max-w-sm space-y-0.5">
                            {p.issues.map((i) => <li key={i.text} className={`text-[11px] leading-4 ${i.level === "alta" ? "text-error" : "text-warning"}`}>⚠ {i.text}</li>)}
                          </ul>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className={tdCls}>{p.category.label}</td>
                  <td className={tdCls}>{formatCOP(p.priceCOP)}</td>
                  <td className={tdCls}>
                    {(() => {
                      const st = stockStatus(p.totalStock);
                      return st === "AGOTADO" ? <Badge tone="error">Agotado</Badge>
                        : st === "ULTIMA_UNIDAD" ? <><span className="font-semibold">1</span> <Badge tone="warning">Última unidad</Badge></>
                        : <><span className="font-semibold">{p.totalStock}</span> <Badge tone="success">Disponible</Badge></>;
                    })()}
                    {p.variants.length > 0 && <p className="mt-1 text-[11px] text-ink-soft">{p.variants.length} tallas{soldSizes.length > 0 && ` · agotadas: ${soldSizes.join(", ")}`}</p>}
                  </td>
                  <td className={tdCls}><Badge tone={p.active ? "success" : "neutral"}>{p.active ? "Activo" : "Inactivo"}</Badge></td>
                  <td className={tdCls}><ProductRowActions id={p.id} slug={p.slug} name={p.name} active={p.active} />
                    {p.totalStock > 0 && <Link href={`/admin/pedidos/venta-whatsapp?producto=${p.id}`} className="mt-2 block text-[11px] font-semibold text-gold-deep underline">Registrar venta</Link>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
