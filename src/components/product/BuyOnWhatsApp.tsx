"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types";
import { BUSINESS } from "@/lib/business";
import { stockForSize } from "@/lib/sizes";
import { buildWhatsAppOrderMessage, whatsappOrderUrl } from "@/lib/whatsapp-order";

/** Ícono de WhatsApp (mismo trazo del botón flotante). */
export function WhatsAppGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

/** Tallas que se pueden pedir: solo las que tienen unidades. Las agotadas no se ofrecen. */
export function availableSizes(product: Pick<Product, "sizes" | "variants" | "stock">): string[] {
  if (!product.sizes?.length) return [];
  return product.sizes.filter((s) => stockForSize(product, s) > 0);
}

/** Enlace de compra para una talla (o null si falta talla, número o stock). */
export function useWhatsAppHref(product: Product, size: string | undefined) {
  return useMemo(() => {
    const needsSize = !!product.sizes?.length;
    if (product.stock <= 0 || (needsSize && (!size || stockForSize(product, size) <= 0))) return null;
    const message = buildWhatsAppOrderMessage({ name: product.name, reference: product.sku ?? product.slug, size, priceCOP: product.priceCOP });
    return whatsappOrderUrl(BUSINESS.whatsapp, message);
  }, [product, size]);
}

/**
 * Compra por WhatsApp en la ficha del producto.
 * Abrir WhatsApp NO reserva ni descuenta inventario: la venta la confirma el administrador desde el panel.
 */
export function BuyOnWhatsApp({ product }: { product: Product }) {
  const sizes = availableSizes(product);
  const needsSize = !!product.sizes?.length;
  const single = sizes.length === 1;
  const [picked, setPicked] = useState<string | undefined>();
  const size = single ? sizes[0] : picked;
  const href = useWhatsAppHref(product, size);
  const soldOut = product.stock <= 0 || (needsSize && sizes.length === 0);
  const audience = product.gender === "hombre" ? "hombre" : product.gender === "mujer" ? "mujer" : null;

  return (
    <div className="space-y-5">
      {needsSize && !soldOut && (
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest">
            {single ? "Talla única disponible" : "Talla"}
            {audience && <span className="font-normal normal-case tracking-normal text-ink-soft"> · {audience}</span>}
          </p>
          {single ? (
            <p className="inline-flex min-h-11 items-center rounded-full border border-ink bg-ink px-5 text-xs font-semibold text-ivory">{sizes[0]}</p>
          ) : (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Seleccionar talla">
              {sizes.map((s) => (
                <button
                  type="button"
                  key={s}
                  role="radio"
                  aria-checked={picked === s}
                  onClick={() => setPicked(s)}
                  className={`min-h-11 min-w-12 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors ${picked === s ? "border-ink bg-ink text-ivory" : "border-ink/15 hover:border-gold"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-shine btn-relief-ink inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-ink px-6 py-4 text-sm font-semibold tracking-wide text-ivory transition-all duration-200 hover:-translate-y-px active:translate-y-px active:scale-[.985]"
        >
          <WhatsAppGlyph />
          Comprar por WhatsApp
        </a>
      ) : (
        <button type="button" disabled className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-full bg-ink/[.06] px-6 py-4 text-sm font-semibold text-ink/45">
          {soldOut ? "Agotado" : needsSize && !size ? "Elige una talla" : "WhatsApp no disponible"}
        </button>
      )}
      {!soldOut && !BUSINESS.whatsapp && (
        <p className="text-xs text-ink-soft">
          Escríbenos desde <Link href="/habla-con-7h" className="underline underline-offset-4 hover:text-gold">Habla con 7H</Link> y te ayudamos con la compra.
        </p>
      )}
      <p className="text-xs leading-6 text-ink-soft">
        Te abrimos WhatsApp con el producto, la referencia y la talla. Allí confirmamos la disponibilidad y acordamos contigo el pago y el envío. Abrir el chat no aparta la unidad: queda tuya cuando confirmamos la compra.
      </p>
    </div>
  );
}
