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

Versi dependency terpasang dicatat dalam `package-lock.json`. Sebagian pengujian otomatis dan workflow disimpan lokal; pengujian dataset dummy tersedia melalui `npm run test:demo`. Collection Postman tersedia di [`postman/DevLog.postman_collection.json`](postman/DevLog.postman_collection.json), beserta ringkasan hasil pengujian di [`postman/verification-summary.json`](postman/verification-summary.json).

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


### Pencarian

| HTTP Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/notes?search=express` | Mencari catatan berdasarkan judul atau isi |
| GET | `/paths?type=personal&search=mongodb` | Mencari path berdasarkan nama, deskripsi, judul langkah, atau target langkah |
| GET | `/paths?type=template&search=backend` | Mencari template learning path |
| GET | `/events?search=belajar` | Mencari jadwal dan tenggat berdasarkan judul atau keterangan |

Parameter `search` menerima maksimal 150 karakter, memakai kata kunci literal, dan mengabaikan perbedaan huruf besar/kecil. Hasil kosong mengembalikan array kosong dengan status 200. Pencarian bisa digabungkan dengan filter dan pengurutan. Di UI, pencarian catatan mencakup semua folder pada halaman utama dan mengikuti folder yang sedang dibuka.

### Filter dan pengurutan

| HTTP Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/notes?understanding=perlu_latihan&from=2026-11-01&to=2026-11-28&sort=oldest` | Memfilter status pemahaman dan tanggal belajar, lalu mengurutkan catatan |
| GET | `/paths?type=personal&origin=custom&sort=title` | Memfilter asal path dan mengurutkan berdasarkan judul |
| GET | `/events?type=deadline&from=2026-11-28&sort=oldest` | Memfilter jenis dan tanggal event, lalu mengurutkan dari tanggal terdekat |

`from` dan `to` memakai format `YYYY-MM-DD` dengan batas inklusif. Rentang terbalik ditolak dengan status 400. Nilai `sort` tersedia berupa `newest`, `oldest`, dan `title`. Catatan dan path memakai urutan terbaru secara default, sedangkan event memakai tanggal terdekat.

Filter `origin` menerima `custom` untuk path buatan sendiri atau `builtin` untuk path bawaan. Parameter `type=personal` mencakup keduanya setelah diikuti, sedangkan `type=template` memilih katalog template. Filter event menerima `type=schedule` atau `type=deadline`, dan bisa digabungkan dengan `month`.

Di UI, tekan ikon filter, tentukan pilihan, lalu tekan Terapkan. Titik pada ikon menandakan filter atau urutan aktif. Reset mengembalikan pilihan awal.

## Data dummy untuk demonstrasi

Jalankan `npm run seed:demo` untuk menambahkan 18 catatan, 3 path pribadi, 12 jadwal/tenggat, dan 6 folder ke database yang dikonfigurasi di environment. Semua judul diberi awalan `Contoh:`. Tersedia ketiga status pemahaman, catatan tanpa folder, progres path yang bervariasi, serta tanggal lampau, hari ini, dan mendatang. Data yang sudah ada tidak diubah; ID tetap mencegah duplikasi saat dijalankan ulang. Proses memakai transaksi MongoDB. Jalankan `npm run test:demo` untuk memvalidasi dataset tanpa mengakses database.

Untuk preview tanpa API, tombol Muat contoh menambahkan dataset yang sama ke penyimpanan browser. Data dummy tidak otomatis dibuat saat deployment atau server dinyalakan.
