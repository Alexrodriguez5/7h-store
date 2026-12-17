/**
 * Canal de venta de la tienda.
 *
 * - "whatsapp" (por defecto): el cliente consulta el producto y continúa la compra por WhatsApp.
 *   No hay carrito, checkout ni pasarela en la tienda pública; el administrador coordina el pago
 *   y registra/confirma la venta desde el panel (el inventario se descuenta al registrarla).
 * - "online": vuelve el flujo anterior (carrito, checkout y Wompi). Se activa con
 *   NEXT_PUBLIC_SALES_MODE=online, sin tocar código.
 *
 * El webhook de Wompi y el historial de pedidos y pagos NO dependen de este modo: se conservan siempre.
 */
export type SalesMode = "whatsapp" | "online";

export function salesMode(): SalesMode {
  return (process.env.NEXT_PUBLIC_SALES_MODE ?? "").trim().toLowerCase() === "online" ? "online" : "whatsapp";
}

export const isWhatsAppSales = () => salesMode() === "whatsapp";
export const isOnlineCheckout = () => salesMode() === "online";
