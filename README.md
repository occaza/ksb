# KarsaBuilder (Universal Web Foundation)

Starter template modular monolith berbasis SvelteKit, TypeScript, Tailwind CSS, shadcn-svelte, dan Supabase untuk membangun website publik dan dashboard admin secara cepat.

## Prasyarat

- Node.js 22+
- `pnpm` 10+
- Proyek Supabase (opsional saat pengembangan lokal; tanpa `.env`, mode `dev` memakai penyimpanan sementara di `.karsabuilder/`)

## Instalasi & Setup

1. Install dependencies:

```powershell
pnpm install
```

2. Salin `.env.example` menjadi `.env`:

```powershell
Copy-Item .env.example .env
```

3. Isi konfigurasi Supabase di `.env`:
   - `PUBLIC_SUPABASE_URL`
   - `PUBLIC_SUPABASE_PUBLISHABLE_KEY` (atau `PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SECRET_KEY` (atau `SUPABASE_SERVICE_ROLE_KEY`) jika dibutuhkan operasi server khusus

4. Jalankan seluruh file SQL di `supabase/migrations/` secara berurutan, lalu jalankan `supabase/seed.sql` dan buat Storage bucket `media` (public).

5. Jalankan development server:

```powershell
pnpm dev
```

## Akun Admin Pertama

1. Buat user melalui **Supabase Dashboard -> Authentication -> Users**.
2. Tetapkan role `super_admin` ke user tersebut di tabel `public.user_roles`.
3. Masuk melalui `/login` untuk mengakses `/admin`.

## Perintah Utama

- `pnpm dev` — Menjalankan server pengembangan Vite
- `pnpm run check` — Menjalankan `svelte-kit sync` dan `svelte-check`
- `pnpm run lint` — Menjalankan pemeriksaan Prettier dan ESLint
- `pnpm test` — Menjalankan unit test (`tests/*.test.ts`)
- `pnpm run build` — Build aplikasi produksi (SSR + client)

## Struktur Proyek

- `src/lib/core/` — Navigasi admin dan static module registry
- `src/lib/schemas/` — Schema validasi Zod
- `src/lib/server/` — Autentikasi, RBAC, storage, dan akses database server-only
- `src/lib/themes/` — Preset warna aksen dan token tampilan
- `src/routes/(public)/` — Public website dan halaman slug dinamis (`/[slug]`)
- `src/routes/(auth)/` — Autentikasi (`/login`, `/logout`)
- `src/routes/(admin)/` — Dashboard admin (`/admin/*`)
- `supabase/migrations/` — Sumber kebenaran schema database dan RLS
