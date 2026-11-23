# BIOSKOIN

Frontend pemesanan tiket bioskop untuk proyek kuliah Pengembangan Aplikasi Web II.
Data aplikasi memakai mock secara default; CRUD dan sesi demo disimpan di `localStorage`.

## Teknologi

- React 19
- Vite
- React Router
- Tailwind CSS
- Axios

## Tema visual

Antarmuka menggunakan palet Vintage Cream:

- Background utama: `#F5EFE6`
- Card/surface: `#EAE0D5`, dengan border `#D5C7B8`
- Aksen utama dan kursi terpilih: `#A63A33`
- Aksen sekunder/rating: `#C59B27`
- Teks utama: `#2C221E`
- Teks sekunder dan kursi tersedia: `#7A6A60`

## Struktur folder

- `src/pages` - halaman pelanggan dan admin.
- `src/components` - komponen reusable termasuk DataTable dan FormModal untuk panel admin.
- `src/layouts` - layout pelanggan dan AdminLayout.
- `src/admin` - konfigurasi CRUD resource dan halaman panel admin.
- `src/services` - koneksi API dan service data mock.
- `src/context` - state lintas komponen, termasuk autentikasi.
- `src/data` - data mock film, bioskop, studio, jadwal, promo, dan pengguna.
- `src/utils` - fungsi aturan bisnis dan pembantu lainnya.
- `src/routes` - konstanta path React Router.

## Panel admin

Masuk menggunakan `admin@mail.com` / `123456`, lalu buka `/admin`.
Panel menyediakan dashboard, CRUD film/bioskop/studio/jadwal/promo, serta tabel baca-saja pemesanan, transaksi, dan pengguna.
Data mock CRUD disimpan di browser agar perubahan tetap ada setelah reload.

Untuk menambahkan poster, buka `/admin/film`, pilih **Tambah film** atau **Ubah**, lalu pilih berkas pada kolom **Poster film**. JPG, PNG, dan WebP hingga 10 MB diterima dan dikompres otomatis untuk penyimpanan mock di browser. Backend API perlu menerima `posterUrl` berupa data URL gambar atau menyimpannya dan mengembalikan URL.

## Tes

```powershell
npm test
```

## Konfigurasi service

Salin `.env.example` ke `.env` sebelum menjalankan Vite:

```env
VITE_API_URL=http://localhost:5000/api
VITE_USE_MOCK=true
```

- `VITE_USE_MOCK=true` memakai service mock lokal. Data CRUD admin, pesanan, akun demo, dan riwayat poin disimpan di browser.
- `VITE_USE_MOCK=false` mengirim request ke backend pada `VITE_API_URL`. Restart Vite setelah mengubah nilai env.
- Semua HTTP request dibuat oleh `src/services`; halaman dan komponen tidak mengakses Axios secara langsung.

## Kontrak endpoint backend

Path di bawah ditambahkan ke `VITE_API_URL`. Response diasumsikan sebagai JSON langsung (tanpa pembungkus `data`). Identitas pengguna untuk endpoint `/me` dan data pelanggan ditentukan dari JWT `Authorization: Bearer <token>`.

| Method | Path | Body/query | Response yang diharapkan |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | `{ "email": "user@mail.com", "password": "..." }` | `{ "token": "jwt", "user": { "id": "...", "name": "...", "email": "...", "role": "pelanggan", "points": 0 } }` |
| `POST` | `/auth/register` | `{ "name": "...", "email": "...", "password": "..." }` | Bentuk sama dengan login |
| `PATCH` | `/auth/password` | `{ "currentPassword": "...", "newPassword": "..." }` | `{ "success": true }` |
| `PATCH` | `/users/me` | `{ "name": "...", "email": "..." }` | Objek user terbaru |
| `GET` | `/users` | — | Array user tanpa password |
| `GET` | `/users/:id` | — | Objek user tanpa password |
| `GET` | `/movies` | — | Array `{ id, title, genre[], durationMinutes, rating, posterUrl, synopsis }` |
| `GET` | `/movies/:id` | — | Objek film |
| `POST` | `/movies` | Data film tanpa `id` | Film yang dibuat |
| `PATCH` | `/movies/:id` | Field film yang diubah | Film terbaru |
| `DELETE` | `/movies/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/cinemas` | — | Array `{ id, name, city, address }` |
| `GET` | `/cinemas/:id` | — | Objek bioskop |
| `POST` | `/cinemas` | `{ "name": "...", "city": "...", "address": "..." }` | Bioskop yang dibuat |
| `PATCH` | `/cinemas/:id` | Field bioskop yang diubah | Bioskop terbaru |
| `DELETE` | `/cinemas/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/studios?cinemaId=:id` | Query `cinemaId` opsional | Array `{ id, cinemaId, name, type, rows, seatsPerRow }` |
| `GET` | `/studios/:id` | — | Objek studio |
| `POST` | `/studios` | `{ "cinemaId": "...", "name": "...", "type": "REGULAR", "rows": 8, "seatsPerRow": 10 }` | Studio yang dibuat |
| `PATCH` | `/studios/:id` | Field studio yang diubah | Studio terbaru |
| `DELETE` | `/studios/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/schedules?movieId=&date=&cinemaId=` | Filter query opsional | Array `{ id, movieId, cinemaId, studioId, date, time, price }` |
| `GET` | `/schedules/:id` | — | Objek jadwal |
| `GET` | `/schedules/:id/seats` | — | Array kode kursi terisi, misalnya `["A1", "B4"]` |
| `POST` | `/schedules` | `{ "movieId": "...", "cinemaId": "...", "studioId": "...", "date": "YYYY-MM-DD", "time": "HH:mm", "price": 50000 }` | Jadwal yang dibuat |
| `PATCH` | `/schedules/:id` | Field jadwal yang diubah | Jadwal terbaru |
| `DELETE` | `/schedules/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/promos` | — | Array `{ id, code, name, type, value, minSeats, validFrom, validUntil, description }` |
| `GET` | `/promos/:code` | — | Objek promo |
| `POST` | `/promos` | Data promo tanpa `id` | Promo yang dibuat |
| `PATCH` | `/promos/:id` | Field promo yang diubah | Promo terbaru |
| `DELETE` | `/promos/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/orders/me` | — | Array pesanan milik pengguna aktif |
| `GET` | `/orders` | — | Array semua pesanan untuk admin |
| `POST` | `/orders` | `{ "scheduleId": "...", "seats": ["A1"], "promoCode": null, "pointsToUse": 0, "paymentMethod": "QRIS_SIMULASI" }` | Pesanan dibayar berisi `id`, `code`, `status`, `movie`, `cinema`, `studio`, `schedule`, `seats`, `total`, dan `createdAt` |
| `PATCH` | `/orders/:id/cancel` | — | `{ "booking": { ...pesanan, "status": "dibatalkan" }, "refundedPoints": 25000 }`; pembatalan juga melepas kursi dan menambahkan poin |
| `GET` | `/tickets/:code` | — | Detail e-ticket/pesanan untuk kode tersebut |
| `GET` | `/transactions` | — | Array `{ id, bookingCode, userId, movieTitle, amount, paymentMethod, status, createdAt }` |
| `GET` | `/points/history` | — | Array `{ id, amount, direction, description, bookingCode, createdAt }` untuk pengguna aktif |

Setiap endpoint mengembalikan status HTTP error yang sesuai dan JSON `{ "message": "..." }` saat gagal. Backend tetap wajib memvalidasi harga, promo, poin, jadwal, ketersediaan kursi, dan role admin; nilai checkout dari frontend tidak boleh dipercaya sebagai sumber kebenaran.

## Menjalankan proyek

```powershell
npm install
copy .env.example .env
npm run dev
```

Buka alamat yang ditampilkan Vite, biasanya `http://localhost:5173`.

## Build

```powershell
npm run build
npm run lint
```

Gunakan `npm run preview` untuk melihat hasil build secara lokal.
