# Panduan Pembuatan & Setup Bot Telegram "Victoria"

Dokumen ini berisi panduan lengkap langkah demi langkah untuk membuat, mengonfigurasi, dan mengaktifkan **Bot Telegram Victoria** (Asisten Pendataan Lomba) menggunakan arsitektur **Google Apps Script + Google Sheets (2 Tab)**.

---

## Langkah 1: Pembuatan Bot di Telegram
Sebelum masuk ke coding, Anda perlu membuat bot baru di Telegram untuk mendapatkan token akses.

1. Buka aplikasi Telegram Anda.
2. Cari bot resmi bernama **@BotFather** dan klik **Start**.
3. Kirim perintah `/newbot` ke @BotFather.
4. Ikuti instruksi yang diberikan:
   - Masukkan **nama bot** Anda (contoh: `Victoria Lomba Bot`).
   - Masukkan **username bot** Anda (harus diakhiri dengan kata `bot`, contoh: `victoria_lomba_bot`).
5. Setelah berhasil, @BotFather akan mengirimkan pesan berisi **HTTP API Token** (Token Bot). Salin dan simpan token ini.

---

## Langkah 2: Mendapatkan Group Chat ID & Folder ID Google Drive

Agar bot bisa mengirim pesan ke grup Telegram Anda dan mengunggah foto bukti ke Google Drive, Anda membutuhkan ID berikut:

### A. Mendapatkan Group Chat ID
1. Buat grup baru di Telegram dan masukkan anggota Anda.
2. Undang (Add) bot Anda (**@username_bot_Anda**) ke dalam grup tersebut.
3. Jadikan bot Anda sebagai **Administrator** grup dengan izin mengirim dan membaca pesan.
4. Undang bot pihak ketiga seperti **@RawDataBot** ke dalam grup Anda sementara waktu.
5. Bot tersebut akan mengirimkan informasi mentah (raw data) grup. Cari baris `"id": -100xxxxxxxxx` (ID grup Telegram selalu diawali dengan tanda minus `-` dan biasanya diawali dengan `-100`).
   - *Salin angka ID grup tersebut beserta tanda minusnya.*
6. Keluarkan bot pembantu tersebut dari grup Anda jika ID sudah didapatkan.

### B. Mendapatkan Folder ID Google Drive (Untuk Bukti Foto)
1. Buka [Google Drive](https://drive.google.com/) Anda.
2. Buat folder baru dengan nama bebas (contoh: `Bukti Foto Lomba Victoria`).
3. Buka folder tersebut, lalu perhatikan URL browser Anda. ID folder adalah teks panjang di bagian akhir URL setelah `/folders/` (contoh: `1a2b3c4d5e6f7g8h9i0j...`). Salin ID folder tersebut.

---

## Langkah 3: Persiapan Google Sheets (2 Tab)
Buat Google Spreadsheet baru dan pastikan hanya memiliki **2 Tab (Sheet)** dengan struktur persis seperti di bawah ini:

### Tab 1: `DATA PERLOMBAAN`
* **Baris 1 (A1 - I1 di-merge/digabungkan):** Tulis judul utama `DATA PERLOMBAAN`
* **Baris 2 (Header):**
  - `A2`: NO
  - `B2`: ID LOMBA
  - `C2`: NAMA LOMBA
  - `D2`: PENYELENGGARA
  - `E2`: WAKTU PELAKSANAAN
  - `F2`: LINK
  - `G2`: LOKASI
  - `H2`: PESERTA
  - `I2`: FOTO

### Tab 2: `DATA ANGGOTA`
* **Baris 1 (A1 - D1 di-merge/digabungkan):** Tulis judul utama `DATA ANGGOTA UKBA`
* **Baris 2 (Header):**
  - `A2`: NO
  - `B2`: NAMA ANGGOTA
  - `C2`: NIA
  - `D2`: ID TELEGRAM *(Kolom ini akan otomatis diisi oleh bot saat anggota mengetik `/daftar`)*

*Salin **Sheet ID** dari URL Spreadsheet Anda (teks panjang di antara `/d/` dan `/edit` pada alamat browser).*

---

## Langkah 4: Pemasangan Kode ke Google Apps Script

1. Di dalam Google Spreadsheet Anda, klik menu **Ekstensi > Apps Script** di bagian atas.
2. Hapus semua kode bawaan yang ada di editor (`Code.gs`).
3. Salin seluruh isi dari file `bot_lomba.js` yang ada di komputer Anda.
4. Tempel (Paste) kode tersebut ke dalam editor Apps Script.
5. Cari 4 baris pertama pada kode dan ganti nilai variabel di dalam tanda kutip dengan data Anda:
   ```javascript
   var token = "TOKEN_BOT_ANDA"; 
   var sheetId = "ID_SPREADSHEET_ANDA"; 
   var grupChatId = "ID_GRUP_TELEGRAM_ANDA"; 
   var folderId = "ID_FOLDER_DRIVE_ANDA";
   ```
6. Simpan perubahan kode Anda dengan menekan tombol **Ctrl + S**.

---

## Langkah 5: Proses Deployment (Menghidupkan Aplikasi Web)

1. Di pojok kanan atas layar Apps Script, klik tombol **Terapkan (Deploy)** > pilih **Deployment baru (New deployment)**.
2. Klik ikon gerigi di samping tulisan "Pilih jenis" (Select type) > pilih **Aplikasi Web (Web App)**.
3. Konfigurasikan pengaturannya sebagai berikut:
   - **Deskripsi:** `Victoria Bot v2`
   - **Eksekusi sebagai (Execute as):** `Saya (Me)`
   - **Yang memiliki akses (Who has access):** `Siapa saja (Anyone)`
4. Klik **Terapkan (Deploy)**. (Jika diminta otorisasi akun Google, klik Lanjutan / Advanced > Buka proyek > Izinkan).
5. Salin **URL Aplikasi Web** yang muncul.

---

## Langkah 6: Menghubungkan Webhook ke Telegram

1. Di dalam editor Apps Script, scroll ke paling bawah hingga Anda menemukan fungsi `setWebhook()`.
2. Ganti teks `"LINK_WEB_APP_ANDA_DISINI"` (atau URL lama) dengan URL Aplikasi Web baru Anda.
3. Di dropdown pilihan fungsi di menu atas editor, pilih fungsi **`setWebhook`**.
4. Klik tombol **Jalankan (Run)**.
5. Jika di log bagian bawah muncul respon `{"ok":true,"result":true,"description":"Webhook was set"}`, bot Anda sudah sukses terhubung dengan Telegram!

---

## Langkah 7: Membuat Pemicu Pengingat Otomatis (Triggers)

1. Di menu bilah sisi sebelah kiri editor Apps Script, klik ikon jam (**Pemicu / Triggers**).
2. Klik tombol **Tambahkan Pemicu (Add Trigger)** di pojok kanan bawah.
3. Buat **Pemicu Pertama** (Reminder belum ada peserta):
   - Pilih fungsi yang dijalankan: `reminderBelumAdaPeserta`
   - Pilih sumber acara: `Berdasarkan waktu (Time-driven)`
   - Pilih jenis pemicu berbasis waktu: `Pewaktu harian (Day timer)`
   - Pilih waktu: `08.00 hingga 09.00`
   - Klik **Simpan**.
4. Buat **Pemicu Kedua** (Reminder deadline ke peserta):
   - Pilih fungsi yang dijalankan: `reminderDeadlinePeserta`
   - Pilih sumber acara: `Berdasarkan waktu (Time-driven)`
   - Pilih jenis pemicu berbasis waktu: `Pewaktu harian (Day timer)`
   - Pilih waktu: `07.00 hingga 08.00`
   - Klik **Simpan**.

Bot **Victoria** Anda kini telah aktif 100% di cloud dan siap digunakan. Anda dapat mencobanya dengan mengetik `/start` atau `/tutor` di chat bot atau grup Telegram Anda.
