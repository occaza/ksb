alter table public.store_orders
	drop constraint if exists store_orders_payment_method_check;

alter table public.store_orders
	add constraint store_orders_payment_method_check
	check (payment_method in ('bank_transfer', 'whatsapp', 'cod', 'aulaa'));
