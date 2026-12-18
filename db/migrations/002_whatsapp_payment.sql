-- Payment happens only in the WhatsApp chat with Bu Susi: the site no longer takes transfers, QRIS or COD
-- choices, payment proofs, or auto-cancels unpaid orders. A new order waits until Bu Susi confirms it in the
-- chat; whether it is paid is a separate mark (orders.paid_at) she can set or clear at any stage.
-- Old proof files under UPLOAD_DIR/private and the QRIS image under UPLOAD_DIR/public/qris can be deleted.

-- Orders waiting for payment or proof now wait for confirmation; a paid order is a confirmed one that is paid.
UPDATE orders SET status = 'menunggu_konfirmasi' WHERE status IN ('menunggu_pembayaran', 'menunggu_verifikasi');
UPDATE orders SET status = 'dikonfirmasi', paid_at = COALESCE(paid_at, now()) WHERE status = 'dibayar';

-- Rebuild the status type without the removed values (PostgreSQL cannot drop enum values in place).
ALTER TYPE order_status RENAME TO order_status_old;
CREATE TYPE order_status AS ENUM (
  'menunggu_ongkir',       -- out-of-zone delivery: admin must set the fee first
  'menunggu_konfirmasi',   -- waiting for Bu Susi to confirm in the WhatsApp chat
  'dikonfirmasi',
  'diproses',
  'siap',                  -- ready for pickup / out for delivery
  'selesai',
  'dibatalkan'
);
ALTER TABLE orders ALTER COLUMN status TYPE order_status USING status::text::order_status;
ALTER TABLE order_events
  ALTER COLUMN from_status TYPE order_status USING (
    CASE from_status::text
      WHEN 'menunggu_pembayaran' THEN 'menunggu_konfirmasi'
      WHEN 'menunggu_verifikasi' THEN 'menunggu_konfirmasi'
      WHEN 'dibayar' THEN 'dikonfirmasi'
      ELSE from_status::text
    END
  )::order_status,
  ALTER COLUMN to_status TYPE order_status USING (
    CASE to_status::text
      WHEN 'menunggu_pembayaran' THEN 'menunggu_konfirmasi'
      WHEN 'menunggu_verifikasi' THEN 'menunggu_konfirmasi'
      WHEN 'dibayar' THEN 'dikonfirmasi'
      ELSE to_status::text
    END
  )::order_status;
DROP TYPE order_status_old;

DROP TABLE payment_proofs;
ALTER TABLE orders DROP COLUMN payment_method, DROP COLUMN expires_at;
DROP TYPE payment_kind;

UPDATE settings SET value = value - 'unpaid_expiry_hours' - 'cod_enabled' - 'cod_out_of_zone' WHERE key = 'ordering';
DELETE FROM settings WHERE key = 'payment';
