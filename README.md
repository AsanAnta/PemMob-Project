# 🛠️ Tukang On-Demand (Tukang In) — Modul 6

[![Modul](https://img.shields.io/badge/Praktikum-Modul_6-EA580C)]()
[![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Expo Router](https://img.shields.io/badge/Expo_Router-v58-purple)](https://docs.expo.dev/router/introduction/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%26_Auth-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS%20%7C%20Web-success)]()
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Rilis Modul 6 (Push Notification & Deep Linking)** — Proyek Praktikum Pemrograman Mobile, Teknik Informatika, **Universitas Muhammadiyah Malang**.  
> Aplikasi mobile **Tukang In** berbasis **React Native**, **Expo**, dan **Supabase** untuk pencarian, autentikasi aman, pemesanan dengan akses fitur perangkat native (GPS, Kamera, Dokumen, Haptics, & Info Perangkat), serta sistem **notifikasi lokal, pengingat terjadwal, kotak masuk pesanan, dan remote push FCM V1**.

---

## 📌 Daftar Isi
- [Tentang Proyek](#-tentang-proyek)
- [Fitur Utama](#-fitur-utama)
  - [1. Fitur Modul 2 (UI, State & Theming)](#1-fitur-modul-2-ui-state--theming)
  - [2. Fitur Modul 3 (Asynchronous & Networking)](#2-fitur-modul-3-asynchronous--networking)
  - [3. Fitur Modul 4 (Database Cloud & Autentikasi Supabase)](#3-fitur-modul-4-database-cloud--autentikasi-supabase)
  - [4. Fitur Modul 5 (Native Device Access)](#4-fitur-modul-5-native-device-access)
  - [5. Fitur Modul 6 (Local & Remote Push Notifications)](#5-fitur-modul-6-local--remote-push-notifications)
- [Struktur Direktori Proyek](#-struktur-direktori-proyek)
- [Teknologi yang Digunakan](#-teknologi-yang-digunakan)
- [Panduan Instalasi & Menjalankan](#-panduan-instalasi--menjalankan)
- [Dokumentasi Latihan Asynchronous (`exercise.ts`)](#-dokumentasi-latihan-asynchronous-exercisets)
- [Kontributor](#-kontributor)

---

## 📖 Tentang Proyek

**Tukang On-Demand** adalah aplikasi penyedia jasa kebersihan, kelistrikan, servis AC, perbaikan pipa, dan pertukangan bangunan. Aplikasi ini dibangun dengan standar arsitektur bersih (*clean architecture*), memisahkan antara logika antarmuka (*presentation layer*), manajemen konteks global (*contexts*), layanan data & cloud (*service layer*), serta utilitas perangkat native (*device APIs*).

Aplikasi ini mencakup penguasaan materi dari:
1. **Modul 2**: *Komponen Interaktif, State Management, Styling Dinamis, dan Navigasi.*
2. **Modul 3**: *Pemrograman Asynchronous, Objek Promise, Penanganan Error API, dan Reusable State UI.*
3. **Modul 4**: *Database Cloud & Autentikasi Supabase, Hardware Vault Keystore (`expo-secure-store`), Route Guard, CRUD Cloud Bookings, dan Row Level Security (RLS).*
4. **Modul 5**: *Native Device Access (`expo-location`, `expo-camera`, `expo-document-picker`, `expo-device`, dan `expo-haptics`).*
5. **Modul 6**: *Local & Remote Push Notifications (`expo-notifications`, `expo-clipboard`), Notification Lifecycle & Deep Linking, serta Development Build + Firebase Cloud Messaging (FCM V1).*

---

## ✨ Fitur Utama

### 1. Fitur Modul 2 (UI, State & Theming)
* **Katalog Tukang Lengkap**: Menampilkan daftar tukang berdasarkan spesialisasi, rating kepuasan, tarif per jam, dan lokasi.
* **Filter & Pencarian Instan**:
  * Pencarian berbasis nama dan spesialisasi secara *real-time*.
  * Filter kategori dinamis (Semua, Kelistrikan, AC, Bangunan, Pipa, Cat, dll).
* **Mode Terang / Gelap (*Dark Mode*)**:
  * Menggunakan React Context API (`ThemeContext`) untuk manajemen tema global.
  * Tampilan responsif yang menyesuaikan palet warna secara otomatis.
* **Detail & Pemesanan (*Booking Flow*)**:
  * Layar rincian profil tukang (`app/worker/[id].tsx`).
  * Formulir pemesanan paket layanan, alamat pengerjaan, dan catatan keluhan (`app/booking.tsx`).

### 2. Fitur Modul 3 (Asynchronous & Networking)
* **Pemrograman Asynchronous Modern**:
  * Pengambilan data menggunakan pola `async / await` dan Promise Chaining (`.then()`, `.catch()`, `.finally()`).
  * Simulasi latensi jaringan riil menggunakan helper `delay()`.
* **Pemisahan Lapisan Layanan (*Service Layer Architecture*)**:
  * `services/api.ts`: Klien API dasar untuk simulasi request HTTP (GET, POST, error handling).
  * `services/workerService.ts`: Mengisolasi logika bisnis pertukangan dan pemrosesan data sebelum dikonsumsi oleh layar UI.
* **Komponen Status UI Reaktif**:
  * `<Loading />`: Indikator loading yang bersih dan ramah pengguna selama proses pengambilan data berlangsung.
  * `<ErrorMessage />`: Penanganan kesalahan jaringan atau kegagalan API dengan opsi retry/muat ulang.

### 3. Fitur Modul 4 (Database Cloud & Autentikasi Supabase)
* **Autentikasi, RBAC & Brankas Kunci Perangkat Keras (*Hardware Vault*)**:
  * Layar Masuk (`app/(auth)/login.tsx`) dan Pendaftaran (`app/(auth)/register.tsx`) dengan metadata pengguna (Nama Lengkap, Nomor WhatsApp/HP, serta pilihan **Peran / Role**: `customer` Pelanggan atau `admin` Admin / Mitra Tukang).
  * Kontrol akses berbasis peran (**RBAC** via `AuthContext` `role` & `isAdmin`): akun **Admin / Mitra** dapat mengakses tombol pembaruan progres pesanan (*Tukang Berangkat* / *Pesanan Selesai*) di `app/my-bookings.tsx`, sedangkan akun **Pelanggan** dibatasi ke pemesanan, pemantauan status, dan pembatalan pesanannya sendiri.
  * Penyimpanan token sesi terenkripsi via `ExpoSecureStoreAdapter` di `services/supabase.ts` (`expo-secure-store` pada Android/iOS dan `localStorage` pada Web).
* **Manajemen Sesi Global & Route Guard**:
  * `contexts/AuthContext.tsx` dengan rehidrasi sesi otomatis (`getSession()`) dan listener real-time (`onAuthStateChange()`).
  * Gatekeeper navigasi pada `app/_layout.tsx`.
* **Database Cloud PostgreSQL & Row Level Security (RLS)**:
  * Tabel `bookings` di Supabase (`schema_modul4.sql`) dengan kebijakan RLS (`auth.uid() = user_id` untuk `SELECT`, `INSERT`, `UPDATE`, `DELETE`).
* **Layar Riwayat Pesanan (`app/my-bookings.tsx`)**:
  * Operasi CRUD lengkap ke tabel `bookings`, **Optimistic UI**, dan **Pull-to-Refresh**.

### 4. Fitur Modul 5 (Native Device Access)
* **Deteksi Lokasi GPS Otomatis (`expo-location`)**:
  * Di beranda (`app/index.tsx`) dan formulir pemesanan (`app/booking.tsx`), pengguna dapat menekan tombol **Cek GPS / Gunakan Lokasi GPS Saat Ini** untuk meminta izin foreground (`requestForegroundPermissionsAsync()`), mengambil koordinat (`getCurrentPositionAsync()`), menampilkan **Latitude**, **Longitude**, dan **Akurasi (`meter`)**, serta melakukan *reverse geocoding* otomatis ke kolom alamat.
* **Kamera Foto Keluhan (`expo-camera`)**:
  * Komponen `components/ComplaintCameraModal.tsx` menggunakan `useCameraPermissions()` dan `<CameraView />` untuk memotret kondisi kerusakan rumah secara langsung, dilengkapi tombol ganti kamera depan/belakang (`back` ↔ `front`) dan preview hasil foto di `app/booking.tsx`.
* **Lampiran Dokumen Pendukung (`expo-document-picker`)**:
  * Di `app/booking.tsx`, pengguna dapat melampirkan denah/RAB/surat izin menggunakan `DocumentPicker.getDocumentAsync({})`, memvalidasi pembatalan (`!result.canceled`), serta menampilkan metadata `DocumentPickerAsset` (`name`, `size`, `mimeType`, dan `uri`).
* **Library Device Access Tambahan (`expo-device` & `expo-haptics`)**:
  * **`expo-device`**: Menampilkan informasi perangkat keras asli pengguna (Merek/Model, Sistem Operasi, dan lingkungan fisik/emulator) pada halaman `app/settings.tsx`.
  * **`expo-haptics`**: Helper `utils/haptics.ts` memberikan umpan balik getaran taktil saat memilih layanan, memotret kamera, mengambil lokasi GPS, melampirkan dokumen, mengganti tema, dan mengirim pesanan ke cloud.

### 5. Fitur Modul 6 (Local & Remote Push Notifications)
* **Service Notifikasi Terpusat (`services/notificationService.ts`)**:
  * Konfigurasi foreground handler (`setNotificationHandler`) dan Android Notification Channel `"default"` (`Notifikasi Tukang In`).
  * Dukungan notifikasi instan (`trigger: null`), penjadwalan tertunda (`TIME_INTERVAL`), pengingat harian berulang (`DAILY`), pembatalan spesifik berdasarkan ID (`cancelScheduledNotificationAsync`), dan registrasi `ExponentPushToken`.
* **Notifikasi Otomatis Alur Pemesanan (`app/booking.tsx` & `app/my-bookings.tsx`)**:
  * Saat pesanan disimpan ke Supabase, otomatis mengirim notifikasi **"Pesanan Berhasil Dibuat"** dan menjadwalkan pengingat **"Tukang Sedang Di Perjalanan"** (15 detik) yang terikat pada ID pesanan.
  * Saat pesanan dibatalkan di `app/my-bookings.tsx`, jadwal pengingat milik pesanan tersebut otomatis dibatalkan (`cancelReminderForBooking`). Pembaruan status ke **Tukang Berangkat** (`confirmed`) atau **Pesanan Selesai** (`completed`) juga langsung mengirim notifikasi lokal serta memperbarui kotak masuk.
* **Kotak Masuk Notifikasi ala Shopee/DANA (`app/notifications.tsx`)**:
  * Menampilkan riwayat pemberitahuan (*Pesanan Dibuat*, *Dalam Perjalanan*, *Selesai*, *Dibatalkan*, & *Info Tukang In*) yang tersinkron dengan tabel `bookings` Supabase, dilengkapi filter kategori (**Semua / Pesanan / Info**), penanda belum dibaca (*badge* angka pada ikon lonceng di Beranda), serta *tap-to-read* menuju halaman terkait.
* **Lifecycle Listener & Deep Linking (`app/_layout.tsx`)**:
  * Menangani notifikasi pada 3 kondisi (*Cold Start* via `getLastNotificationResponseAsync()`, *Foreground* via `addNotificationReceivedListener()`, dan *Tap/Response* via `addNotificationResponseReceivedListener()` + `.remove()` cleanup), serta `routeToMissionScreen` yang terintegrasi aman dengan **Route Guard** (`AuthContext`).
* **Pengaturan Pengingat Harian & Push Token (`app/settings.tsx`)**:
  * *Switch* **Pengingat Perawatan Harian (09:00)** (`DAILY` trigger + cancel saat dimatikan) dan tombol **Ambil & Salin Expo Push Token** (`expo-clipboard`) untuk pengujian Remote Push via `https://expo.dev/notifications` pada Android Development Build + FCM V1.

---

## 📂 Struktur Direktori Proyek

```text
PemMob-Project/
├── app/                        # Direktori rute berbasis berkas (Expo Router)
│   ├── (auth)/                 # Grup rute autentikasi
│   │   ├── login.tsx           # Layar Login pelanggan (Supabase Auth)
│   │   └── register.tsx        # Layar Registrasi akun baru + metadata profil
│   ├── worker/
│   │   └── [id].tsx            # Layar detail profil tukang (Dynamic Route)
│   ├── _layout.tsx             # Root layout, AuthProvider, ThemeProvider, Route Guard & Notification Deep Link
│   ├── index.tsx               # Beranda (Katalog Tukang, Filter, GPS Header & Badge Notifikasi)
│   ├── booking.tsx             # Pemesanan (GPS, Kamera, Document Picker, Cloud Insert & Notifikasi Order)
│   ├── my-bookings.tsx         # Daftar & manajemen pesanan cloud (CRUD, RLS, Progres Status & Cancel Reminder)
│   ├── notifications.tsx       # Kotak Masuk Notifikasi (Riwayat status pesanan & info tersinkron)
│   └── settings.tsx            # Pengaturan tema, Pengingat Harian 09:00, Info Perangkat & Expo Push Token
├── components/                 # Komponen UI modular
│   ├── ComplaintCameraModal.tsx # Modal kamera expo-camera (permissions, flip & shutter)
│   ├── ErrorMessage.tsx        # Komponen penanganan error state
│   └── Loading.tsx             # Komponen indikator loading
├── constants/                  # Konstanta statis & data awal
│   └── workers.ts              # Data spesialisasi & daftar tukang
├── contexts/                   # State global aplikasi
│   ├── AuthContext.tsx         # Manajemen sesi autentikasi & user aktif Supabase
│   └── ThemeContext.tsx        # Konteks Dark/Light mode theme
├── services/                   # Lapisan logika data & pemanggilan API / Cloud
│   ├── api.ts                  # Mock HTTP client & request handlers
│   ├── notificationService.ts  # Service notifikasi lokal, harian, cancel by ID, inbox store & Push Token
│   ├── supabase.ts             # Singleton Supabase Client + ExpoSecureStoreAdapter
│   └── workerService.ts        # Business logic fetching & data mapper
├── types/                      # Definisi tipe TypeScript
│   └── api.ts                  # Interface respons API & model data
├── utils/                      # Helper & utilitas umum
│   ├── delay.ts                # Fungsi delay berbasis Promise
│   └── haptics.ts              # Helper umpan balik getar expo-haptics lintas platform
├── assets/                     # Aset ikon kustom Tukang In (launcher, adaptive, splash)
├── docs/                       # Dokumentasi PDF alur logika kode (Modul 5 & Modul 6)
│   ├── Dokumentasi_Alur_Logika_Modul_5_Tukang_In.pdf
│   └── Dokumentasi_Alur_Logika_Modul_6_Tukang_In.pdf
├── .env.example                # Template variabel environment Supabase
├── google-services.json        # Konfigurasi Firebase Android (FCM V1 Push Notification)
├── schema_modul4.sql           # Skrip SQL pembuatan tabel `bookings` & policy RLS
├── exercise.ts                 # Script latihan resmi Asynchronous Modul 3
├── app.json                    # Konfigurasi aplikasi Expo & Android googleServicesFile
├── package.json                # Dependensi proyek
└── tsconfig.json               # Konfigurasi TypeScript
```

---

## 🚀 Teknologi yang Digunakan

| Kategori | Teknologi |
| :--- | :--- |
| **Framework Mobile** | React Native `0.88.1` |
| **Platform Runtime** | Expo SDK `58.0.0` |
| **Language** | TypeScript `6.0.3` |
| **Routing** | Expo Router `~58.0.31` (File-based Navigation) |
| **Backend & Database** | Supabase (`@supabase/supabase-js ^2.119.2`) — Auth & PostgreSQL |
| **Secure Storage** | `expo-secure-store ~58.0.3` (Hardware Keystore / Keychain) |
| **Device Access (Modul 5)** | `expo-location ~58.0.24`, `expo-camera ~58.0.14`, `expo-document-picker ~58.0.5`, `expo-device ~58.0.5`, `expo-haptics ~58.0.8` |
| **Notifications (Modul 6)** | `expo-notifications ~58.1.12`, `expo-clipboard ~58.0.4`, `expo-dev-client` + Firebase Cloud Messaging (FCM V1) |
| **Icon Library** | `@expo/vector-icons` (`^15.0.3`, Ionicons) |
| **State Management** | React Hooks (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`) & Context API |

---

## 💻 Panduan Instalasi & Menjalankan

### Prasyarat
* [Node.js](https://nodejs.org/) versi 18 atau lebih baru.
* Akun & Project [Supabase](https://supabase.com/).
* Ponsel Android dengan **Development Build APK (`expo-dev-client`)** untuk pengujian **Remote Push Notification (FCM V1)** & **Deep Linking**, atau **Expo Go** untuk fitur UI, Device Access, dan notifikasi lokal.

### Langkah Instalasi

1. **Clone Repositori & Masuk ke Branch Modul 6**:
   ```bash
   git clone https://github.com/AsanAnta/PemMob-Project.git
   cd PemMob-Project
   git checkout modul-6
   ```

2. **Pasang Dependensi**:
   ```bash
   npm install
   ```

3. **Konfigurasi Environment (`.env`)**:
   Salin file `.env.example` menjadi `.env`, lalu isi kredensial project Supabase Anda:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

4. **Setup Tabel Database & RLS di Supabase**:
   * Buka **Dashboard Supabase** ➔ menu **SQL Editor** ➔ **New Query**.
   * Jalankan seluruh isi file [`schema_modul4.sql`](schema_modul4.sql).

5. **Jalankan di Development Build / Expo Go atau Build APK Standalone (UAP)**:
   ```bash
   # Build Standalone APK untuk rilis / demo UAP (eas.json preview -> buildType: apk)
   npx eas-cli build -p android --profile preview

   # Jika memakai APK Development Build (Remote Push & Deep Link Modul 6)
   npx expo start --dev-client --tunnel

   # Jika hanya memakai Expo Go (UI, Booking, & Local Notifications)
   npx expo start --go --tunnel
   ```

---

## 🧪 Dokumentasi Latihan Asynchronous (`exercise.ts`)

File [exercise.ts](exercise.ts) mendemonstrasikan konsep dasar dan lanjutan pemrograman asynchronous JavaScript/TypeScript:

1. **Perbedaan Synchronous vs Asynchronous**
2. **Pembuatan Objek Promise (`new Promise`)**
3. **Simulasi Penanganan Kesalahan (`resolve` / `reject`)**
4. **Agregasi Data Paralel**

Untuk menjalankan secara terpisah:
```bash
npx ts-node exercise.ts
```

---

## 👤 Kontributor

* **Nama**: Asan Anta
* **Institusi**: Teknik Informatika — Universitas Muhammadiyah Malang (UMM)
* **GitHub**: [@AsanAnta](https://github.com/AsanAnta)

---

⭐ *Jika proyek ini bermanfaat, jangan lupa berikan bintang (star) di repositori ini!*
