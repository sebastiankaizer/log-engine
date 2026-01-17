package repository

import (
	"context"
	"time"

	"log-engine/internal/collector"

	influxdb2 "github.com/influxdata/influxdb-client-go/v2"
	"github.com/influxdata/influxdb-client-go/v2/api"
)

type LogRepository struct {
	client   influxdb2.Client
	writeAPI api.WriteAPIBlocking
}

func NewLogRepository(url, token, org, bucket string) *LogRepository {
	client := influxdb2.NewClient(url, token)
	writeAPI := client.WriteAPIBlocking(org, bucket)
	return &LogRepository{client: client, writeAPI: writeAPI}
}

func (r *LogRepository) SaveLog(ctx context.Context, l *collector.LogRequest) error {
	p := influxdb2.NewPoint("logs",
		map[string]string{
			"service_name": l.ServiceName,
			"level":        l.Level,
		},
		map[string]interface{}{
			"message":    l.Message,
			"latency_ms": l.LatencyMs,
			"trace_id":   l.TraceId,
		},
		time.Now())

	return r.writeAPI.WritePoint(ctx, p)
}
