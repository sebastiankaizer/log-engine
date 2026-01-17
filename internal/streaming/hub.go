package streaming

import (
	"log"
	"net/http"
	"sync"

	"log-engine/internal/collector"

	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

type Hub struct {
	clients map[*websocket.Conn]bool
	mutex   sync.Mutex
}

func NewHub() *Hub {
	return &Hub{
		clients: make(map[*websocket.Conn]bool),
	}
}

func (h *Hub) HandleWS(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WS upgrade error: %v", err)
		return
	}
	h.mutex.Lock()
	h.clients[conn] = true
	h.mutex.Unlock()
}

func (h *Hub) BroadcastLog(l *collector.LogRequest) {
	h.mutex.Lock()
	defer h.mutex.Unlock()
	for client := range h.clients {
		err := client.WriteJSON(l)
		if err != nil {
			client.Close()
			delete(h.clients, client)
		}
	}
}
