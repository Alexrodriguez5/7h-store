"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { adminFetch } from "./api";
import { Card, btnPrimary, inputCls, labelCls } from "./ui";
import { formatCOP } from "@/lib/format";

export interface SaleProductOption { id: string; label: string; priceCOP: number; sizes: string[]; hasSizes: boolean; available: number }

const digits = (v: string) => v.replace(/\D/g, "");

/**
 * Registro de una venta coordinada por WhatsApp.
 * «Reservar» aparta la unidad mientras el cliente paga (vence sola); «Venta pagada» la confirma de una vez.
 * En ambos casos el stock se descuenta en el servidor de forma atómica: nunca se vende dos veces la misma unidad.
 */
export function WhatsAppSaleForm({ products, initialProductId }: { products: SaleProductOption[]; initialProductId?: string }) {
  const router = useRouter();
  const [productId, setProductId] = useState(products.some((p) => p.id === initialProductId) ? initialProductId! : products[0]?.id ?? "");
  const product = useMemo(() => products.find((p) => p.id === productId), [products, productId]);
  const [size, setSize] = useState("");
  const [mode, setMode] = useState<"reserve" | "confirm">("reserve");
  const [hours, setHours] = useState("24");
  const [price, setPrice] = useState("");
  const [shipping, setShipping] = useState("0");
  const [f, setF] = useState({ customerFullName: "", customerPhone: "", customerEmail: "", city: "", department: "", address: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const chosenSize = product?.hasSizes ? (product.sizes.length === 1 ? product.sizes[0] : size) : "";
  const unit = price ? Number(price) : product?.priceCOP ?? 0;
  const total = unit + (Number(shipping) || 0);

  if (products.length === 0) {
    return <Card><p className="text-sm text-ink-soft">No hay productos con unidades disponibles para vender.</p></Card>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const what = mode === "confirm" ? "Registrar la venta como PAGADA" : `Reservar la unidad por ${hours} h`;
    if (!window.confirm(`${what}: ${product.label}${chosenSize ? `, talla ${chosenSize}` : ""}, total ${formatCOP(total)}. La unidad se descuenta del inventario.`)) return;
    setBusy(true);
    setMsg(undefined);
    const r = await adminFetch<{ id: string; publicCode: string }>("/api/admin/orders", "POST", {
      productId: product.id,
      size: chosenSize || null,
      ...f,
      unitPriceCOP: price ? Number(price) : null,
      shippingCOP: Number(shipping) || 0,
      mode,
      reserveHours: Number(hours) || 24,
    });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? "No se pudo registrar la venta." });
    router.push(`/admin/pedidos/${r.data.id}`);
  };

  const field = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`wa-${k}`} className={labelCls}>{label}</label>
      <input id={`wa-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={inputCls} {...props} />
    </div>
  );

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        <Card title="Producto">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="wa-product" className={labelCls}>Producto</label>
              <select id="wa-product" value={productId} onChange={(e) => { setProductId(e.target.value); setSize(""); setPrice(""); }} className={inputCls}>
                {products.map((p) => <option key={p.id} value={p.id}>{p.label} — {p.available} disp.</option>)}
              </select>
            </div>
            {product?.hasSizes && (
              <div>
                <label htmlFor="wa-size" className={labelCls}>Talla</label>
                {product.sizes.length === 1 ? (
                  <p id="wa-size" className="rounded-lg border border-ink/15 bg-ivory-200/40 px-3 py-2.5 text-sm">{product.sizes[0]} (única disponible)</p>
                ) : (
                  <select id="wa-size" required value={size} onChange={(e) => setSize(e.target.value)} className={inputCls}>
                    <option value="">Elige la talla</option>
                    {product.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                )}
              </div>
            )}
            <div>
              <label htmlFor="wa-price" className={labelCls}>Precio acordado (COP)</label>
              <input id="wa-price" inputMode="numeric" placeholder={product ? String(product.priceCOP) : ""} value={price} onChange={(e) => setPrice(digits(e.target.value))} className={inputCls} />
              <p className="mt-1 text-[11px] text-ink-soft">Vacío = precio publicado ({product ? formatCOP(product.priceCOP) : "—"}).</p>
            </div>
            <div>
              <label htmlFor="wa-ship" className={labelCls}>Envío cobrado (COP)</label>
              <input id="wa-ship" inputMode="numeric" value={shipping} onChange={(e) => setShipping(digits(e.target.value))} className={inputCls} />
            </div>
          </div>
        </Card>
        <Card title="Cliente">
          <div className="grid gap-4 sm:grid-cols-2">
            {field("customerFullName", "Nombre", { required: true, minLength: 3 })}
            {field("customerPhone", "WhatsApp / teléfono", { required: true, inputMode: "tel" })}
            {field("customerEmail", "Correo (opcional: recibe avisos del pedido)", { type: "email" })}
            {field("city", "Ciudad")}
            {field("department", "Departamento")}
            {field("address", "Dirección de entrega")}
            <div className="sm:col-span-2">{field("notes", "Notas (opcional)")}</div>
          </div>
        </Card>
      </div>
      <div className="space-y-6">
        <Card title="Estado de la venta">
          <fieldset className="space-y-3">
            <legend className="sr-only">Estado</legend>
            <label className="flex cursor-pointer gap-3 rounded-xl border border-ink/12 p-3 text-sm has-[:checked]:border-gold">
              <input type="radio" name="mode" checked={mode === "reserve"} onChange={() => setMode("reserve")} className="mt-1 accent-gold" />
              <span><strong className="block">Reservar mientras paga</strong><span className="text-xs text-ink-soft">Aparta la unidad. Si no confirmas el pago antes del plazo, vuelve sola al inventario.</span></span>
            </label>
            {mode === "reserve" && (
              <div className="pl-7">
                <label htmlFor="wa-hours" className={labelCls}>Plazo de la reserva (horas, 1 a 72)</label>
                <input id="wa-hours" inputMode="numeric" value={hours} onChange={(e) => setHours(digits(e.target.value).slice(0, 2))} className={inputCls} />
              </div>
            )}
            <label className="flex cursor-pointer gap-3 rounded-xl border border-ink/12 p-3 text-sm has-[:checked]:border-gold">
              <input type="radio" name="mode" checked={mode === "confirm"} onChange={() => setMode("confirm")} className="mt-1 accent-gold" />
              <span><strong className="block">Venta pagada</strong><span className="text-xs text-ink-soft">Ya recibiste el dinero. La venta queda confirmada y la unidad, vendida.</span></span>
            </label>
          </fieldset>
          <dl className="mt-5 space-y-1 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">Producto</dt><dd className="tabular-nums">{formatCOP(unit)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-soft">Envío</dt><dd className="tabular-nums">{formatCOP(Number(shipping) || 0)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatCOP(total)}</dd></div>
          </dl>
          <button type="submit" disabled={busy || !product || (product.hasSizes && !chosenSize)} className={`${btnPrimary} mt-5 w-full`}>
            {busy ? "Guardando…" : mode === "confirm" ? "Registrar venta pagada" : "Reservar unidad"}
          </button>
          {msg && <p role="alert" className={`mt-3 text-sm ${msg.ok ? "text-success" : "text-error"}`}>{msg.text}</p>}
        </Card>
      </div>
    </form>
  );
}
