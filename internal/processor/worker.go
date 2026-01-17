package processor

import (
	"context"
	"log"
	"log-engine/internal/collector"
	"log-engine/internal/repository"
	"log-engine/internal/streaming" // Import Hub
)

type LogProcessor struct {
	repo    *repository.LogRepository
	hub     *streaming.Hub // Tambahkan ini
	LogChan chan *collector.LogRequest
}

func NewLogProcessor(repo *repository.LogRepository, hub *streaming.Hub) *LogProcessor {
	return &LogProcessor{
		repo:    repo,
		hub:     hub,
		LogChan: make(chan *collector.LogRequest, 100),
	}
}

func (p *LogProcessor) StartWorker(ctx context.Context) {
	log.Println("Worker processor dimulai...")
	for l := range p.LogChan {
		// 1. Simpan ke DB
		err := p.repo.SaveLog(ctx, l)
		if err != nil {
			log.Printf("Gagal simpan ke DB: %v", err)
		}

		// 2. Kirim ke WebSocket (Agar frontend terupdate real-time)
		p.hub.BroadcastLog(l)
	}
}
