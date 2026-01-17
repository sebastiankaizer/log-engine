package main

import (
	"context"
	"log"
	"math/rand"
	"time"

	"log-engine/internal/collector"

	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
)

func main() {
	// 1. Koneksi ke server gRPC (Port 50051)
	conn, err := grpc.NewClient("localhost:50051", grpc.WithTransportCredentials(insecure.NewCredentials()))
	if err != nil {
		log.Fatalf("Gagal koneksi ke server gRPC: %v", err)
	}
	defer conn.Close()

	client := collector.NewLogServiceClient(conn)

	// List data untuk simulasi
	services := []string{"payment-service", "order-service", "shipping-service", "auth-service"}
	levels := []string{"INFO", "ERROR", "FATAL"}
	messages := []string{
		"User checkout success",
		"Failed to connect to payment gateway",
		"Database connection timeout",
		"New user registered",
		"Unauthorized access attempt",
	}

	log.Println("Simulator Producer dimulai. Mengirim log ke server...")

	for {
		// Buat data log acak
		req := &collector.LogRequest{
			ServiceName: services[rand.Intn(len(services))],
			Level:       levels[rand.Intn(len(levels))],
			Message:     messages[rand.Intn(len(messages))],
			LatencyMs:   int64(rand.Intn(2000)), // Simulasi latency 0-2 detik
			TraceId:     "tx-" + time.Now().Format("150405"),
			Timestamp:   time.Now().Format(time.RFC3339),
		}

		// Kirim via gRPC
		_, err := client.SendLog(context.Background(), req)
		if err != nil {
			log.Printf("Gagal kirim log: %v", err)
		} else {
			log.Printf("Log Terkirim: [%s] %s", req.Level, req.ServiceName)
		}

		// Kirim log setiap 1 detik
		time.Sleep(1 * time.Second)
	}
}
