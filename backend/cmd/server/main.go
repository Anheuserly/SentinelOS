package main

import (
	"log/slog"
	"net/http"
	"os"

	"github.com/sentinelos/sentinelos/backend/internal/api"
	"github.com/sentinelos/sentinelos/backend/internal/config"
	"github.com/sentinelos/sentinelos/backend/internal/websocket"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	cfg := config.Load()
	hub := websocket.NewHub(logger)

	go hub.Run()

	server := &http.Server{
		Addr:    cfg.Address(),
		Handler: api.NewRouter(cfg, hub, logger),
	}

	logger.Info("backend server starting", "address", cfg.Address())
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		logger.Error("backend server stopped", "error", err)
		os.Exit(1)
	}
}
