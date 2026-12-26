# Riff fretboard map: run `just` to list recipes, `just riff` to start the app

# List available recipes
default:
    @just --list --justfile {{justfile()}}

# Start the app and open it in the browser (Ctrl+C stops it)
riff port="8737":
    #!/usr/bin/env bash
    set -euo pipefail
    dir={{quote(justfile_directory())}}
    url="http://localhost:{{port}}/"
    is_riff() { curl -fs --max-time 2 "$url" 2>/dev/null | cmp -s - "$dir/index.html"; }
    open_page() {
        if command -v xdg-open >/dev/null; then
            xdg-open "$url" >/dev/null 2>&1
        else
            open "$url" >/dev/null 2>&1
        fi || echo "Open $url in your browser"
    }
    if is_riff; then
        echo "Already running at $url"
        open_page
        exit 0
    fi
    python3 -m http.server {{port}} --bind 127.0.0.1 --directory "$dir" &
    server=$!
    trap 'kill "$server" 2>/dev/null || true' EXIT
    trap 'exit 0' INT TERM
    for _ in {1..50}; do
        if ! kill -0 "$server" 2>/dev/null; then
            echo "Could not start on port {{port}}. Try another: just riff 8738" >&2
            exit 1
        fi
        if is_riff; then
            echo "Riff fretboard map: $url  (Ctrl+C to stop)"
            open_page
            wait "$server"
            exit 0
        fi
        sleep 0.1
    done
    echo "The server did not respond at $url" >&2
    exit 1
