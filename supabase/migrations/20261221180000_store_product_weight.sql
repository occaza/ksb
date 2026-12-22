-- Tambah kolom berat produk (dalam gram) untuk perhitungan ongkir akurat (>1kg dll)
alter table public.store_products
add column if not exists weight_grams integer not null default 500 check (weight_grams >= 1);
