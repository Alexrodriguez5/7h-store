import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/guard";
import { handleError, parseBody } from "@/lib/admin/http";
import { audit } from "@/lib/admin/audit";
import { invalidateProducts } from "@/lib/cache";
import { notifyCustomer } from "@/lib/order-emails";
import { createWhatsAppSale, whatsappSaleInput } from "@/lib/services/whatsapp-sales";

/** POST /api/admin/orders — registra una venta coordinada por WhatsApp (reserva o venta confirmada). */
export async function POST(req: Request) {
  const { ctx, error } = await requireAdmin(req);
  if (error) return error;
  const body = await parseBody(req, whatsappSaleInput);
  if ("error" in body) return body.error;
  try {
    const order = await createWhatsAppSale(body.data);
    invalidateProducts(); // el stock visible cambió
    notifyCustomer(order.status === "PAID" ? "paid" : "created", { id: order.id });
    await audit({
      adminId: ctx.admin.id, actorEmail: ctx.admin.email, entityType: "order", entityId: order.id, ip: ctx.ip,
      action: order.status === "PAID" ? "order.whatsapp_sale_confirmed" : "order.whatsapp_reserved",
      details: { publicCode: order.publicCode, totalCOP: order.totalCOP, productId: body.data.productId, size: body.data.size ?? null, expiresAt: order.expiresAt.toISOString() },
    });
    return NextResponse.json({ ok: true, id: order.id, publicCode: order.publicCode, status: order.status }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
