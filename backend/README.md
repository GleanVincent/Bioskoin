# BIOSKOIN Backend

REST API berbasis Express dan MongoDB untuk aplikasi BIOSKOIN. Pembayaran bersifat simulasi dan tidak memakai payment gateway.

## Persyaratan

- Node.js 20 LTS atau lebih baru
- MongoDB Community Server 6.0 atau lebih baru
- npm

## Instalasi lokal

Jalankan dari root repository di PowerShell:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` sebelum menjalankan server:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/bioskoin
JWT_SECRET=ganti_dengan_secret_acak_minimal_32_karakter
JWT_EXPIRES_IN=1d
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Gunakan secret JWT acak yang kuat dan jangan commit file `.env`. `CLIENT_URL` harus sesuai origin frontend.

## MongoDB lokal dan seed

Pastikan service MongoDB berjalan pada komputer lokal. URI default membuat atau memakai database `bioskoin` pada MongoDB lokal.

Jika MongoDB Community dipasang sebagai Windows service, cek dan jalankan dari PowerShell:

```powershell
Get-Service MongoDB
Start-Service MongoDB
```

Jika nama service berbeda, gunakan nama yang ditampilkan oleh `Get-Service`.

```powershell
cd backend
npm run seed
npm run dev
```

Seed mempertahankan data yang sudah ada dan menambahkan data demo secara idempotent. Akun demo:

- Admin: `admin@mail.com` / `admin123`
- Pelanggan: `pelanggan@mail.com` / `123456`

Untuk menghapus seluruh koleksi BIOSKOIN lokal lalu mengisi ulang data demo, jalankan `npm run seed -- --reset` hanya jika penghapusan data memang diinginkan. Perintah ini destruktif.

Health check: `http://localhost:5000/api/health`.

## Audit dan pembersihan database lokal

Jalankan dari root repository:

```powershell
npm --prefix backend run cleanup
npm --prefix backend run cleanup -- --execute
```

Tanpa argumen, skrip `src/scripts/cleanup.js` berjalan dalam mode `--dry-run` dan hanya menampilkan rencana serta hasil audit. `--execute` hanya diizinkan untuk MongoDB lokal dengan `NODE_ENV` non-production. Hentikan server API dan buat backup database sebelum menjalankannya.

Mode eksekusi menghapus pembayaran dan riwayat poin yang kehilangan referensi wajib, serta kursi dari jadwal yang sudah tidak ada. Order menunggu pembayaran lebih dari 15 menit diubah menjadi `kedaluwarsa`; kursi yang tertinggal pada order batal/kedaluwarsa atau order yang hilang dilepas kembali. Duplikat, order yatim, dan data tidak terpakai lainnya hanya dilaporkan untuk peninjauan manual, tidak dihapus otomatis. Skrip menampilkan jumlah penghapusan/perubahan per koleksi dan menjalankan audit ulang setelah eksekusi.

## Autentikasi dan keamanan

Endpoint bertanda **Admin** memerlukan Bearer token dengan role `admin`; endpoint bertanda **Pelanggan** memerlukan role `pelanggan`. Endpoint pemilik hanya menerima resource milik token tersebut. Sebagian endpoint baca bersifat publik.

Helmet mengatur HTTP security headers. `/api/auth` membatasi hingga 20 request per 15 menit per alamat IP. Request JSON dibatasi hingga 100 KB dan input body, query, parameter dibersihkan dari key MongoDB operator. Error memakai bentuk konsisten:

```json
{
  "success": false,
  "message": "Validasi input gagal: ...",
  "data": null
}
```

Validasi request menggunakan `express-validator`; validasi aturan domain tetap dijalankan oleh controller dan model.

## Daftar endpoint

Semua path relatif terhadap `http://localhost:5000/api`. Respons sukses dibungkus dalam `{ "success": true, "message": "...", "data": ... }`.

| Method | Path | Akses | Deskripsi |
| --- | --- | --- | --- |
| `GET` | `/health` | Publik | Status server |
| `POST` | `/auth/register` | Publik | Daftar pelanggan |
| `POST` | `/auth/login` | Publik | Login dan memperoleh JWT |
| `GET` | `/auth/me` | Bearer token | Profil token aktif |
| `PATCH` | `/users/me` | Bearer token | Ubah nama/email |
| `PATCH` | `/users/me/password` | Bearer token | Ubah password |
| `GET` | `/movies?q=&genre=&page=&limit=` | Publik | Daftar film terfilter dan berpaginasi |
| `GET` | `/movies/:id` | Publik | Detail film |
| `POST` | `/movies` | Admin | Tambah film |
| `PUT`, `PATCH` | `/movies/:id` | Admin | Ubah film |
| `DELETE` | `/movies/:id` | Admin | Hapus film yang tidak dipakai jadwal aktif |
| `GET` | `/cinemas` | Publik | Daftar bioskop |
| `GET` | `/cinemas/:id` | Publik | Detail bioskop |
| `POST` | `/cinemas` | Admin | Tambah bioskop |
| `PUT`, `PATCH` | `/cinemas/:id` | Admin | Ubah bioskop |
| `DELETE` | `/cinemas/:id` | Admin | Hapus bioskop yang tidak dipakai |
| `GET` | `/studios?cinemaId=` | Publik | Daftar studio |
| `GET` | `/studios/:id` | Publik | Detail studio |
| `POST` | `/studios` | Admin | Tambah studio |
| `PUT`, `PATCH` | `/studios/:id` | Admin | Ubah studio |
| `DELETE` | `/studios/:id` | Admin | Hapus studio yang tidak dipakai jadwal aktif |
| `GET` | `/schedules?movieId=&cinemaId=&date=` | Publik | Daftar jadwal |
| `GET` | `/schedules/:id` | Publik | Detail jadwal |
| `GET` | `/schedules/:id/seats` | Publik | Denah dan status kursi |
| `POST` | `/schedules` | Admin | Buat jadwal dan kursi |
| `PUT`, `PATCH` | `/schedules/:id` | Admin | Ubah jadwal |
| `DELETE` | `/schedules/:id` | Admin | Hapus jadwal tanpa order |
| `GET` | `/promos` | Publik | Daftar promo aktif |
| `GET` | `/promos/:code` | Publik/Admin | Detail promo |
| `POST` | `/promos/validate` | Pelanggan | Hitung promo dan checkout |
| `POST` | `/promos` | Admin | Tambah promo |
| `PUT`, `PATCH` | `/promos/:id` | Admin | Ubah promo |
| `DELETE` | `/promos/:id` | Admin | Hapus promo |
| `POST` | `/orders` | Pelanggan | Buat order `menunggu_pembayaran`; body `{ "scheduleId": "...", "kursi": ["A1"], "kodePromo": "...", "gunakanPoin": 0 }` |
| `GET` | `/orders/me?status=` | Pelanggan | Daftar order milik sendiri |
| `GET` | `/orders/:id` | Pemilik/Admin | Detail order |
| `POST` | `/orders/:id/pay` | Pemilik | Simulasi pembayaran, body `{ "metode": "QRIS_SIMULASI" }` |
| `PATCH` | `/orders/:id/cancel` | Pemilik | Batalkan order dibayar sebelum jadwal mulai |
| `GET` | `/points/me` | Bearer token | Saldo dan riwayat poin sendiri |
| `GET` | `/admin/stats` | Admin | Total film/pengguna, order hari ini, total pembayaran berhasil, film terlaris |
| `GET` | `/admin/orders?status=&tanggal=&page=&limit=` | Admin | Daftar order dengan filter dan pagination |
| `GET` | `/admin/payments?status=&tanggal=&page=&limit=` | Admin | Daftar pembayaran dengan filter dan pagination |
| `GET` | `/admin/users` | Admin | Daftar pengguna tanpa password |
| `PATCH` | `/admin/users/:id/role` | Admin | Ubah role ke `pelanggan` atau `admin` |
| `GET` | `/dev/stats` | Development | Jumlah dokumen per koleksi |
| `GET` | `/dev/admin-check` | Admin, development | Verifikasi akses admin |

Filter `tanggal` admin memakai format `YYYY-MM-DD` dan hari UTC. Limit pagination maksimal 100. Order belum dibayar kedaluwarsa setelah 15 menit dan kursinya dilepas. Jadwal booking ditutup 10 menit sebelum mulai. Pembatalan mengembalikan 50% nominal pembayaran sebagai poin, bukan uang.

## Menjalankan pengujian

Jalankan dari root repository:

```powershell
npm --prefix backend run test:booking
npm --prefix backend run test:admin
npm --prefix backend run test:security
```

Tes booking dan admin membutuhkan MongoDB lokal yang aktif. Tes keamanan berjalan tanpa database.

## Koleksi Postman

Import `backend/postman/Bioskoin-Backend.postman_collection.json` ke Postman. Jalankan pada database yang sudah di-seed. Variabel admin default mengikuti akun demo di atas; ganti nilainya bila kredensial lokal berbeda. Collection Runner menjalankan setup promo expired, alur register/login sampai pembayaran, pembatalan, pengecekan poin, dan request kasus gagal.

## Perbedaan pemanggilan frontend

Kontrak endpoint backend pada README root mendeskripsikan route backend, tetapi beberapa service frontend yang dipakai saat `VITE_USE_MOCK=false` masih memanggil path/payload berbeda. Bagian ini sengaja dicatat agar integrasi berikutnya tidak menganggap backend sudah kompatibel penuh:

| Pemanggilan frontend | Backend saat ini | Dampak |
| --- | --- | --- |
| `bookingService.createBooking` mengirim `seats`, `promoCode`, `pointsToUse`, `paymentMethod` | `POST /orders` menerima `kursi`, `kodePromo`, `gunakanPoin`; pembayaran terpisah lewat `POST /orders/:id/pay` | Body ditolak atau checkout tidak mengikuti flow backend |
| `bookingService.getAdminBookings` memakai `GET /orders` | Admin memakai `GET /admin/orders`; pelanggan memakai `GET /orders/me` | Path frontend tidak tersedia |
| `bookingService.getTransactions` memakai `GET /transactions` | Pembayaran admin tersedia di `GET /admin/payments` | Path frontend tidak tersedia |
| `bookingService.getBookingByCode` memakai `GET /tickets/:code` | Detail order `GET /orders/:id` mencari berdasarkan ObjectId, bukan kode tiket | Endpoint lookup kode tiket belum tersedia |
| `pointService.getPointHistory` memakai `GET /points/history` dan mengharapkan array field `amount/direction/description` | `GET /points/me` mengembalikan `{ saldo, riwayat }` dengan field `jumlah/tipe/keterangan` | Path dan response shape berbeda |
| `userService.getUsers/getUserById` memakai `GET /users` dan `GET /users/:id` | Admin hanya memiliki `GET /admin/users`; tidak ada route detail per pengguna | Path frontend tidak tersedia |
| `OrdersPage` mengharapkan `result.booking` dan `result.refundedPoints` | Pembatalan mengembalikan `result.order` dan `result.poinRefund` | Response pembatalan berbeda |
| E-ticket/pesanan frontend mengharapkan `movie`, `cinema`, `studio`, `schedule`, `seats`, `code` | Order backend menampilkan `jadwal`, `kursi`, `kodeTiket` dan ID relasi | Response shape belum diadaptasi frontend |

File frontend terkait: `src/services/bookingService.js`, `src/services/pointService.js`, `src/services/userService.js`, `src/pages/OrdersPage.jsx`, dan `src/pages/TicketPage.jsx`. Tidak ada adapter frontend atau endpoint alias tambahan yang dibuat sebagai bagian dari tahap backend ini.
