package api

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/sentinelos/sentinelos/backend/internal/config"
	"github.com/sentinelos/sentinelos/backend/internal/middleware"
	"github.com/sentinelos/sentinelos/backend/internal/websocket"
)

type healthResponse struct {
	Service string `json:"service"`
	Status  string `json:"status"`
	Version string `json:"version"`
	Time    string `json:"time"`
}

type operationalSnapshot struct {
	ServiceStatus string              `json:"serviceStatus"`
	ActiveDrones  int                 `json:"activeDrones"`
	TotalAlerts   int                 `json:"totalAlerts"`
	ThreatLevel   string              `json:"threatLevel"`
	GeneratedAt   string              `json:"generatedAt"`
	Drones        []droneSnapshot     `json:"drones"`
	Alerts        []alertSnapshot     `json:"alerts"`
	Cameras       []cameraSnapshot    `json:"cameras"`
	SystemHealth  []healthSnapshot    `json:"systemHealth"`
	Stats         []statSnapshot      `json:"stats"`
	Summary       intelligenceSummary `json:"summary"`
}

type droneSnapshot struct {
	ID         string `json:"id"`
	Risk       string `json:"risk"`
	Sector     string `json:"sector"`
	AltitudeM  int    `json:"altitudeM"`
	SpeedKMH   int    `json:"speedKmh"`
	Heading    string `json:"heading"`
	Confidence int    `json:"confidence"`
	Status     string `json:"status"`
}

type alertSnapshot struct {
	Level      string `json:"level"`
	Title      string `json:"title"`
	Sector     string `json:"sector"`
	Confidence int    `json:"confidence"`
	Time       string `json:"time"`
}

type cameraSnapshot struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Status string `json:"status"`
	Track  string `json:"track"`
}

type healthSnapshot struct {
	Label string `json:"label"`
	Value string `json:"value"`
	Level int    `json:"level"`
}

type statSnapshot struct {
	Label string `json:"label"`
	Value string `json:"value"`
	Trend string `json:"trend"`
}

type intelligenceSummary struct {
	Text       string `json:"text"`
	Threat     string `json:"threat"`
	Confidence int    `json:"confidence"`
	ETA        string `json:"eta"`
}

type detectionEvent struct {
	ID          string   `json:"id"`
	Source      string   `json:"source"`
	FrameID     string   `json:"frameId"`
	Label       string   `json:"label"`
	Confidence  float64  `json:"confidence"`
	TrackID     string   `json:"trackId"`
	Sector      string   `json:"sector"`
	AltitudeM   int      `json:"altitudeM"`
	SpeedKMH    int      `json:"speedKmh"`
	BoundingBox bbox     `json:"boundingBox"`
	Timestamp   string   `json:"timestamp"`
	Tags        []string `json:"tags"`
}

type bbox struct {
	X      float64 `json:"x"`
	Y      float64 `json:"y"`
	Width  float64 `json:"width"`
	Height float64 `json:"height"`
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type loginResponse struct {
	Token    string `json:"token"`
	Operator string `json:"operator"`
	Role     string `json:"role"`
}

type ackRequest struct {
	OperatorID string `json:"operatorId"`
	Note       string `json:"note"`
}

type operationalState struct {
	mu         sync.RWMutex
	detections []detectionEvent
}

var state = &operationalState{}

func NewRouter(cfg config.Config, hub *websocket.Hub, logger *slog.Logger) http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, healthResponse{
			Service: "sentinelos-backend",
			Status:  "ok",
			Version: "0.1.0",
			Time:    time.Now().UTC().Format(time.RFC3339),
		})
	})

	mux.HandleFunc("GET /api/v1/status", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{
			"aiEngineUrl": cfg.AIEngineURL,
			"mode":        "phase-1-foundation",
		})
	})

	mux.HandleFunc("GET /api/v1/overview", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, newOperationalSnapshot())
	})

	mux.HandleFunc("POST /api/v1/auth/login", func(w http.ResponseWriter, r *http.Request) {
		var payload loginRequest
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			writeError(w, http.StatusBadRequest, "invalid login payload")
			return
		}

		if payload.Email == "" || payload.Password == "" {
			writeError(w, http.StatusBadRequest, "email and password are required")
			return
		}

		token := signToken(cfg.JWTSecret, payload.Email, "operator")
		writeJSON(w, http.StatusOK, loginResponse{Token: token, Operator: payload.Email, Role: "operator"})
	})

	mux.HandleFunc("POST /api/v1/events/detections", func(w http.ResponseWriter, r *http.Request) {
		if !hasValidBearer(r, cfg.JWTSecret) && r.Header.Get("X-SentinelOS-Event-Key") != cfg.EventAPIKey {
			writeError(w, http.StatusUnauthorized, "missing or invalid event credential")
			return
		}

		var event detectionEvent
		if err := json.NewDecoder(r.Body).Decode(&event); err != nil {
			writeError(w, http.StatusBadRequest, "invalid detection event")
			return
		}

		if event.ID == "" {
			event.ID = "evt-" + time.Now().UTC().Format("20060102150405.000000000")
		}
		if event.Timestamp == "" {
			event.Timestamp = time.Now().UTC().Format(time.RFC3339)
		}

		state.addDetection(event)

		message, err := json.Marshal(map[string]any{
			"type":  "detection.created",
			"event": event,
		})
		if err != nil {
			writeError(w, http.StatusInternalServerError, "failed to encode event")
			return
		}

		hub.Broadcast(message)
		logger.Info("detection event accepted", "eventId", event.ID, "source", event.Source, "confidence", event.Confidence)
		writeJSON(w, http.StatusAccepted, event)
	})

	mux.HandleFunc("POST /api/v1/alerts/{id}/acknowledge", func(w http.ResponseWriter, r *http.Request) {
		if !hasValidBearer(r, cfg.JWTSecret) {
			writeError(w, http.StatusUnauthorized, "missing or invalid bearer token")
			return
		}

		var payload ackRequest
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			writeError(w, http.StatusBadRequest, "invalid acknowledgement payload")
			return
		}

		alertID := r.PathValue("id")
		writeJSON(w, http.StatusOK, map[string]string{
			"alertId":    alertID,
			"operatorId": payload.OperatorID,
			"status":     "acknowledged",
			"time":       time.Now().UTC().Format(time.RFC3339),
		})
	})

	mux.HandleFunc("GET /ws/events", hub.HandleConnection)

	return middleware.WithLogging(middleware.WithCORS(mux), logger)
}

func newOperationalSnapshot() operationalSnapshot {
	recentDetections := state.recentDetections()
	snapshot := operationalSnapshot{
		ServiceStatus: "operational",
		ActiveDrones:  23,
		TotalAlerts:   7,
		ThreatLevel:   "high",
		GeneratedAt:   time.Now().UTC().Format(time.RFC3339),
		Drones: []droneSnapshot{
			{ID: "DR-019", Risk: "High", Sector: "Sector A-14", AltitudeM: 210, SpeedKMH: 78, Heading: "NE", Confidence: 94, Status: "Active lock"},
			{ID: "DR-023", Risk: "High", Sector: "Sector A-14", AltitudeM: 180, SpeedKMH: 65, Heading: "W", Confidence: 88, Status: "Approaching zone"},
			{ID: "DR-007", Risk: "Medium", Sector: "South Gate", AltitudeM: 150, SpeedKMH: 62, Heading: "N", Confidence: 76, Status: "Tracked"},
			{ID: "DR-012", Risk: "Low", Sector: "North Perimeter", AltitudeM: 120, SpeedKMH: 45, Heading: "SE", Confidence: 71, Status: "Tracked"},
			{ID: "DR-021", Risk: "Low", Sector: "West Perimeter", AltitudeM: 198, SpeedKMH: 32, Heading: "E", Confidence: 65, Status: "Verifying"},
		},
		Alerts: []alertSnapshot{
			{Level: "High Threat", Title: "Unknown Drone Detected", Sector: "Sector A-14", Confidence: 94, Time: "14:32:21"},
			{Level: "Warning", Title: "Swarm Formation Detected", Sector: "3 Objects Approaching", Confidence: 82, Time: "14:31:45"},
			{Level: "Caution", Title: "Restricted Zone Boundary", Sector: "Drone Entered Zone", Confidence: 76, Time: "14:30:11"},
			{Level: "Info", Title: "New Drone Detected", Sector: "Sector B-7", Confidence: 65, Time: "14:28:59"},
		},
		Cameras: []cameraSnapshot{
			{ID: "CAM-01", Name: "North Perimeter", Status: "live", Track: "DR-012"},
			{ID: "CAM-02", Name: "East Tower", Status: "ai_lock", Track: "DR-019"},
			{ID: "CAM-03", Name: "South Gate", Status: "live", Track: "DR-007"},
			{ID: "CAM-04", Name: "West Perimeter", Status: "live", Track: "DR-021"},
		},
		SystemHealth: []healthSnapshot{
			{Label: "AI Engine", Value: "Online", Level: 100},
			{Label: "Video Streams", Value: "Online", Level: 100},
			{Label: "Database", Value: "Online", Level: 100},
			{Label: "Storage", Value: "82%", Level: 82},
			{Label: "GPU Usage", Value: "63%", Level: 63},
			{Label: "CPU Usage", Value: "48%", Level: 48},
			{Label: "Memory", Value: "76%", Level: 76},
			{Label: "Network", Value: "Stable", Level: 88},
		},
		Stats: []statSnapshot{
			{Label: "Total Detected", Value: "87", Trend: "up"},
			{Label: "Active Drones", Value: "23", Trend: "up"},
			{Label: "High Threat", Value: "5", Trend: "up"},
			{Label: "Neutralized", Value: "2", Trend: "stable"},
		},
		Summary: intelligenceSummary{
			Text:       "3 unidentified aerial objects detected. Movement pattern indicates coordinated swarm behavior.",
			Threat:     "high",
			Confidence: 87,
			ETA:        "2m 14s",
		},
	}

	for _, event := range recentDetections {
		confidence := int(event.Confidence * 100)
		if confidence > 100 {
			confidence = 100
		}

		snapshot.Drones = append([]droneSnapshot{{
			ID:         fallbackTrackID(event),
			Risk:       riskFromConfidence(event.Confidence),
			Sector:     event.Sector,
			AltitudeM:  event.AltitudeM,
			SpeedKMH:   event.SpeedKMH,
			Heading:    "live",
			Confidence: confidence,
			Status:     "Live AI event",
		}}, snapshot.Drones...)

		snapshot.Alerts = append([]alertSnapshot{{
			Level:      alertLevelFromConfidence(event.Confidence),
			Title:      event.Label,
			Sector:     event.Sector,
			Confidence: confidence,
			Time:       displayTime(event.Timestamp),
		}}, snapshot.Alerts...)
	}

	if len(recentDetections) > 0 {
		snapshot.ActiveDrones = len(snapshot.Drones)
		snapshot.TotalAlerts = len(snapshot.Alerts)
		snapshot.Stats[0].Value = fmt.Sprintf("%d", 87+len(recentDetections))
		snapshot.Stats[1].Value = fmt.Sprintf("%d", snapshot.ActiveDrones)
		snapshot.Stats[2].Value = fmt.Sprintf("%d", highThreatCount(snapshot.Alerts))
		snapshot.Summary.Text = fmt.Sprintf("%d live AI detection event(s) received. Latest event is being tracked from %s.", len(recentDetections), recentDetections[0].Source)
		snapshot.Summary.Confidence = int(recentDetections[0].Confidence * 100)
		snapshot.Summary.ETA = "live"
	}

	return snapshot
}

func (s *operationalState) addDetection(event detectionEvent) {
	s.mu.Lock()
	defer s.mu.Unlock()

	s.detections = append([]detectionEvent{event}, s.detections...)
	if len(s.detections) > 25 {
		s.detections = s.detections[:25]
	}
}

func (s *operationalState) recentDetections() []detectionEvent {
	s.mu.RLock()
	defer s.mu.RUnlock()

	result := make([]detectionEvent, len(s.detections))
	copy(result, s.detections)
	return result
}

func fallbackTrackID(event detectionEvent) string {
	if event.TrackID != "" {
		return event.TrackID
	}
	return event.ID
}

func riskFromConfidence(confidence float64) string {
	if confidence >= 0.85 {
		return "High"
	}
	if confidence >= 0.7 {
		return "Medium"
	}
	return "Low"
}

func alertLevelFromConfidence(confidence float64) string {
	if confidence >= 0.85 {
		return "High Threat"
	}
	if confidence >= 0.7 {
		return "Warning"
	}
	return "Info"
}

func highThreatCount(alerts []alertSnapshot) int {
	count := 0
	for _, alert := range alerts {
		if strings.Contains(strings.ToLower(alert.Level), "high") {
			count++
		}
	}
	return count
}

func displayTime(value string) string {
	parsed, err := time.Parse(time.RFC3339, value)
	if err != nil {
		return time.Now().UTC().Format("15:04:05")
	}
	return parsed.Format("15:04:05")
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)

	if err := json.NewEncoder(w).Encode(payload); err != nil {
		http.Error(w, "failed to encode response", http.StatusInternalServerError)
	}
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func signToken(secret string, subject string, role string) string {
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	claims := fmt.Sprintf(`{"sub":%q,"role":%q,"iat":%d}`, subject, role, time.Now().Unix())
	body := base64.RawURLEncoding.EncodeToString([]byte(claims))
	unsigned := header + "." + body
	signature := sign(unsigned, secret)
	return unsigned + "." + signature
}

func hasValidBearer(r *http.Request, secret string) bool {
	header := r.Header.Get("Authorization")
	if !strings.HasPrefix(header, "Bearer ") {
		return false
	}

	token := strings.TrimPrefix(header, "Bearer ")
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return false
	}

	expected := sign(parts[0]+"."+parts[1], secret)
	return hmac.Equal([]byte(parts[2]), []byte(expected))
}

func sign(payload string, secret string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(payload))
	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}
