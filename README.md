# Distributed Log Engine

![Go](https://img.shields.io/badge/Go-1.21+-00ADD8?style=flat&logo=go&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat&logo=next.js&logoColor=white)
![gRPC](https://img.shields.io/badge/gRPC-High%20Performance-4285F4?style=flat&logo=google&logoColor=white)
![InfluxDB](https://img.shields.io/badge/InfluxDB-2.0-22ADF6?style=flat&logo=influxdb&logoColor=white)

Sebuah _high-performance log ingestion system_ yang dirancang untuk menangani traffic log masif secara terdistribusi. Proyek ini saya buat untuk mengeksplorasi bagaimana menangani ribuan request per detik menggunakan **Go**, **gRPC**, dan **Worker Pools** tanpa mengorbankan performa visualisasi di frontend.

Fokus utamanya adalah performa dan skalabilitas: data dikirim sangat cepat via gRPC, diproses secara _asynchronous_ oleh backend, disimpan ke InfluxDB, dan di-push secara _real-time_ ke dashboard Next.js lewat WebSockets.

## 🏗️ Architecture

Flow datanya didesain se-efisien mungkin, memisahkan proses _ingestion_ (terima data) dan _storage_ (simpan data) agar tidak terjadi _blocking_.

```mermaid
graph LR
    P[Producer / Simulator] -- "gRPC Stream" --> S[Server / Collector]
    subgraph Server Internals
        S -- "Dispatch Job" --> WP[Worker Pool]
        WP -- "Async Write" --> DB[(InfluxDB 2.0)]
        S -- "Broadcast Event" --> WS[WebSocket Hub]
    end
    WS -- "Live Updates" --> FE[Frontend Dashboard]
    FE -- "Fetch History" --> S
```

### Bagaimana cara kerjanya?

1.  **Producer (Simulator)**: Service simulasi yang nembakin ribuan _log events_ terus-menerus via gRPC untuk menguji ketahanan server.
2.  **Collector (Server)**: Backend service (Go) yang bertugas menerima stream. Di sini saya pakai **Worker Pool pattern** supaya server gak "mati" saat traffic melonjak; request diterima dulu, lalu diproses _background_ oleh worker yang tersedia.
3.  **Storage**: InfluxDB 2.0 dipilih karena kemampuannya menangani _time-series data_ dengan write speed yang jauh lebih cepat dibanding relational DB biasa.
4.  **Real-time Dashboard**: Frontend (Next.js 14) yang buka koneksi WebSocket ke server. Jadi begitu log masuk ke server, detik itu juga muncul di layar tanpa perlu refresh.

## ✨ Key Features

- **High-Throughput Ingestion**: Gak pakai REST API biasa, tapi full **gRPC** untuk komunikasi antar service biar _payload_ lebih kecil dan _latency_ rendah.
- **Concurrency Management**: Menggunakan native Go concurrency (Goroutines & Channels) dengan Worker Pool. Ini mencegah _resource exhaustion_ kalau tiba-tiba ada _spike_ traffic.
- **Real-time WebSocket**: Data log di-stream langsung ke browser. UI-nya otomatis update.
- **Dual Mode Data**: Dashboard bisa menampilkan gabungan data _live stream_ (WebSocket) dan data histori (InfluxDB) secara akurat.
- **Filtering**: Bisa filter log berdasarkan _severity_ (INFO, ERROR, FATAL) secara instan.

## 🛠️ Tech Stack

- **Backend**: Go (Golang), gRPC, Protobuf
- **Database**: InfluxDB 2.0 (Dockerized)
- **Frontend**: Next.js 14, Tailwind CSS, Shadcn/UI (opsional/if used), Lucide Icons
- **Infrastructure**: Docker Compose

## 🚀 Cara Menjalankan (Local Dev)

Pastikan di laptop sudah ada **Go 1.21+**, **Node.js**, dan **Docker**.

### 1. Nyalakan Database

Kita pakai Docker Compose buat jalanin InfluxDB biar praktis, gak perlu install manual di OS.

```bash
docker-compose up -d
```

_Tunggu sebentar sampai InfluxDB ready di localhost:8086._

### 2. Jalankan Backend (Collector)

Ini akan start gRPC server dan WebSocket handler.

```bash
go run cmd/server/main.go
```

_Server bakal listen di port `50051` (gRPC) dan `8080` (HTTP)._

### 3. Start Dashboard

Buka terminal baru, masuk ke folder frontend.

```bash
cd log-dashboard
npm run dev
```

_Buka `http://localhost:3000` di browser._

### 4. Spam Log (Simulasi Traffic)

Biar kelihatan grafiknya gerak, jalankan producer-nya.

```bash
go run cmd/producer/main.go
```

_Sekarang cek dashboard, harusnya log udah mulai masuk deras._

---

Project ini dibuat oleh **Kevin** sebagai eksperimen sistem terdistribusi.
