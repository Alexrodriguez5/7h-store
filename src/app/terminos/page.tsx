import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/layout/LegalPage";
import { BUSINESS, orPending } from "@/lib/business";
import { isWhatsAppSales } from "@/lib/sales-mode";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Condiciones de compra en 7H STORE: precios, pagos, envíos, derecho de retracto, garantía y PQR.",
  alternates: { canonical: "/terminos" },
};

/**
 * Los datos del negocio salen de src/lib/business.ts (variables NEXT_PUBLIC_BUSINESS_*).
 * Lo que falte se muestra como "[Pendiente: …]". Haz revisar el texto por un abogado antes de vender.
 * Normas de referencia en Colombia: Ley 1480 de 2011 (Estatuto del Consumidor) y Decreto 1074 de 2015.
 */
export default function TermsPage() {
  return (
    <LegalPage title="Términos y" accent="condiciones." lead="Las reglas de compra en 7H STORE: precios, pagos, envíos, retracto, garantía y PQR." current="/terminos" updated={orPending(BUSINESS.legalUpdated, "fecha")}>
      <section id="vendedor">
        <h2>1. Información del proveedor</h2>
        <p className="text-xs">Datos de identificación y contacto que la ley exige poner a disposición del consumidor en el comercio electrónico (art. 50 de la Ley 1480 de 2011). Por privacidad solo se publican aquí.</p>
        <p><strong>{BUSINESS.legalName ?? "7H STORE"}</strong>, identificada con <strong>{orPending(BUSINESS.taxId, "NIT")}</strong>, con domicilio en <strong>{orPending(BUSINESS.city, "ciudad")}, Colombia</strong>. Contacto: <strong>{orPending(BUSINESS.email, "correo")}</strong> · <strong>{orPending(BUSINESS.whatsapp, "WhatsApp")}</strong> · Instagram <strong>{BUSINESS.instagram.handle}</strong>.</p>
      </section>
      <section>
        <h2>2. Productos y precios</h2>
        <p>Los precios se publican en pesos colombianos (COP) e incluyen los impuestos aplicables. Las imágenes son ilustrativas. {isWhatsAppSales() ? "La disponibilidad se confirma por WhatsApp antes de acordar el pago." : "La disponibilidad se confirma al crear el pedido: las unidades quedan reservadas durante 24 horas mientras se completa el pago."}</p>
      </section>
      <section>
        <h2>3. Pedidos y pagos</h2>
        <ul>
          {isWhatsAppSales() ? (
            <>
              <li>Las compras se coordinan por WhatsApp: el cliente consulta el producto y 7H STORE confirma la disponibilidad, el valor total y la forma de pago antes de cobrar.</li>
              <li>Abrir el chat no aparta el producto. La venta se confirma cuando 7H STORE verifica el pago.</li>
              <li>Si se aparta una unidad mientras se completa el pago, el plazo se informa por el chat; al vencer, la unidad vuelve a estar disponible.</li>
            </>
          ) : (
            <>
              <li>Tarjeta y PSE se procesan a través de Wompi; 7H STORE no almacena datos de tarjetas.</li>
              <li>Transferencia y consignación: el pedido se confirma cuando verificamos el dinero en la cuenta.</li>
              <li>Si el pago no se completa en 24 horas, el pedido expira y las unidades se liberan.</li>
            </>
          )}
        </ul>
      </section>
      <section>
        <h2>4. Envíos</h2>
        <p>Enviamos a toda Colombia. Los plazos y costos se informan en <Link href="/envios" className="underline">Envíos</Link> y en el checkout. Plazo estimado de entrega: {orPending(BUSINESS.shippingTime, "plazo de entrega")}. Si no entregamos dentro del plazo informado (cuando no se informe un plazo, la ley fija un máximo de 30 días calendario para la ENTREGA) o el producto no está disponible, te avisamos de inmediato y puedes terminar la compra. En ese caso, igual que en el retracto, te devolvemos todo lo pagado, sin descuentos, en máximo 15 días calendario (art. 50 de la Ley 1480, modificado por la Ley 2439 de 2024).</p>
      </section>
      <section>
        <h2>5. Derecho de retracto, cambios y garantía</h2>
        <p>Para compras a distancia aplica el derecho de retracto de 5 días hábiles desde la entrega (art. 47, Ley 1480 de 2011), salvo las excepciones legales. Si te retractas, te devolvemos el dinero en máximo 15 días calendario (Ley 2439 de 2024), por el medio de pago que prefieras. La garantía legal y las condiciones de cambios están en <Link href="/devoluciones" className="underline">Devoluciones</Link>.</p>
      </section>
      <section>
        <h2>6. Reversión del pago</h2>
        <p>En los casos previstos en el artículo 51 de la Ley 1480 de 2011 puedes solicitar la reversión del pago dentro de los 5 días hábiles siguientes a la fecha en que tuviste noticia de la causal, escribiendo a <strong>{orPending(BUSINESS.email, "correo")}</strong>.</p>
      </section>
      <section>
        <h2>7. Datos personales</h2>
        <p>Tratamos tus datos según nuestra <Link href="/privacidad" className="underline">Política de privacidad</Link>.</p>
      </section>
      <section>
        <h2>8. PQR</h2>
        <p>Peticiones, quejas y reclamos: <strong>{orPending(BUSINESS.email, "correo")}</strong>. Respondemos en un máximo de 15 días hábiles. También puedes radicarlas desde <Link href="/cuenta/solicitudes" className="underline">Mi cuenta → Solicitudes y garantías</Link>, con número de radicado. Si no quedas satisfecho, puedes acudir a la <a href="https://www.sic.gov.co" target="_blank" rel="noreferrer" className="underline">Superintendencia de Industria y Comercio</a>.</p>
      </section>
      <section>
        <h2>9. Cuenta de cliente</h2>
        <p>Crear una cuenta es opcional: puedes comprar como invitado. Si la creas, tu cuenta queda ligada a tu correo verificado (un solo perfil por correo, ya sea que entres con Google, con un código enviado al correo o con contraseña) y en ella ves todos los pedidos hechos con ese correo. Eres responsable de no compartir tu acceso. Podemos suspender una cuenta usada para fraude o abuso, sin afectar tus pedidos ni tus derechos como consumidor.</p>
      </section>
    </LegalPage>
  );
}
