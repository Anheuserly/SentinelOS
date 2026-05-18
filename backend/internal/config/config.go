package config

import "os"

type Config struct {
	Host        string
	Port        string
	AIEngineURL string
	JWTSecret   string
	DatabaseURL string
	RedisURL    string
	EventAPIKey string
}

func Load() Config {
	return Config{
		Host:        getEnv("SERVER_HOST", "0.0.0.0"),
		Port:        getEnv("SERVER_PORT", "8080"),
		AIEngineURL: getEnv("AI_ENGINE_URL", "http://localhost:8000"),
		JWTSecret:   getEnv("JWT_SECRET", "change_me_for_local_dev"),
		DatabaseURL: getEnv("DATABASE_URL", ""),
		RedisURL:    getEnv("REDIS_URL", ""),
		EventAPIKey: getEnv("INTERNAL_EVENT_API_KEY", "sentinelos-local-events"),
	}
}

func (c Config) Address() string {
	return c.Host + ":" + c.Port
}

func getEnv(key string, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}

	return value
}
