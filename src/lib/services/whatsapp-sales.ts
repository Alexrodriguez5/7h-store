import type { Order, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { claimTransition, reserveStock } from "@/lib/stock";
import { newOrderCode } from "@/lib/services/orders";
import { ProductError } from "@/lib/services/admin-products";
import { expireOrder } from "@/lib/services/order-lifecycle";

const TX = { maxWait: 10_000, timeout: 15_000 };
const optText = (max: number) => z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : ""));

/**
 * Venta coordinada por WhatsApp que registra el administrador.
 * - "reserve": aparta la unidad (pedido pendiente de pago) durante `reserveHours`. Si vence, la unidad vuelve sola al inventario.
 * - "confirm": el pago ya se recibió; la venta queda pagada en el mismo paso.
 */
export const whatsappSaleInput = z.object({
  productId: z.string().trim().min(1, "Elige un producto"),
  size: z.string().trim().max(10).optional().nullable(),
  customerFullName: z.string().trim().min(3, "Escribe el nombre del cliente").max(120),
  customerPhone: z.string().trim().min(7, "Teléfono no válido").max(20).regex(/^[0-9 +()-]+$/, "Teléfono no válido"),
  customerEmail: z.string().trim().toLowerCase().max(160).email("Correo no válido").optional().or(z.literal("")).transform((v) => v ?? ""),
  documentType: optText(10),
  documentNumber: optText(20),
  department: optText(60),
  city: optText(60),
  address: optText(200),
  notes: optText(500),
  /** Precio acordado por unidad. Si no se indica, se usa el precio publicado. */
  unitPriceCOP: z.number().int().positive().max(100_000_000).optional().nullable(),
  shippingCOP: z.number().int().min(0).max(10_000_000).default(0),
  mode: z.enum(["reserve", "confirm"]),
  reserveHours: z.number().int().min(1).max(72).default(24),
});
export type WhatsAppSaleInput = z.input<typeof whatsappSaleInput>;

/** Vence las reservas y pedidos pendientes cuyo plazo ya pasó y devuelve su stock. Idempotente. */
export async function expireOverdueOrders(db: PrismaClient = prisma): Promise<number> {
  const overdue = await db.order.findMany({ where: { status: "PENDING_PAYMENT", expiresAt: { lt: new Date() } }, select: { id: true } });
  let n = 0;
  for (const { id } of overdue) if (await expireOrder(id, db)) n++;
  return n;
}

/**
 * Registra la venta y descuenta la unidad de forma ATÓMICA: si dos ventas (o una compra y una venta)
 * se cruzan sobre la última unidad, solo una pasa; la otra recibe «sin stock» y nada queda a medias.
 */
export async function createWhatsAppSale(raw: WhatsAppSaleInput, db: PrismaClient = prisma): Promise<Order> {
  const input = whatsappSaleInput.parse(raw);
  // Antes de apartar, se liberan reservas vencidas (el cron diario puede no haber pasado todavía).
  await expireOverdueOrders(db);
  return db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: input.productId }, include: { variants: true } });
    if (!product) throw new ProductError(404, "El producto no existe.");

    let variantId: string | null = null;
    let size: string | null = null;
    if (product.variants.length > 0) {
      const variant = product.variants.find((v) => v.size === (input.size ?? "").toUpperCase());
      if (!variant) throw new ProductError(400, "Elige una talla del producto.");
      variantId = variant.id;
      size = variant.size;
    }

    try {
      await reserveStock(tx, { productId: product.id, variantId, quantity: 1, name: product.name });
    } catch {
      throw new ProductError(409, `No queda stock de ${product.name}${size ? ` en talla ${size}` : ""}. Puede que ya se haya vendido o reservado.`);
    }

    const unit = input.unitPriceCOP ?? product.priceCOP;
    const total = unit + input.shippingCOP;
    const order = await tx.order.create({
      data: {
        publicCode: newOrderCode(),
        status: "PENDING_PAYMENT",
        paymentMethod: "WHATSAPP",
        customerFullName: input.customerFullName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        documentType: input.documentType,
        documentNumber: input.documentNumber,
        department: input.department,
        city: input.city,
        address: input.address,
        notes: ["Venta por WhatsApp", input.notes].filter(Boolean).join(" · "),
        subtotalCOP: unit,
        shippingCOP: input.shippingCOP,
        totalCOP: total,
        expiresAt: new Date(Date.now() + input.reserveHours * 3_600_000),
        items: { create: [{ productId: product.id, variantId, name: product.name, size, unitPriceCOP: unit, quantity: 1 }] },
      },
    });
    await tx.payment.create({ data: { orderId: order.id, provider: "whatsapp", status: input.mode === "confirm" ? "APPROVED" : "PENDING", amountCOP: total } });

    if (input.mode === "confirm") {
      const ok = await claimTransition(tx, order.id, "PENDING_PAYMENT", { status: "PAID" });
      if (!ok) throw new ProductError(409, "No se pudo confirmar la venta. Inténtalo de nuevo.");
      return tx.order.findUniqueOrThrow({ where: { id: order.id } });
    }
    return order;
  }, TX);
}
