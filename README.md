# Edukids

HTML disusun dari bagian-bagian kecil di folder `parts/`:

- `landing.html` — halaman utama
- `learning.html` — pemilihan permainan
- `math-game.html` dan `tebak-game.html` — tampilan permainan
- `shared-ui.html` — modal, notifikasi, dan efek bersama

Edit bagian sumber di `parts/`. Tidak perlu proses build atau Python.

Jalankan `index.html` melalui ekstensi VS Code Live Server. JavaScript memuat setiap bagian
HTML saat halaman dibuka; karena itu, membuka `index.html` langsung sebagai `file://` tidak
akan memuat bagian-bagian tersebut.
