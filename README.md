# DevLog

DevLog adalah aplikasi pencatatan belajar pribadi. Pengguna dapat menyimpan catatan manual, mengelompokkan catatan dalam folder/tag, mengikuti learning path, mencatat durasi belajar dengan stopwatch, serta mengatur jadwal dan tenggat. Data disimpan di MongoDB Atlas melalui REST API Express.

**Akses aplikasi:** [DevLog di Vercel](https://devlog-delta-three.vercel.app/)

UI dan backend tersedia pada alamat yang sama. Aplikasi versi ini belum memakai login; pengunjung mengakses data bersama.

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

Versi dependency terpasang dicatat dalam `package-lock.json`. Berkas pengujian, collection Postman, dan workflow disimpan lokal dan tidak disertakan dalam repository ini.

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
| GET | `/notes` | Menampilkan catatan; filter `tagId`, `untagged=true/false`, dan `understanding` |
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
| GET | `/paths?type=personal` | Menampilkan path pribadi; tipe default adalah personal |
| GET | `/paths?type=template` | Menampilkan template path bawaan |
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
| GET | `/events` | Menampilkan event; filter opsional `month` dan `type` |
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

## Deployment

Proyek Vercel `devlog` pada workspace `adrianbw28-7013` terhubung ke repository ini. Push ke branch `main` memicu deployment produksi. UI dan API dapat langsung diakses melalui [DevLog](https://devlog-delta-three.vercel.app/).

Environment Vercel memerlukan `MONGODB_URI`; `MONGODB_DB` opsional dengan default `devlog`. File `.env` lokal tidak ikut dikirim lewat GitHub. Cluster Atlas harus mengizinkan koneksi dari server hosting. Deployment saat ini menggunakan aturan jaringan Atlas `0.0.0.0/0` yang disetujui pemilik; autentikasi database tetap wajib.

GitHub Pages merupakan pratinjau statis dan tidak menjalankan Express. Workflow Pages tidak disertakan di repository; gunakan URL Vercel untuk aplikasi dengan backend.
