# Panduan Instalasi SIPADU

Backend = Google Apps Script (Kode.gs, Migrasi.gs, appsscript.json). Frontend = folder statis di GitHub Pages. Sekitar 45–60 menit, kerjakan di laptop.

## A. Backend (Apps Script)
1. Buka https://script.google.com → **Proyek baru**.
2. Ganti nama `Code.gs` menjadi `Kode`, lalu tempel seluruh isi **Kode.gs**.
3. Klik **+** di sebelah Files → **Script** → beri nama `Migrasi` → tempel isi **Migrasi.gs**.
4. ⚙️ **Setelan proyek** → centang **Tampilkan file manifes "appsscript.json"** → buka berkas itu → ganti isinya dengan **appsscript.json**.
5. Pilih fungsi `setupAppEnvironment` → ▶ **Run** → izinkan akses (Review permissions). **Jalankan hanya sekali** (aman diulang, tetapi tidak perlu).
6. Buka **Execution log**. Catat **kata sandi darurat** (hanya tampil sekali). Folder Drive "📁 SIPADU" dan spreadsheet database sudah terbuat otomatis.
7. **Deploy → Deployment baru → Aplikasi web**: *Execute as* **Me**, *Who has access* **Anyone** → Deploy → **salin URL `/exec`**.
8. Tes: buka `URL/exec?ping` di browser. Harus muncul `{"success":true`.

## B. Rahasia (Script Properties)
Semua rahasia hanya disimpan di ⚙️ Setelan proyek → **Script Properties**, tidak pernah di kode, Sheets, atau frontend.

| Properti | Cara terisi |
|---|---|
| `SESSION_SECRET`, `EMERGENCY_*` | Otomatis oleh setup |
| `SPREADSHEET_ID`, `FOLDER_*`, `TEMPLATE_KARTU_ID` | Otomatis oleh setup |
| `GOOGLE_CLIENT_ID` (opsional, login Google) | Menu **Keamanan** di dashboard (tersamar), atau Add property manual |

- Lupa sandi darurat? Jalankan fungsi `resetAksesDarurat`. Curiga bocor? Ganti `SESSION_SECRET` dengan nilai acak baru (semua pengguna harus login ulang).
- Jangan menambah *editor* proyek Apps Script sembarangan, dan jangan membagikan spreadsheet database.

## C. Frontend (GitHub Pages)
1. Ekstrak **sipadu-frontend.zip**. Folder hasil ekstrak (yang langsung berisi `index.html`) adalah **satu-satunya folder yang di-`git init`**.
2. Buka `js/config.js`, ganti `GANTI_DENGAN_ID_DEPLOYMENT/exec` dengan URL `/exec` dari langkah A7.
3. Pasang Git (https://git-scm.com), buat akun GitHub, lalu buat repository **Public** baru (jangan centang README).
4. Buka PowerShell/Terminal **di dalam folder hasil ekstrak**, lalu jalankan `dir` (atau `ls`). `index.html` harus terlihat. Jika tidak, Anda berada di folder yang salah.
5. Jalankan:
```
git config --global user.name "Nama Anda"
git config --global user.email "email@akun-github.com"
git init
git add .
git commit -m "SIPADU pertama"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```
6. Saat diminta password, tempel **Personal Access Token** (GitHub → Settings → Developer settings → Tokens, centang `repo`). Layar tidak menampilkan karakter apa pun, itu normal.
7. Repo → **Settings → Pages** → Branch `main`, folder `/ (root)` → Save. Situs aktif di `https://USERNAME.github.io/NAMA-REPO/` dalam 1–2 menit.
8. Update berikutnya: `git add .` → `git commit -m "update"` → `git push`, lalu **Ctrl+Shift+R**.

## D. Masuk pertama & setelan awal
1. Buka situs → tab **Staf** → masuk dengan `darurat` + sandi dari langkah A6.
2. Isi **Ruang**, **Pengawas**, **Peserta** (beserta **PIN**), lalu **Jadwal**. Sistem menolak jadwal yang bentrok.
3. Di **Jadwal** klik **Susun Kursi** per sesi. Di **Master Peserta** klik **Kartu PDF** untuk mengunduh kartu.
4. Menu **Denah Kursi** menampilkan denah visual per sesi; kolom `waktu` di Daftar Hadir terisi otomatis oleh server.
5. Isi nama lembaga, tema, pengumuman, dan tata tertib langsung di sheet `Lembaga` pada spreadsheet database.
6. Menambah staf: tambah baris di sheet `Pengguna` (email, nama, peran: admin/pengawas/pimpinan, aktif: Y).

## E. Migrasi dari spreadsheet lama (opsional)
Menu **Migrasi Data** (admin): tempel URL spreadsheet lama → **Pindai (Dry-run)** → periksa angka → **Jalankan Import**. Menjalankan ulang tidak membuat data dobel; ulangi sekali lagi tepat sebelum pindah (delta sync).
- Hanya Ruang, Pengawas, Peserta, Jadwal. Kolom dibaca berdasarkan nama header.
- Harus memakai akun Google yang sama. Sumber tidak pernah diubah.
- PIN peserta dan sesi login tidak ikut dipindah.

## F. Jika ada masalah
| Gejala | Solusi |
|---|---|
| Halaman 404 di GitHub Pages | `index.html` tidak ada di root repo. Ulangi dari C4 |
| Halaman tanpa styling | Folder `css/`, `js/` tidak terunggah. Push dari terminal, jangan "Upload files" |
| "Konfigurasi belum lengkap" | `js/config.js` belum diisi URL `/exec` |
| Data tidak muncul setelah ubah kode backend | Deploy → Kelola deployment → ✏️ → Versi baru (URL tetap) |
| `Password authentication is not supported` | Pakai Personal Access Token sebagai password |
