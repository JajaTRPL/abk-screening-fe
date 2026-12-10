Data kabupaten/kota dan kecamatan per provinsi untuk dropdown alamat sekolah.

Sumber: https://github.com/cahyadsn/wilayah (`db/wilayah.sql`, MIT License),
sesuai Kepmendagri No 300.2.2-2138 Tahun 2025. Nama provinsi "Daerah Khusus Ibukota Jakarta"
dan "Daerah Istimewa Yogyakarta" disesuaikan menjadi "DKI Jakarta" dan "DI Yogyakarta"
agar cocok dengan `PROVINSI` di `../wilayah.ts`.

Format tiap file: `{ "Kabupaten/Kota": ["Kecamatan", ...] }`.
