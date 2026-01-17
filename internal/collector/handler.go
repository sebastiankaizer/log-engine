package collector

import (
	"context"
)

type LogHandler struct {
	UnimplementedLogServiceServer
	// Tambahkan field ini agar server/main.go bisa mengirim channel ke sini
	LogChan chan *LogRequest
}

func (h *LogHandler) SendLog(ctx context.Context, req *LogRequest) (*LogResponse, error) {
	// Masukkan log ke dalam channel untuk diproses oleh worker
	if h.LogChan != nil {
		h.LogChan <- req
	}

	return &LogResponse{
		Success: true,
		Message: "Log received and queued",
	}, nil
}
