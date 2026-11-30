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

### Poster statis untuk deploy Vercel tanpa backend

Poster yang perlu tampil untuk semua pengunjung tanpa backend harus menjadi berkas proyek:

1. Letakkan gambar, misalnya `pelita-senja.webp`, di `public/images`.
2. Pada data film di `src/data/movies.js`, tambahkan path poster sebagai argumen terakhir `makeMovie`:

   ```js
   makeMovie('movie-1', 'Pelita Senja', ['Drama', 'Romantis'], 118, '13+', 'Sinopsis film.', '#A63A33', '/images/pelita-senja.webp')
   ```

3. Push perubahan kode dan gambar, lalu deploy ulang. Gunakan path `/images/...`, bukan `/public/images/...`.

Argumen poster bersifat opsional; film yang belum diberi path tetap menggunakan placeholder. Unggahan melalui form Admin tetap hanya tersimpan di browser pada mode mock, bukan menjadi berkas deploy.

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

## Backend

Backend Express berada di folder `backend` dan memakai MongoDB lokal. Pasang MongoDB Community Server dan pastikan servicenya berjalan, atau jalankan MongoDB 7 lewat Docker:

```powershell
docker run -d -p 27017:27017 --name mongo mongo:7
```

URI koneksi default adalah `mongodb://127.0.0.1:27017/bioskoin`. Atur nilai `MONGO_URI` di `backend/.env`; jika file itu belum ada, salin contoh konfigurasi. Jangan menimpa `.env` yang sudah berisi konfigurasi lokal.

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run seed
npm run dev
```

Seed tanpa flag tidak menghapus data lama dan dapat dijalankan ulang. Jadwal yang menyimpan data studio tertanam akan dimigrasikan ke referensi koleksi `studios`; data dari `bookedseats` dan `pointhistories` disalin ke `seats` dan `points`. Data sumber lama tidak dihapus. Gunakan `npm run seed -- --reset` hanya jika memang ingin menghapus data.

Jumlah setelah seed pada database kosong:

| Koleksi | Dokumen |
| --- | ---: |
| users | 2 |
| movies | 8 |
| cinemas | 3 |
| studios | 6 |
| schedules | 90 |
| seats | 7200 |
| promos | 5 |
| orders | 0 |
| payments | 0 |
| points | 0 |

Koleksi `seats` menyimpan 80 kursi untuk setiap jadwal (8 baris × 10 kolom), dengan status `tersedia` atau `dipesan`. Koleksi `points` menyimpan riwayat perubahan poin; saldo saat ini tetap berada di `users.poin`.

Uji health server di `http://localhost:5000/api/health`. Jumlah dokumen per koleksi dapat dilihat di `http://localhost:5000/api/dev/stats` saat `NODE_ENV=development`:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
Invoke-RestMethod http://localhost:5000/api/dev/stats
```

Respons sukses menggunakan format `{ "success": true, "message": "...", "data": { ... } }`. Konfigurasi backend berada di `backend/.env`; contoh URI MongoDB lokal tersedia di `backend/.env.example`.

## Kontrak endpoint backend

Skema database saat ini memakai koleksi `users`, `movies`, `cinemas`, `studios`, `schedules`, `seats`, `orders`, `payments`, `promos`, dan `points`. Studio direferensikan oleh jadwal. Saldo poin ada di user dan riwayatnya disimpan di `points`. Autentikasi/profil, CRUD film/bioskop/studio/jadwal/promo, denah kursi, validasi promo, pemesanan, simulasi pembayaran, pembatalan, serta riwayat poin tersedia. Pembayaran tidak memakai gateway; tidak ada pencairan poin menjadi uang.

Path di bawah ditambahkan ke `VITE_API_URL`. Bentuk response yang tercantum di tabel adalah isi `data`; setiap respons sukses dibungkus dalam `{ "success": true, "message": "...", "data": ... }`. Identitas pengguna untuk endpoint `/me` dan data pelanggan ditentukan dari JWT `Authorization: Bearer <token>`.

| Method | Path | Body/query | Response yang diharapkan |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | `{ "email": "user@mail.com", "password": "..." }` | `{ "token": "jwt", "user": { "id": "...", "name": "...", "email": "...", "role": "pelanggan", "points": 0 } }` |
| `POST` | `/auth/register` | `{ "name": "...", "email": "...", "password": "..." }` | Bentuk sama dengan login |
| `GET` | `/auth/me` | Header `Authorization: Bearer <token>` | Objek user |
| `PATCH` | `/users/me` | `{ "name": "...", "email": "..." }` | Objek user terbaru |
| `PATCH` | `/users/me/password` | `{ "currentPassword": "...", "newPassword": "..." }` | `null` |
| `GET` | `/movies?q=&genre=&page=&limit=` | Filter pencarian dan pagination | `{ items: [...], pagination: { page, limit, total, totalPages } }` |
| `GET` | `/movies/:id` | — | Objek film |
| `POST` | `/movies` | Data film tanpa `id` | Film yang dibuat |
| `PUT` | `/movies/:id` | Field film yang diubah | Film terbaru |
| `DELETE` | `/movies/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/cinemas` | — | Array `{ id, name, city, address }` |
| `GET` | `/cinemas/:id` | — | Objek bioskop |
| `POST` | `/cinemas` | `{ "name": "...", "city": "...", "address": "..." }` | Bioskop yang dibuat |
| `PUT` | `/cinemas/:id` | Field bioskop yang diubah | Bioskop terbaru |
| `DELETE` | `/cinemas/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/studios?cinemaId=:id` | Query `cinemaId` opsional | Array `{ id, cinemaId, name, type, rows, seatsPerRow }` |
| `GET` | `/studios/:id` | — | Objek studio |
| `POST` | `/studios` | `{ "cinemaId": "...", "name": "...", "type": "REGULAR", "rows": 8, "seatsPerRow": 10 }` | Studio yang dibuat |
| `PUT` / `PATCH` | `/studios/:id` | Field studio yang diubah | Studio terbaru |
| `DELETE` | `/studios/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/schedules?movieId=&date=&cinemaId=` | Filter query opsional | Jadwal 5 hari ke depan; tiap jadwal berisi `bookingOpen` |
| `GET` | `/schedules/:id` | — | Objek jadwal |
| `GET` | `/schedules/:id/seats` | — | Denah `baris` × `kursi`; status setiap kursi `tersedia` atau `terisi` |
| `POST` | `/schedules` | `{ "movieId": "...", "cinemaId": "...", "studioId": "...", "date": "YYYY-MM-DD", "time": "HH:mm", "price": 50000 }` | Jadwal yang dibuat |
| `PUT` | `/schedules/:id` | Field jadwal yang diubah | Jadwal terbaru |
| `DELETE` | `/schedules/:id` | — | `{ "id": "...", "deleted": true }` |
| `GET` | `/promos` | — | Array promo aktif (admin dapat melihat semua) |
| `GET` | `/promos/:code` | — | Detail promo aktif (promo nonaktif hanya untuk admin) |
| `POST` | `/promos/validate` | Bearer token pelanggan; `{ "scheduleId": "...", "kursi": ["A1"], "kodePromo": "HEMAT10", "gunakanPoin": 0 }` | Rincian subtotal, diskon, poin, dan total |
| `POST` | `/promos` | Data promo tanpa `id` | Promo yang dibuat |
| `PUT` | `/promos/:id` | Field promo yang diubah | Promo terbaru |
| `DELETE` | `/promos/:id` | — | `{ "id": "...", "deleted": true }` |
| `POST` | `/orders` | Bearer token pelanggan; `{ "scheduleId": "...", "kursi": ["A1"], "kodePromo": "HEMAT10", "gunakanPoin": 0 }` | Pesanan `menunggu_pembayaran` dengan `kodeTiket` |
| `GET` | `/orders/me?status=menunggu_pembayaran` | Bearer token pelanggan; `status` opsional | Riwayat pesanan milik pengguna |
| `POST` | `/orders/:id/pay` | Bearer token pemilik; `{ "metode": "QRIS_SIMULASI" }` | Pembayaran berhasil dan order `dibayar` |
| `PATCH` | `/orders/:id/cancel` | Bearer token pemilik | Order `dibatalkan`; poin pengembalian 50% |
| `GET` | `/orders/:id` | Bearer token pemilik pesanan atau admin | Detail pesanan |
| `GET` | `/points/me` | Bearer token pengguna | Saldo dan riwayat poin sendiri |
| `GET` | `/admin/stats` | Bearer token admin | Statistik film, pengguna, pesanan hari ini, pendapatan pembayaran berhasil, dan film terlaris |
| `GET` | `/admin/orders?status=&tanggal=&page=&limit=` | Bearer token admin; tanggal `YYYY-MM-DD` | Daftar pesanan dengan pagination |
| `GET` | `/admin/payments?status=&tanggal=&page=&limit=` | Bearer token admin; tanggal `YYYY-MM-DD` | Daftar pembayaran dengan pagination |
| `GET` | `/admin/users` | Bearer token admin | Daftar pengguna tanpa password |
| `PATCH` | `/admin/users/:id/role` | Bearer token admin; `{ "role": "pelanggan" }` atau `{ "role": "admin" }` | Pengguna dengan role terbaru |

Filter `tanggal` memakai hari UTC. Pembayaran yang dibuat setelah dukungan timestamp ini memiliki `createdAt` untuk filter tanggal; data pembayaran lama yang tidak memiliki waktu pencatatan tidak dapat dicocokkan dengan filter tanggal.

### Contoh request CRUD di Postman

Gunakan base URL `http://localhost:5000/api`. Untuk mendapatkan token admin, kirim `POST /auth/login` dengan `admin@mail.com` / `admin123`, lalu gunakan `data.token` sebagai Bearer Token pada semua request `POST`, `PUT`, `PATCH`, dan `DELETE`. ID untuk request detail/update/delete diambil dari `data.id` response create. Semua body memakai **Body → raw → JSON**.

| Resource | Baca publik | Buat (POST; body contoh) | Ubah (PUT atau PATCH) | Hapus |
| --- | --- | --- | --- | --- |
| Movie | `GET /movies?q=langit&genre=Keluarga&page=1&limit=5` atau `GET /movies/:id` | `POST /movies`<br>`{ "title": "Film Uji", "genre": ["Drama"], "durationMinutes": 100, "rating": 7.5, "posterUrl": "", "synopsis": "Sinopsis film uji.", "status": "tayang" }` | `PUT /movies/:id`<br>`{ "synopsis": "Sinopsis yang diperbarui." }` | `DELETE /movies/:id` |
| Cinema | `GET /cinemas` atau `GET /cinemas/:id` | `POST /cinemas`<br>`{ "name": "BIOSKOIN Cabang Uji", "city": "Palembang", "address": "Jl. Contoh No. 1" }` | `PATCH /cinemas/:id`<br>`{ "city": "Jakarta" }` | `DELETE /cinemas/:id` |
| Studio | `GET /studios?cinemaId=:id` atau `GET /studios/:id` | `POST /studios`<br>`{ "cinemaId": "{{cinemaId}}", "name": "Studio Uji", "type": "REGULAR", "rows": 8, "seatsPerRow": 10 }` | `PUT /studios/:id`<br>`{ "type": "PREMIUM" }` | `DELETE /studios/:id` |
| Schedule | `GET /schedules?movieId=:id&date=YYYY-MM-DD&cinemaId=:id` atau `GET /schedules/:id` | `POST /schedules`<br>`{ "movieId": "{{movieId}}", "cinemaId": "{{cinemaId}}", "studioId": "{{studioId}}", "date": "{{tanggalDalam5Hari}}", "time": "23:00", "price": 50000 }` | `PATCH /schedules/:id`<br>`{ "price": 55000 }` | `DELETE /schedules/:id` |
| Promo | `GET /promos` atau `GET /promos/:code` | `POST /promos`<br>`{ "code": "UJI10", "name": "Diskon Uji", "type": "discount", "value": 10, "minSeats": 1, "validFrom": "2026-11-29T00:00:00.000Z", "validUntil": "2027-12-31T23:59:59.000Z", "description": "Promo untuk pengujian", "active": true }` | `PUT /promos/:id`<br>`{ "active": false }` | `DELETE /promos/:id` |

Untuk tes validasi jadwal, coba `date` hari ke-5 (harus `400`) dan buat dua jadwal bertumpang-tindih pada studio yang sama (jadwal kedua harus `409`). `bookingOpen` bernilai `false` jika waktu mulai kurang dari 10 menit lagi atau sudah lewat. Promo nonaktif tidak terlihat pada GET publik, tetapi dapat dibaca admin. Penghapusan movie/studio/cinema yang masih dipakai jadwal aktif ditolak dengan `409`.

### Pengujian kursi dan pemesanan

Login sebagai pelanggan (`pelanggan@mail.com` / `123456`) dan gunakan token sebagai Bearer pada request berikut. Ambil `scheduleId` dari `GET /schedules`; untuk `GET /schedules/:id/seats`, setiap baris berisi kursi berstatus `tersedia` atau `terisi`. Validasi promo dan buat pesanan dengan body yang sama:

```json
{
  "scheduleId": "ID_JADWAL",
  "kursi": ["A1", "A2"],
  "kodePromo": "HEMAT10",
  "gunakanPoin": 0
}
```

`kodePromo` dan `gunakanPoin` boleh dihilangkan. Pesanan membatasi pilihan 1–6 kursi, memeriksa saldo poin, dan menutup booking tepat sebelum film dimulai dalam 10 menit. Poin baru dikurangi dan dicatat ke riwayat saat pembayaran berhasil. Bila kursi yang sama dipesan bersamaan, hanya satu request berhasil; request lainnya mendapat `409` dengan pesan `Kursi sudah dipesan`. Order yang belum dibayar setelah 15 menit otomatis menjadi `kedaluwarsa` dan kursinya dilepas. Pembayaran simulasi dan pembatalan tidak menghubungi payment gateway.

Untuk mensimulasikan pembayaran, gunakan **POST** `/orders/ID_PESANAN/pay` dengan body:

```json
{
  "metode": "QRIS_SIMULASI"
}
```

Order yang sudah dibayar dapat dibatalkan sebelum jadwal mulai dengan **PATCH** `/orders/ID_PESANAN/cancel`. Sistem mengembalikan 50% dari nominal pembayaran sebagai poin, bukan uang. **GET** `/points/me` menampilkan saldo dan riwayat masuk/keluar. Poin tidak dapat dicairkan menjadi uang.

Untuk menguji rumus promo, batas 10 menit, denah, rollback kursi, pembayaran, pembatalan, poin, kedaluwarsa, dan dua request bersamaan terhadap MongoDB lokal, jalankan dari folder `backend` saat MongoDB hidup:

```powershell
npm run test:booking
```

Skrip membuat data uji sementara lalu menghapusnya.

### Pengujian autentikasi melalui Postman

Jalankan backend (`cd backend; npm run dev`), lalu buat request dengan base URL `http://localhost:5000/api`. Contoh akun dari seed: `admin@mail.com` / `admin123` dan `pelanggan@mail.com` / `123456`.

| Request | Header/body | Hasil yang diharapkan |
| --- | --- | --- |
| `POST /auth/register` | JSON: `{ "name": "Pelanggan Uji", "email": "uji@example.com", "password": "rahasia123" }` | `201`; token dan user role `pelanggan`, tanpa password |
| `POST /auth/register` gagal | JSON: `{ "name": "Uji", "email": "email-salah", "password": "123" }` | `400`; pesan validasi email atau password |
| `POST /auth/register` duplikat | Kirim email yang sudah terdaftar | `409`; `Email sudah terdaftar` |
| `POST /auth/login` | JSON: `{ "email": "pelanggan@mail.com", "password": "123456" }` | `200`; token dan data user tanpa password |
| `POST /auth/login` gagal | Password salah | `401`; `Email atau password salah` |
| `GET /auth/me` | Header `Authorization: Bearer <token login>` | `200`; data user aktif |
| `GET /auth/me` token hilang | Hapus header Authorization | `401`; `Token tidak ditemukan...` |
| `GET /auth/me` token tidak valid | `Authorization: Bearer bukan-token` | `401`; `Token tidak valid.` |
| `GET /auth/me` token kedaluwarsa | Gunakan JWT kedaluwarsa | `401`; `Token sudah kedaluwarsa...` |
| `PATCH /users/me` | Bearer token; JSON: `{ "name": "Nama Baru", "email": "baru@example.com" }` | `200`; profil terbaru |
| `PATCH /users/me` gagal | Bearer token; gunakan format email salah atau email milik user lain | `400` atau `409` |
| `PATCH /users/me/password` | Bearer token; JSON: `{ "currentPassword": "123456", "newPassword": "passwordBaru" }` | `200`; password diperbarui |
| `PATCH /users/me/password` gagal | Password lama salah | `400`; `Password lama tidak sesuai` |
| `PATCH /users/me/password` gagal | Password baru kurang dari 6 karakter | `400`; pesan validasi |
| `GET /dev/admin-check` sebagai pelanggan | Bearer token pelanggan | `403`; `Akses ditolak...` |
| `GET /dev/admin-check` sebagai admin | Bearer token admin | `200`; akses admin terverifikasi |

Untuk tes token kedaluwarsa, dari folder `backend` jalankan perintah ini dan salin hasilnya sebagai Bearer token di Postman. Perintah membaca `JWT_SECRET` dari `.env` lokal:

```powershell
node --input-type=module -e "import 'dotenv/config'; import jwt from 'jsonwebtoken'; console.log(jwt.sign({ id: 'expired-test' }, process.env.JWT_SECRET, { expiresIn: '-1s' }))"
```

`/dev/admin-check` hanya tersedia ketika `NODE_ENV=development`; route ini untuk pengujian middleware, bukan route fitur admin.

Respons error memakai format `{ "success": false, "message": "...", "data": null }` dengan status HTTP yang sesuai. Backend tetap wajib memvalidasi harga, promo, poin, jadwal, ketersediaan kursi, dan role admin; nilai checkout dari frontend tidak boleh dipercaya sebagai sumber kebenaran.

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
