# Backend

The backend is the SentinelOS API gateway and realtime event service. It will own REST APIs, authentication, audit logs, event processing, database access, Redis integration, and WebSocket delivery to operators.

## Modules

- `cmd/server`: Service entrypoint.
- `internal/api`: HTTP route registration and handlers.
- `internal/auth`: JWT and future RBAC logic.
- `internal/config`: Environment-driven configuration.
- `internal/database`: PostgreSQL connection layer.
- `internal/middleware`: HTTP middleware.
- `internal/services`: Business services and external AI engine client code.
- `internal/websocket`: Realtime client hub and event broadcast.

