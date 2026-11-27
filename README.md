# DevLog

DevLog adalah aplikasi pencatatan belajar pribadi. Pengguna dapat menyimpan catatan manual, mengelompokkan catatan dalam folder/tag, mengikuti learning path, mencatat durasi belajar dengan stopwatch, serta mengatur jadwal dan tenggat. Catatan, learning path, dan jadwal dapat dicari berdasarkan kata kunci serta difilter dan diurutkan. Data disimpan di MongoDB Atlas melalui REST API Express.

**Akses aplikasi:** [DevLog di Vercel](https://devlog-delta-three.vercel.app/)

UI dan backend tersedia pada alamat yang sama. Aplikasi versi ini belum memakai login; pengunjung mengakses data bersama.

## Fitur aplikasi

- Catatan belajar dengan folder/tag dan status pemahaman.
- Learning path dengan langkah belajar, checklist, dan tenggat.
- Stopwatch untuk mencatat durasi sesi belajar.
- Kalender riwayat belajar, jadwal, dan tenggat.
- Pencarian (search) pada catatan, learning path, dan jadwal.
- Filter status pemahaman, asal path, jenis jadwal, dan rentang tanggal.
- Pengurutan berdasarkan tanggal atau judul melalui ikon filter.
- Tema terang dan gelap dengan animasi pergantian tema.

Cara memakai pencarian dan parameter API tersedia di [Pencarian](#pencarian).

## Teknologi dan dependencies

| Teknologi/dependency | Fungsi |
| --- | --- |
| Node.js | Runtime JavaScript untuk backend; pengembangan lokal menggunakan Node.js 24 |
| Express 5 | HTTP server, routing REST API, dan penyajian UI statis |
| Mongoose 9 | Schema, validasi model, index, transaksi, dan akses MongoDB |
| MongoDB Atlas | Database online untuk notes, tags, paths, events, dan sessions |
| dotenv 18 | Memuat konfigurasi environment lokal |
| HTML, CSS, JavaScript modules | Antarmuka browser tanpa framework frontend |
| Vercel | Hosting UI dan backend Express |
| Supertest dan Newman | Dependencies development untuk pengujian lokal |

Versi dependency terpasang dicatat dalam `package-lock.json`. Berkas pengujian otomatis dan workflow disimpan lokal. Collection Postman tersedia di [`postman/DevLog.postman_collection.json`](postman/DevLog.postman_collection.json), beserta ringkasan hasil pengujian di [`postman/verification-summary.json`](postman/verification-summary.json).

Untuk menguji API, import collection ke Postman dan atur variabel `baseUrl` (default `http://127.0.0.1:3000/api`). Jalankan server menggunakan database pengujian terpisah, pastikan tidak ada sesi aktif, lalu jalankan collection melalui Collection Runner. Collection membuat, mengubah, dan menghapus data uji; sebagian data hasil sesi dan path dipertahankan untuk demonstrasi. Ringkasan hasil yang disertakan berasal dari pengujian pada 27 November 2026.

## Instalasi dan menjalankan server

Prasyarat: Node.js 24, npm, dan cluster MongoDB Atlas yang aktif. Siapkan database user dan izinkan IP komputer melalui Network Access Atlas.

```bash
git clone https://github.com/Aren-Bell/devlog.git
cd devlog
npm ci
```

Salin `.env.example` menjadi `.env`. Pada PowerShell:

```powershell
Copy-Item .env.example .env
```

Isi `.env` sesuai cluster milik sendiri:

```dotenv
PORT=3000
HOST=127.0.0.1
MONGODB_DB=devlog
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER/devlog
DNS_SERVERS=
```

Ganti placeholder URI dengan connection string Atlas dan encode karakter khusus pada username/password sesuai format URI. Jangan commit kredensial. `MONGODB_URI` sudah mencakup username/password; variabel terpisah untuk keduanya tidak diperlukan kode.

`DNS_SERVERS` bersifat opsional. Jika resolver lokal gagal melakukan lookup SRV, isi `1.1.1.1,8.8.8.8`. Pengaturan ini hanya memengaruhi resolver proses Node.

```bash
npm start
```

Untuk development dengan reload server saat source berubah:

```bash
npm run dev
```

Buka [http://127.0.0.1:3000](http://127.0.0.1:3000). Server lokal menerima request setelah Atlas tersambung, index disiapkan, dan template Backend Basic tersedia. UI menggunakan API same-origin. Loader environment membaca `.env`, lalu `atlas-credentials.env` di folder proyek atau induknya jika tersedia, tanpa menimpa nilai yang sudah diatur.

## Endpoint API

Base URL lokal: `http://127.0.0.1:3000/api`
Base URL online: `https://devlog-delta-three.vercel.app/api`

Request body menggunakan JSON dan header `Content-Type: application/json`. Respons sukses berbentuk `{ "data": ..., "message": "..." }`; respons error berisi `message` dan dapat menyertakan `errors`. ID memakai MongoDB ObjectId, tanggal memakai `YYYY-MM-DD`, bulan memakai `YYYY-MM`, dan durasi memakai integer detik.

### Catatan

| HTTP Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/notes` | Membuat catatan manual |
| GET | `/notes` | Menampilkan catatan; pencarian `search`; filter `tagId`, `untagged=true/false`, `understanding`, `from`, `to`, serta pengurutan `sort` |
| GET | `/notes/:id` | Mengambil detail catatan |
| PATCH | `/notes/:id` | Mengubah field catatan |
| DELETE | `/notes/:id` | Menghapus catatan |

`untagged=true` memilih catatan tanpa folder; `untagged=false` memilih catatan berfolder. Contoh body pembuatan catatan:

```json
{
  "title": "Latihan CRUD Express",
  "tagId": null,
  "studyDate": "2026-11-27",
  "durationSeconds": 900,
  "content": "Mempelajari routing dan validasi request.",
  "understanding": "perlu_latihan"
}
```

Tanggal catatan tidak boleh di masa depan. Status pemahaman: `belum_paham`, `perlu_latihan`, atau `sudah_paham`.

### Folder/tag dan learning path

| HTTP Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/tags` | Menampilkan daftar folder/tag |
| POST | `/tags` | Membuat folder dengan body `name` |
| DELETE | `/tags/:id` | Menghapus folder mandiri; catatan dipertahankan tanpa tag |
| GET | `/paths?type=personal` | Menampilkan path pribadi; mendukung `search`, `origin`, dan `sort`; tipe default adalah personal |
| GET | `/paths?type=template` | Menampilkan template path bawaan; mendukung `search` |
| GET | `/paths/:id` | Mengambil detail path dan langkahnya |
| POST | `/paths` | Membuat path pribadi beserta folder otomatis |
| POST | `/paths/:id/start` | Mengikuti template menjadi path pribadi |
| PATCH | `/paths/:id` | Mengubah deskripsi, tenggat, atau struktur langkah sesuai aturan path |
| PATCH | `/paths/:id/steps/:stepId` | Mengubah checklist atau judul/target langkah pada path sendiri |
| DELETE | `/paths/:id` | Menghapus path pribadi; catatan dipertahankan tanpa relasi path/folder |

Body path: `title`, `description` opsional, `deadline` opsional/null, dan `steps: [{title, goal}]`. Struktur langkah terkunci setelah path dipakai memulai sesi. Isi path dari template terkunci; checklist dan tenggat tetap bisa diubah. Path dengan sesi aktif tidak dapat dihapus.

### Jadwal, kalender, dan dashboard

| HTTP Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/events` | Membuat jadwal atau tenggat mandiri |
| GET | `/events` | Menampilkan event; pencarian `search`; filter opsional `month`, `type`, `from`, `to`, serta pengurutan `sort` |
| GET | `/events/:id` | Mengambil detail event |
| PATCH | `/events/:id` | Mengubah event |
| DELETE | `/events/:id` | Menghapus event |
| GET | `/calendar?month=2026-11` | Menggabungkan riwayat belajar, tenggat path, dan event pada bulan tertentu |
| GET | `/dashboard` | Mengambil sesi aktif, aktivitas terbaru, serta tenggat mendatang/terlewat |
| GET | `/health` | Memeriksa status aplikasi |

Body event: `title`, `date`, `type` (`schedule` atau `deadline`), dan `description` opsional.

### Sesi belajar

| HTTP Method | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/sessions` | Memulai sesi bebas atau sesi dari langkah path |
| GET | `/sessions/active` | Mengambil sesi berjalan/dijeda, atau null |
| PATCH | `/sessions/:id/pause` | Menjeda sesi |
| PATCH | `/sessions/:id/resume` | Melanjutkan sesi |
| PATCH | `/sessions/:id/heartbeat` | Memperbarui penanda sesi masih berjalan |
| POST | `/sessions/:id/finish` | Menyimpan hasil sesi menjadi catatan |
| DELETE | `/sessions/:id` | Membatalkan sesi tanpa membuat catatan |

Sesi bebas menerima `title` dan `tagId` opsional; sesi path menerima `pathId` dan `stepId`. Hanya satu sesi aktif diperbolehkan. Jeda sesi sebelum finish; body finish berisi `content` opsional dan `understanding`. Durasi dihitung server. Heartbeat dikirim tiap lima menit; sesi yang kehilangan heartbeat lebih dari enam menit dijeda pada request berikutnya.


## Pencarian

Halaman Catatan, Learning Path, dan Jadwal menyediakan kolom pencarian dengan tombol Cari dan Reset. Pencarian tidak membedakan huruf besar/kecil, memakai kata kunci literal (bukan regex), dan dibatasi 150 karakter. Catatan mencari judul/isi, path mencari nama/deskripsi/judul langkah/target langkah, dan jadwal mencari judul/keterangan.

Contoh: `GET /api/notes?search=express`, `GET /api/paths?type=personal&search=mongodb`, dan `GET /api/events?search=belajar&month=2026-11`. Search dapat digabungkan dengan filter yang tersedia. Kata kunci kosong menampilkan data tanpa batasan pencarian; hasil tidak ditemukan mengembalikan array kosong dengan status 200. Pada halaman Catatan utama, search mencakup semua folder; di dalam folder, search dibatasi ke folder tersebut.

Collection Postman mencakup request search tambahan; ringkasan 27 November 2026 merekam pengujian sebelum fitur search ditambahkan.

### Filter dan pengurutan

Tekan ikon filter di dalam kolom pencarian untuk memilih filter dan urutan melalui popup, lalu tekan Terapkan. Titik kecil pada ikon menandakan ada filter atau urutan yang sedang diterapkan. Tombol Cari menjalankan kata kunci beserta filter yang dipilih. Reset mengembalikan semuanya ke kondisi awal; popup dapat ditutup dengan Tutup, Escape, atau klik di luar popup.

| Halaman | Filter | Urutan |
| --- | --- | --- |
| Catatan | `understanding`, `from`, `to` (tanggal belajar) | `newest` (default), `oldest`, `title` |
| Learning Path | `origin=custom` (buatan sendiri) atau `origin=builtin` (bawaan) | `newest` (default), `oldest`, `title` |
| Jadwal & tenggat | `type=schedule/deadline`, `from`, `to` | `oldest` (tanggal terdekat, default), `newest` (terjauh), `title` |

Rentang tanggal memakai `YYYY-MM-DD`, inklusif; tanggal awal setelah tanggal akhir ditolak dengan 400. Filter bulan event tetap dapat digabungkan dengan rentang tanggal. Parameter `type=personal` pada API path memilih koleksi path yang dijalani; ini mencakup path buatan sendiri dan salinan template yang diikuti. Gunakan `origin` untuk menyaring asalnya. Path dengan `sourceTemplateId` tetap ditampilkan sebagai **Path bawaan** setelah diikuti; path yang dibuat sendiri ditampilkan sebagai **Path pribadi**. `type=template` memilih katalog template yang dapat diikuti.

Contoh filter gabungan dengan pengurutan:

```http
GET /api/notes?search=express&understanding=perlu_latihan&from=2026-11-01&to=2026-11-28&sort=oldest
GET /api/paths?type=personal&origin=custom&sort=title
GET /api/events?type=deadline&from=2026-11-28&sort=oldest
```
