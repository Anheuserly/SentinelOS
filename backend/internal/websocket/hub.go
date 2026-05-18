package websocket

import (
	"crypto/sha1"
	"encoding/base64"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"sync"
	"time"
)

type Hub struct {
	clients    map[*Client]bool
	register   chan *Client
	unregister chan *Client
	broadcast  chan []byte
	logger     *slog.Logger
}

type Client struct {
	conn io.ReadWriteCloser
	mu   sync.Mutex
}

func NewHub(logger *slog.Logger) *Hub {
	return &Hub{
		clients:    make(map[*Client]bool),
		register:   make(chan *Client),
		unregister: make(chan *Client),
		broadcast:  make(chan []byte, 128),
		logger:     logger,
	}
}

func (h *Hub) Run() {
	ticker := time.NewTicker(15 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case client := <-h.register:
			h.clients[client] = true
			h.logger.Info("websocket client connected", "clients", len(h.clients))
		case client := <-h.unregister:
			if h.clients[client] {
				delete(h.clients, client)
				_ = client.conn.Close()
			}
		case message := <-h.broadcast:
			h.send(message)
		case tick := <-ticker.C:
			h.send([]byte(`{"type":"heartbeat","service":"sentinelos-backend","time":"` + tick.UTC().Format(time.RFC3339) + `"}`))
		}
	}
}

func (h *Hub) HandleConnection(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrade(w, r)
	if err != nil {
		h.logger.Error("websocket upgrade failed", "error", err)
		http.Error(w, "websocket upgrade failed", http.StatusBadRequest)
		return
	}

	client := &Client{conn: conn}
	h.register <- client
	go h.readLoop(client)
}

func (h *Hub) Broadcast(message []byte) {
	h.broadcast <- message
}

func (h *Hub) readLoop(client *Client) {
	defer func() {
		h.unregister <- client
	}()

	buffer := make([]byte, 512)
	for {
		if _, err := client.conn.Read(buffer); err != nil {
			return
		}
	}
}

func (h *Hub) send(message []byte) {
	for client := range h.clients {
		if err := client.writeText(message); err != nil {
			h.unregister <- client
		}
	}
}

func (c *Client) writeText(payload []byte) error {
	c.mu.Lock()
	defer c.mu.Unlock()

	frame := []byte{0x81}
	length := len(payload)
	switch {
	case length < 126:
		frame = append(frame, byte(length))
	case length <= 65535:
		frame = append(frame, 126, byte(length>>8), byte(length))
	default:
		return errors.New("websocket payload too large")
	}

	frame = append(frame, payload...)
	_, err := c.conn.Write(frame)
	return err
}

func upgrade(w http.ResponseWriter, r *http.Request) (io.ReadWriteCloser, error) {
	if !strings.EqualFold(r.Header.Get("Upgrade"), "websocket") {
		return nil, errors.New("missing websocket upgrade header")
	}

	key := r.Header.Get("Sec-WebSocket-Key")
	if key == "" {
		return nil, errors.New("missing websocket key")
	}

	hijacker, ok := w.(http.Hijacker)
	if !ok {
		return nil, errors.New("response writer does not support hijacking")
	}

	conn, rw, err := hijacker.Hijack()
	if err != nil {
		return nil, err
	}

	accept := websocketAccept(key)
	response := "HTTP/1.1 101 Switching Protocols\r\n" +
		"Upgrade: websocket\r\n" +
		"Connection: Upgrade\r\n" +
		"Sec-WebSocket-Accept: " + accept + "\r\n\r\n"

	if _, err := rw.WriteString(response); err != nil {
		_ = conn.Close()
		return nil, err
	}

	if err := rw.Flush(); err != nil {
		_ = conn.Close()
		return nil, err
	}

	return conn, nil
}

func websocketAccept(key string) string {
	hash := sha1.Sum([]byte(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"))
	return base64.StdEncoding.EncodeToString(hash[:])
}
