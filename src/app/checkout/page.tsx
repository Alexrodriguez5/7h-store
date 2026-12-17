import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { PageBody, PageHero } from "@/components/aura/PageHero";
import { getShippingZones } from "@/lib/services/shipping-zones";
import { enviaUsesCheckoutRates } from "@/lib/envia";
import Link from "next/link";
import { isWhatsAppSales } from "@/lib/sales-mode";

export const metadata: Metadata = { title: "Checkout", description: "Completa tu pedido 7H STORE.", robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  // Modo WhatsApp: no hay formulario de pago ni pasarela. Se explica cómo comprar y se vuelve al catálogo.
  if (isWhatsAppSales()) {
    return (
      <main id="contenido">
        <PageHero quiet eyebrow="Cómo comprar" title="Compra por" accent="WhatsApp." lead="Elige tu producto y tu talla, toca «Comprar por WhatsApp» y te confirmamos disponibilidad y la forma de pago por chat." />
        <PageBody className="max-w-2xl">
          <ol className="surface space-y-3 rounded-[28px] p-6 text-sm leading-6 sm:p-8">
            <li><strong>1.</strong> Abre el producto y elige la talla disponible.</li>
            <li><strong>2.</strong> Toca «Comprar por WhatsApp»: se abre el chat con el producto, la referencia, la talla y el precio.</li>
            <li><strong>3.</strong> Te confirmamos disponibilidad y te explicamos cómo pagar. La venta queda confirmada cuando verificamos el pago.</li>
          </ol>
          <Link href="/catalogo" className="mt-8 inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition-colors hover:bg-gold hover:text-ink">Ver catálogo</Link>
        </PageBody>
      </main>
    );
  }
  // Tarifas por zona vigentes: el checkout las usa para mostrar el envío según el departamento elegido.
  const zones = await getShippingZones();
  // Llaves Sandbox de Wompi: la pasarela no cobra dinero real. Se avisa con honestidad al comprador.
  const sandboxPayments = (process.env.WOMPI_PUBLIC_KEY ?? "").startsWith("pub_test");
  return (
    <main id="contenido">
      <PageHero quiet eyebrow="Compra segura" title="Finalizar" accent="compra." lead="Tus datos se usan solo para procesar el pedido y la entrega." />
      <PageBody>
        {sandboxPayments && (
          <div role="status" className="surface mb-8 rounded-2xl border-warning/40 bg-warning/10 p-4 text-sm">
            <strong>Pagos en modo de prueba.</strong> Por ahora la pasarela de tarjeta y PSE no realiza cobros reales. Si quieres comprar, elige transferencia o consignación, o escríbenos por WhatsApp.
          </div>
        )}
        <CheckoutForm zones={zones} liveRates={enviaUsesCheckoutRates()} />
      </PageBody>
    </main>
  );
}
