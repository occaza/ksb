import type { PageInput } from '#lib/schemas/content.js';

export interface LegalTemplateContext {
	siteName: string;
	siteUrl: string;
	contactEmail: string;
	storeEnabled: boolean;
	analyticsEnabled: boolean;
}

export function buildLegalPageTemplates(ctx: LegalTemplateContext): PageInput[] {
	const name = ctx.siteName.trim() || 'Situs Kami';
	const url = ctx.siteUrl.trim() || 'https://example.com';
	const email = ctx.contactEmail.trim() || 'admin@example.com';
	const updatedDate = new Date().toLocaleDateString('id-ID', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});

	const storePrivacySection = ctx.storeEnabled
		? `<h2>3. Data Transaksi &amp; Pengiriman</h2>
<p>Saat Anda melakukan pembelian di toko online ${name}, kami mengumpulkan nama, email, nomor telepon/WhatsApp, serta alamat pengiriman untuk memproses pesanan, menghitung ongkos kirim, memverifikasi pembayaran, dan mengirimkan akses produk digital atau resi pengiriman.</p>`
		: '';

	const analyticsPrivacySection = ctx.analyticsEnabled
		? `<h2>4. Cookie &amp; Analitik</h2>
<p>${name} menggunakan cookie esensial untuk sesi login serta layanan analitik pihak ketiga untuk memahami trafik pengunjung secara agregat. Anda dapat menonaktifkan cookie melalui pengaturan browser Anda.</p>`
		: `<h2>4. Cookie &amp; Sesi</h2>
<p>${name} menggunakan cookie esensial untuk menjaga keamanan sesi login dan keranjang belanja Anda.</p>`;

	return [
		{
			slug: 'privacy-policy',
			title: 'Kebijakan Privasi',
			seoDescription: `Kebijakan Privasi resmi ${name} mengenai pengumpulan, penggunaan, dan perlindungan data pengguna.`,
			status: 'published',
			editorMode: 'classic',
			content: `<p><em>Terakhir diperbarui: ${updatedDate}</em></p>
<p>Kebijakan Privasi ini menjelaskan bagaimana <strong>${name}</strong> (${url}) mengumpulkan, menggunakan, dan melindungi informasi pribadi Anda saat mengakses atau menggunakan layanan kami.</p>
<h2>1. Informasi yang Kami Kumpulkan</h2>
<ul>
<li>Informasi akun seperti nama, alamat email, dan data profil yang Anda berikan saat mendaftar.</li>
<li>Informasi komunikasi seperti komentar blog atau pesan yang Anda kirimkan melalui formulir situs.</li>
<li>Data teknis dasar seperti alamat IP dan jenis perangkat untuk perlindungan anti-spam dan keamanan (Cloudflare Turnstile).</li>
</ul>
<h2>2. Penggunaan Informasi</h2>
<p>Data yang dikumpulkan digunakan untuk menyediakan layanan situs, mengelola akun pengguna, mengirimkan notifikasi terkait aktivitas atau pesanan Anda, serta menjaga keamanan sistem dari penyalahgunaan.</p>
${storePrivacySection}
${analyticsPrivacySection}
<h2>5. Perlindungan &amp; Penyimpanan Data</h2>
<p>Kami tidak menjual atau menyewakan data pribadi Anda kepada pihak ketiga. Data disimpan menggunakan infrastruktur cloud terenkripsi dan hanya dibagikan kepada mitra layanan yang diperlukan (seperti penyedia pembayaran atau kurir pengiriman) untuk menyelesaikan permintaan Anda.</p>
<h2>6. Hak Pengguna &amp; Kontak</h2>
<p>Anda berhak meminta pembaruan atau penghapusan data akun Anda kapan saja dengan menghubungi kami melalui email <a href="mailto:${email}">${email}</a>.</p>`
		},
		{
			slug: 'terms',
			title: 'Syarat & Ketentuan',
			seoDescription: `Syarat dan Ketentuan penggunaan situs dan layanan ${name}.`,
			status: 'published',
			editorMode: 'classic',
			content: `<p><em>Terakhir diperbarui: ${updatedDate}</em></p>
<p>Dengan mengakses atau menggunakan situs <strong>${name}</strong> (${url}), Anda dianggap telah membaca, memahami, dan menyetujui Syarat &amp; Ketentuan berikut.</p>
<h2>1. Penggunaan Situs</h2>
<p>Anda setuju untuk menggunakan situs ini hanya untuk tujuan yang sah dan tidak melakukan tindakan yang dapat mengganggu, merusak, atau menyalahgunakan infrastruktur layanan kami.</p>
<h2>2. Akun Pengguna</h2>
<p>Anda bertanggung jawab menjaga kerahasiaan kredensial akun Anda serta seluruh aktivitas yang terjadi di bawah akun tersebut.</p>
${
	ctx.storeEnabled
		? `<h2>3. Pemesanan, Pembayaran &amp; Pengiriman</h2>
<ul>
<li>Harga produk dan ongkos kirim ditampilkan secara transparan sebelum Anda menyelesaikan checkout.</li>
<li>Untuk produk digital, akses unduhan terbuka setelah status pembayaran terkonfirmasi lunas.</li>
<li>Untuk produk fisik, estimasi waktu pengiriman mengikuti ketentuan masing-masing jasa ekspedisi.</li>
</ul>`
		: ''
}
<h2>4. Hak Kekayaan Intelektual</h2>
<p>Seluruh konten, teks, gambar, dan materi yang dipublikasikan di ${name} dilindungi hak cipta dan tidak diperkenankan disalin atau didistribusikan ulang secara komersial tanpa izin tertulis.</p>
<h2>5. Perubahan Ketentuan</h2>
<p>${name} berhak memperbarui Syarat &amp; Ketentuan ini sewaktu-waktu. Pertanyaan terkait ketentuan ini dapat dikirim ke <a href="mailto:${email}">${email}</a>.</p>`
		},
		{
			slug: 'disclaimer',
			title: 'Disclaimer',
			seoDescription: `Disclaimer dan batasan tanggung jawab konten serta layanan ${name}.`,
			status: 'published',
			editorMode: 'classic',
			content: `<p><em>Terakhir diperbarui: ${updatedDate}</em></p>
<p>Seluruh informasi yang disajikan di situs <strong>${name}</strong> (${url}) ditujukan untuk keperluan informasi umum dan layanan pengguna.</p>
<h2>1. Akurasi Informasi</h2>
<p>Kami berupaya menjaga agar seluruh informasi di situs ini selalu akurat dan terkini. Namun, kami tidak memberikan jaminan tersurat maupun tersirat atas kelengkapan atau ketepatan informasi dalam kondisi tertentu.</p>
<h2>2. Tautan Eksternal &amp; Afiliasi</h2>
<p>Situs ini dapat memuat tautan menuju situs eksternal atau produk mitra pihak ketiga. ${name} tidak memiliki kendali atas isi, kebijakan privasi, maupun ketersediaan layanan pada situs pihak ketiga tersebut.</p>
<h2>3. Batasan Tanggung Jawab</h2>
<p>Segala keputusan atau tindakan yang Anda ambil berdasarkan informasi dari situs ini merupakan tanggung jawab Anda sendiri. Untuk klarifikasi lebih lanjut, hubungi kami di <a href="mailto:${email}">${email}</a>.</p>`
		}
	];
}
