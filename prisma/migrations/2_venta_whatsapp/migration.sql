-- Venta directa por WhatsApp. Cambios ADITIVOS: no borra ni modifica datos existentes.
-- 1) Nuevo medio de pago para pedidos coordinados por WhatsApp (los pedidos de Wompi quedan intactos).
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'WHATSAPP';
-- 2) Referencia interna (SKU) opcional y única por producto. Los productos existentes quedan con NULL.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "sku" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Product_sku_key" ON "Product"("sku");
