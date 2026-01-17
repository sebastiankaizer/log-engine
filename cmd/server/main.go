package main

import (
	"context"
	"log"
	"net"
	"net/http"

	"log-engine/internal/collector"
	"log-engine/internal/processor"
	"log-engine/internal/repository"
	"log-engine/internal/streaming"

	"google.golang.org/grpc"
)

func main() {
	// Konfigurasi
	const (
		grpcPort = ":50051"
		httpPort = ":8080"
		dbURL    = "http://localhost:8086"
		dbToken  = "my-super-secret-auth-token"
		dbOrg    = "sporton"
		dbBucket = "logs_monitoring"
	)

	// 1. Inisialisasi Komponen
	hub := streaming.NewHub()
	repo := repository.NewLogRepository(dbURL, dbToken, dbOrg, dbBucket)
	proc := processor.NewLogProcessor(repo, hub)

	// 2. Jalankan Worker & WebSocket Server
	go proc.StartWorker(context.Background())

	// Jalankan HTTP Server untuk WebSocket secara asinkron
	http.HandleFunc("/ws", hub.HandleWS)
	log.Printf("WebSocket server berjalan di port %s/ws", httpPort)
	go func() {
		if err := http.ListenAndServe(httpPort, nil); err != nil {
			log.Fatalf("HTTP server gagal: %v", err)
		}
	}()

	// 3. Jalankan gRPC Server
	lis, err := net.Listen("tcp", grpcPort)
	if err != nil {
		log.Fatalf("Gagal mendengarkan gRPC: %v", err)
	}

	grpcServer := grpc.NewServer()
	collector.RegisterLogServiceServer(grpcServer, &collector.LogHandler{
		LogChan: proc.LogChan,
	})

	log.Printf("gRPC server berjalan di port %s", grpcPort)
	if err := grpcServer.Serve(lis); err != nil {
		log.Fatalf("gRPC server gagal: %v", err)
	}
}
