# 🛠️ Tukang On-Demand — Mobile Service Booking App

[![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Expo Router](https://img.shields.io/badge/Expo_Router-v58-purple)](https://docs.expo.dev/router/introduction/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%26_Auth-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS%20%7C%20Web-success)]()
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> Proyek Praktikum Pemrograman Mobile — Teknik Informatika, **Universitas Muhammadiyah Malang**.  
> Aplikasi mobile berbasis **React Native**, **Expo**, dan **Supabase** untuk pencarian, autentikasi aman, pemesanan, dan manajemen jasa perbaikan rumah (*on-demand home services*) dengan arsitektur asynchronous, modern state management, dan Row Level Security (RLS).

---

## 📌 Daftar Isi
- [Tentang Proyek](#-tentang-proyek)
- [Fitur Utama](#-fitur-utama)
  - [1. Fitur Modul 2 (UI, State & Theming)](#1-fitur-modul-2-ui-state--theming)
  - [2. Fitur Modul 3 (Asynchronous & Networking)](#2-fitur-modul-3-asynchronous--networking)
  - [3. Fitur Modul 4 (Database Cloud & Autentikasi Supabase)](#3-fitur-modul-4-database-cloud--autentikasi-supabase)
- [Struktur Direktori Proyek](#-struktur-direktori-proyek)
- [Teknologi yang Digunakan](#-teknologi-yang-digunakan)
- [Panduan Instalasi & Setup Supabase](#-panduan-instalasi--setup-supabase)
- [Dokumentasi Latihan Asynchronous (`exercise.ts`)](#-dokumentasi-latihan-asynchronous-exercisets)
- [Kontributor](#-kontributor)

---

## 📖 Tentang Proyek

**Tukang On-Demand** adalah aplikasi penyedia jasa kebersihan, kelistrikan, servis AC, perbaikan pipa, dan pertukangan bangunan. Aplikasi ini dibangun dengan standar arsitektur bersih (*clean architecture*), memisahkan antara logika antarmuka (*presentation layer*), manajemen konteks global (*contexts*), serta layanan data & cloud (*service layer*).

Aplikasi ini mencakup penguasaan materi dari:
1. **Modul 2**: *Komponen Interaktif, State Management, Styling Dinamis, dan Navigasi.*
2. **Modul 3**: *Pemrograman Asynchronous, Objek Promise, Penanganan Error API, dan Reusable State UI.*
3. **Modul 4**: *Database Cloud & Autentikasi Supabase, Hardware Vault Keystore (`expo-secure-store`), Route Guard, CRUD Cloud Bookings, dan Row Level Security (RLS).*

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
* **Autentikasi & Brankas Kunci Perangkat Keras (*Hardware Vault*)**:
  * Layar Masuk (`app/(auth)/login.tsx`) dan Pendaftaran (`app/(auth)/register.tsx`) dengan metadata pengguna (Nama Lengkap, Nomor WhatsApp/HP, Role).
  * Penyimpanan token sesi terenkripsi via `ExpoSecureStoreAdapter` di `services/supabase.ts` (menggunakan `expo-secure-store` pada Android/iOS dan `localStorage` pada Web).
* **Manajemen Sesi Global & Route Guard**:
  * `contexts/AuthContext.tsx` dengan rehidrasi sesi otomatis (`getSession()`) dan listener real-time (`onAuthStateChange()`).
  * Gatekeeper navigasi pada `app/_layout.tsx`: Pengguna yang belum login otomatis diarahkan ke halaman Login, sedangkan pengguna yang sudah login diarahkan ke halaman utama.
* **Database Cloud PostgreSQL & Row Level Security (RLS)**:
  * Tabel `bookings` di Supabase (didefinisikan di `schema_modul4.sql`) untuk mencatat seluruh pemesanan jasa tukang secara terpusat di cloud.
  * Kebijakan RLS (`auth.uid() = user_id` untuk `SELECT`, `INSERT`, `UPDATE`, `DELETE`) menjamin isolasi data per akun pelanggan.
* **Layar Riwayat Pesanan (`app/my-bookings.tsx`)**:
  * Operasi CRUD lengkap ke tabel `bookings`: Menampilkan pesanan milik user aktif (`SELECT`), membatalkan status pesanan (`UPDATE`), dan menghapus riwayat pesanan (`DELETE`).
  * Dilengkapi **Optimistic UI** (respons antarmuka instan) serta **Pull-to-Refresh** (`RefreshControl`).

---

## 📂 Struktur Direktori Proyek

```text
PemMob-Project/
├── app/                        # Direktori rute berbasis berkas (Expo Router)
│   ├── (auth)/                 # Grup rute autentikasi (tanpa header tab)
│   │   ├── login.tsx           # Layar Login pelanggan (Supabase Auth)
│   │   └── register.tsx        # Layar Registrasi akun baru + metadata profil
│   ├── worker/
│   │   └── [id].tsx            # Layar detail profil tukang (Dynamic Route)
│   ├── _layout.tsx             # Root layout, AuthProvider, ThemeProvider & Route Guard
│   ├── index.tsx               # Layar beranda utama (Daftar Tukang & Filter)
│   ├── booking.tsx             # Layar formulir pemesanan jasa ke Supabase
│   ├── my-bookings.tsx         # Layar daftar & manajemen pesanan cloud (CRUD + RLS)
│   └── settings.tsx            # Pengaturan tema, status sesi akun & tombol Logout
├── components/                 # Komponen UI modular yang dapat digunakan kembali
│   ├── ErrorMessage.tsx        # Komponen penanganan error state
│   └── Loading.tsx             # Komponen indikator loading
├── constants/                  # Konstanta statis & data awal
│   └── workers.ts              # Data spesialisasi & daftar tukang
├── contexts/                   # State global aplikasi
│   ├── AuthContext.tsx         # Manajemen sesi autentikasi & user aktif Supabase
│   └── ThemeContext.tsx        # Konteks Dark/Light mode theme
├── services/                   # Lapisan logika data & pemanggilan API / Cloud
│   ├── api.ts                  # Mock HTTP client & request handlers
│   ├── supabase.ts             # Singleton Supabase Client + ExpoSecureStoreAdapter
│   └── workerService.ts        # Business logic fetching & data mapper
├── types/                      # Definisi tipe TypeScript
│   └── api.ts                  # Interface respons API & model data
├── utils/                      # Helper & utilitas umum
│   └── delay.ts                # Fungsi delay berbasis Promise
├── assets/                     # Aset gambar, font, dan ikon
├── .env.example                # Template variabel environment Supabase
├── schema_modul4.sql           # Skrip SQL pembuatan tabel `bookings` & policy RLS
├── exercise.ts                 # Script latihan resmi Asynchronous Modul 3
├── app.json                    # Konfigurasi aplikasi Expo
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
| **Icon Library** | `@expo/vector-icons` (`^15.0.3`, Ionicons) |
| **State Management** | React Hooks (`useState`, `useEffect`, `useMemo`, `useCallback`) & Context API |
| **Styling** | React Native StyleSheet dengan dynamic color tokens |

---

## 💻 Panduan Instalasi & Setup Supabase

### Prasyarat
* [Node.js](https://nodejs.org/) versi 18 atau lebih baru.
* Akun & Project [Supabase](https://supabase.com/).
* Ponsel Android/iOS dengan aplikasi **Expo Go** terpasang, ATAU emulator Android Studio.

### Langkah Instalasi

1. **Clone Repositori & Masuk ke Branch Modul 4**:
   ```bash
   git clone https://github.com/AsanAnta/PemMob-Project.git
   cd PemMob-Project
   git checkout modul-4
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
   * Salin dan jalankan seluruh isi file [`schema_modul4.sql`](schema_modul4.sql) untuk membuat tabel `bookings` beserta 4 policy Row Level Security (`SELECT`, `INSERT`, `UPDATE`, `DELETE`).

5. **Jalankan Server Pengembang**:
   ```bash
   npx expo start -c
   ```

6. **Buka Aplikasi**:
   * **Di Ponsel Nyata**: Pindai QR Code yang muncul di terminal menggunakan kamera (iOS) atau aplikasi **Expo Go** (Android).
   * **Di Web Browser**: Tekan tombol `w` di terminal.
   * **Di Android Emulator**: Tekan tombol `a` di terminal.

---

## 🧪 Dokumentasi Latihan Asynchronous (`exercise.ts`)

File [exercise.ts](exercise.ts) mendemonstrasikan konsep dasar dan lanjutan pemrograman asynchronous JavaScript/TypeScript:

1. **Perbedaan Synchronous vs Asynchronous**:
   - Membandingkan eksekusi baris per baris yang memblokir alur (*blocking*) dengan eksekusi berbasis Event Loop (*non-blocking*).
2. **Pembuatan Objek Promise**:
   - Pola `new Promise((resolve, reject) => ...)` untuk menangani operasi yang membutuhkan waktu tunggu.
3. **Simulasi Penanganan Kesalahan**:
   - Validasi data ID tukang: Mengembalikan data tukang jika ID valid (`resolve`), atau melempar `Error` deskriptif jika tidak ditemukan (`reject`).
4. **Agregasi Data Paralel**:
   - Menggabungkan data profil tukang dengan statistik kepuasan kerja secara asinkron.

Untuk menjalankan file latihan ini secara terpisah melalui terminal Node.js:
```bash
npx ts-node exercise.ts
# atau
node exercise.ts
```

---

## 👤 Kontributor

* **Nama**: Asan Anta
* **Institusi**: Teknik Informatika — Universitas Muhammadiyah Malang (UMM)
* **GitHub**: [@AsanAnta](https://github.com/AsanAnta)

---

⭐ *Jika proyek ini bermanfaat, jangan lupa berikan bintang (star) di repositori ini!*
