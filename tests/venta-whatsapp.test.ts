import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildWhatsAppOrderMessage, whatsappOrderUrl } from "@/lib/whatsapp-order";
import { isOnlineCheckout, isWhatsAppSales, salesMode } from "@/lib/sales-mode";
import { createWhatsAppSale, expireOverdueOrders } from "@/lib/services/whatsapp-sales";
import { changeOrderStatus, confirmManualPayment } from "@/lib/services/order-lifecycle";
import { productBadges, stockLabel, stockStatus } from "@/lib/badges";
import { isValidSize, normalizeSize } from "@/lib/sizes";
import { productInput } from "@/lib/schemas/admin";
import { createProduct } from "@/lib/services/admin-products";
import { LOTE_WHATSAPP_2026_12 } from "@/content/lanzamientos/lote-whatsapp-2026-12";
import { formatCOP } from "@/lib/format";
import { createFakeDb } from "./helpers/fake-db";

describe("mensaje de WhatsApp", () => {
  it("usa exactamente el texto acordado", () => {
    const msg = buildWhatsAppOrderMessage({ name: "adidas NMD_R1 hombre", reference: "7H-ADI-NMDR1-H095", size: "US 9.5", priceCOP: 369_900 });
    expect(msg).toBe(
      "¡Hola! Estoy interesado en comprar este producto de 7H STORE.\n\n" +
        "Producto: adidas NMD_R1 hombre\n" +
        "Referencia: 7H-ADI-NMDR1-H095\n" +
        "Talla: US 9.5\n" +
        `Precio publicado: ${formatCOP(369_900)}\n\n` +
        "¿Me pueden confirmar disponibilidad y explicarme cómo realizar la compra?",
    );
  });
  it("codifica el enlace de forma segura y usa solo los dígitos del número configurado", () => {
    const url = whatsappOrderUrl("+57 300 000 0000", "Talla: US 9.5 & más?\n¡Hola!")!;
    expect(url.startsWith("https://wa.me/573000000000?text=")).toBe(true);
    const text = new URL(url).searchParams.get("text");
    expect(text).toBe("Talla: US 9.5 & más?\n¡Hola!");
    expect(url).not.toMatch(/[\s&]text=.*&/);
  });
  it("sin número válido no arma enlace (no se inventa uno)", () => {
    expect(whatsappOrderUrl(null, "x")).toBeNull();
    expect(whatsappOrderUrl("123", "x")).toBeNull();
  });
});

describe("modo de venta", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("por defecto la tienda vende por WhatsApp", () => {
    vi.stubEnv("NEXT_PUBLIC_SALES_MODE", "");
    expect(salesMode()).toBe("whatsapp");
    expect(isWhatsAppSales()).toBe(true);
    expect(isOnlineCheckout()).toBe(false);
  });
  it("NEXT_PUBLIC_SALES_MODE=online restaura el checkout anterior", () => {
    vi.stubEnv("NEXT_PUBLIC_SALES_MODE", "online");
    expect(isOnlineCheckout()).toBe(true);
  });
  it("POST /api/orders responde 410 en modo WhatsApp sin crear pedidos ni enlaces de pago", async () => {
    vi.stubEnv("NEXT_PUBLIC_SALES_MODE", "whatsapp");
    const { POST } = await import("@/app/api/orders/route");
    const res = await POST(new Request("http://localhost/api/orders", { method: "POST", body: "{}" }));
    expect(res.status).toBe(410);
    expect(JSON.stringify(await res.json())).toMatch(/WhatsApp/);
  });
});

describe("tallas US e inventario", () => {
  it("acepta tallas US con medio punto y las normaliza", () => {
    expect(normalizeSize("us9.5")).toBe("US 9.5");
    expect(isValidSize("calzado", "US 9.5")).toBe(true);
    expect(isValidSize("calzado", "US 8")).toBe(true);
    expect(isValidSize("calzado", "US 9.7")).toBe(false);
  });
  it("indicador Disponible / Última unidad / Agotado", () => {
    expect(stockStatus(0)).toBe("AGOTADO");
    expect(stockStatus(1)).toBe("ULTIMA_UNIDAD");
    expect(stockLabel(1)).toBe("Última unidad");
    expect(stockLabel(0)).toBe("Agotado");
    expect(productBadges({ stock: 1, createdAt: new Date(0) } as never).map((b) => b.key)).toContain("ULTIMA");
  });
});

describe("venta registrada por WhatsApp (panel)", () => {
  let f: ReturnType<typeof createFakeDb>;
  const base = { customerFullName: "Cliente Prueba", customerPhone: "3000000000", city: "Bogotá" };
  const stockOf = (id: string) => f.state.productVariant.find((v) => v.id === id)!.stock;
  beforeEach(() => {
    f = createFakeDb();
    f.seed.category("calzado");
  });
  const oneLeft = () => {
    const p = f.seed.product({ name: "adidas NMD_R1 hombre", sizes: ["US 9.5"], stock: 1, priceCOP: 369_900 });
    const v = f.seed.variant(p.id, "US 9.5", 1);
    return { p, v };
  };

  it("reservar descuenta la única unidad (1 → 0) y deja el pedido pendiente", async () => {
    const { p, v } = oneLeft();
    const order = await createWhatsAppSale({ ...base, productId: p.id, size: "US 9.5", mode: "reserve" }, f.db);
    expect(stockOf(v.id)).toBe(0);
    expect(order.status).toBe("PENDING_PAYMENT");
    expect(order.paymentMethod).toBe("WHATSAPP");
    expect(order.totalCOP).toBe(369_900);
  });
  it("un segundo comprador de la misma unidad es rechazado y el stock nunca queda negativo", async () => {
    const { p, v } = oneLeft();
    await createWhatsAppSale({ ...base, productId: p.id, size: "US 9.5", mode: "reserve" }, f.db);
    await expect(createWhatsAppSale({ ...base, productId: p.id, size: "US 9.5", mode: "confirm" }, f.db)).rejects.toThrow(/No queda stock/);
    expect(stockOf(v.id)).toBe(0);
    expect(f.state.order).toHaveLength(1);
  });
  it("confirmar de una vez deja la venta PAGADA con pago aprobado", async () => {
    const { p } = oneLeft();
    const order = await createWhatsAppSale({ ...base, productId: p.id, size: "US 9.5", mode: "confirm" }, f.db);
    expect(order.status).toBe("PAID");
    expect(f.state.payment.find((x) => x.orderId === order.id)).toMatchObject({ provider: "whatsapp", status: "APPROVED" });
  });
  it("una reserva se confirma después desde el pedido (pago recibido)", async () => {
    const { p } = oneLeft();
    const order = await createWhatsAppSale({ ...base, productId: p.id, size: "US 9.5", mode: "reserve" }, f.db);
    const paid = await confirmManualPayment(order.id, f.db);
    expect(paid.status).toBe("PAID");
    expect(f.state.payment.filter((x) => x.orderId === order.id)).toHaveLength(1);
  });
  it("cancelar la reserva devuelve la unidad", async () => {
    const { p, v } = oneLeft();
    const order = await createWhatsAppSale({ ...base, productId: p.id, size: "US 9.5", mode: "reserve" }, f.db);
    await changeOrderStatus({ orderId: order.id, to: "CANCELLED" }, f.db);
    expect(stockOf(v.id)).toBe(1);
  });
  it("una reserva vencida libera la unidad y otro cliente puede comprarla", async () => {
    const { p, v } = oneLeft();
    const order = await createWhatsAppSale({ ...base, productId: p.id, size: "US 9.5", mode: "reserve", reserveHours: 1 }, f.db);
    f.state.order.find((o) => o.id === order.id)!.expiresAt = new Date(Date.now() - 1000);
    expect(await expireOverdueOrders(f.db)).toBe(1);
    expect(stockOf(v.id)).toBe(1);
    await createWhatsAppSale({ ...base, productId: p.id, size: "US 9.5", mode: "confirm" }, f.db);
    expect(stockOf(v.id)).toBe(0);
  });
  it("exige una talla existente del producto", async () => {
    const { p, v } = oneLeft();
    await expect(createWhatsAppSale({ ...base, productId: p.id, size: "US 10", mode: "reserve" }, f.db)).rejects.toThrow(/talla/i);
    expect(stockOf(v.id)).toBe(1);
  });
});

describe("lote de lanzamiento (5 productos)", () => {
  const expected: Record<string, [string, "HOMBRE" | "MUJER"]> = {
    "nautica-slide-camuflado-hombre-us-9": ["US 9", "HOMBRE"],
    "adidas-nmd-r1-hombre-us-9-5": ["US 9.5", "HOMBRE"],
    "reebok-zig-dynamica-5-hombre-us-8": ["US 8", "HOMBRE"],
    "puma-softride-symmetry-fuzion-mujer-us-8-5": ["US 8.5", "MUJER"],
    "reebok-zig-dynamica-5-mujer-us-9": ["US 9", "MUJER"],
  };
  it("son exactamente 5, una talla y una unidad cada uno, sin precio tachado e inactivos", () => {
    expect(LOTE_WHATSAPP_2026_12.map((p) => p.slug).sort()).toEqual(Object.keys(expected).sort());
    for (const p of LOTE_WHATSAPP_2026_12) {
      const parsed = productInput.parse(p);
      expect(parsed.variants).toEqual([{ size: expected[p.slug][0], stock: 1 }]);
      expect(parsed.gender).toBe(expected[p.slug][1]);
      expect(parsed.compareAtPriceCOP ?? null).toBeNull();
      expect(parsed.active).toBe(false);
      expect(parsed.priceCOP).toBeGreaterThanOrEqual(p.rangoRecomendadoCOP[0]);
      expect(parsed.priceCOP).toBeLessThanOrEqual(p.rangoRecomendadoCOP[1]);
      for (const src of parsed.images) expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
    }
  });
  it("los SKU son únicos (el servicio rechaza un duplicado)", async () => {
    const f = createFakeDb();
    f.seed.category("calzado");
    const [a, b] = LOTE_WHATSAPP_2026_12;
    await createProduct(productInput.parse(a), f.db);
    await expect(createProduct(productInput.parse({ ...b, sku: a.sku }), f.db)).rejects.toThrow(/SKU/);
  });
});
