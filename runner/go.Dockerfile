# Go test runner image. Debian-based because `go test -race` needs cgo and gcc.
FROM golang:1.25-bookworm

ENV CGO_ENABLED=1 GOFLAGS=-mod=mod GOTOOLCHAIN=local

# Pre-build the standard library with the race detector so the first real
# run doesn't spend 20+ seconds compiling it.
RUN mkdir /warm && cd /warm \
 && go mod init warm \
 && printf 'package warm\nimport "testing"\nfunc TestWarm(t *testing.T) {}\n' > warm_test.go \
 && go test -race ./... \
 && cd / && rm -rf /warm
