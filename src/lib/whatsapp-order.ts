import { formatCOP } from "@/lib/format";

export interface WhatsAppOrderInput {
  name: string;
  /** SKU del producto. Si no tiene, se usa su identificador en la tienda (slug). */
  reference: string;
  size?: string | null;
  priceCOP: number;
}

/** Talla tal como se muestra al cliente (conserva la talla original, p. ej. "US 9.5"). */
export const sizeLabel = (size?: string | null) => (size && size.trim() ? size.trim() : "Única");

/** Mensaje preconfigurado que el cliente envía al presionar «Comprar por WhatsApp». */
export function buildWhatsAppOrderMessage(input: WhatsAppOrderInput): string {
  return [
    "¡Hola! Estoy interesado en comprar este producto de 7H STORE.",
    "",
    `Producto: ${input.name}`,
    `Referencia: ${input.reference}`,
    `Talla: ${sizeLabel(input.size)}`,
    `Precio publicado: ${formatCOP(input.priceCOP)}`,
    "",
    "¿Me pueden confirmar disponibilidad y explicarme cómo realizar la compra?",
  ].join("\n");
}

/**
 * Enlace seguro a WhatsApp con el mensaje codificado.
 * El número sale SIEMPRE de la configuración (NEXT_PUBLIC_BUSINESS_WHATSAPP); sin número no hay enlace.
 */
export function whatsappOrderUrl(phone: string | null | undefined, message: string): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
