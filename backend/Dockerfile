FROM golang:1.22-alpine AS build
WORKDIR /src
COPY go.mod ./
RUN go mod download
COPY . .
RUN go build -o /bin/sentinelos-api ./cmd/server

FROM alpine:3.20
WORKDIR /app
COPY --from=build /bin/sentinelos-api /app/sentinelos-api
EXPOSE 8080
CMD ["/app/sentinelos-api"]
