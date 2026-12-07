-- 0008: customer confirms or cancels from the reminder e-mail (option A).
-- Additive only: old code ignores the new column.
alter table booking.appointments
  add column if not exists customer_confirmed_at timestamptz;
