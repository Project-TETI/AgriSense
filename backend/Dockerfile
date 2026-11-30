FROM golang:1.26-alpine AS builder

WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/seed ./cmd/seed

FROM alpine:3.21

RUN apk add --no-cache ca-certificates tzdata \
    && addgroup -S agrisense \
    && adduser -S -G agrisense agrisense

WORKDIR /app

COPY --from=builder /out/api /app/api
COPY --from=builder /out/seed /app/seed
COPY data/catalog ./data/catalog
COPY migrations ./migrations

RUN mkdir -p /app/data && chown -R agrisense:agrisense /app

USER agrisense

EXPOSE 8080

CMD ["/app/api"]
