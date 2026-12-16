#!/usr/bin/env bash
set -euo pipefail

BUNDLE_ID="com.ipss.panorama"
DEFAULT_DEVICE="iPhone 18 Pro"

usage() {
  cat <<'EOF'
Uso: ./scripts/ios-scenarios.sh <comando> [argumentos]

Comandos:
  boot [dispositivo]               Arranca el iOS Simulator (por defecto: iPhone 18 Pro)
  gps [santiago|valparaiso|lat,lon] Simula coordenadas GPS (por defecto: -33.4489,-70.6693)
  appearance <light|dark>          Cambia apariencia Light/Dark Mode en el Simulator activo
  reset-permissions                Reinicia permisos iOS (ubicación, cámara, fotos, calendario)
  screenshot <ruta.png>            Captura pantalla del Simulator activo
  logs                             Muestra logs nativos filtrados de Panorama
  help                             Muestra esta ayuda
EOF
}

cmd="${1:-help}"
shift || true

case "$cmd" in
  boot)
    device="${1:-$DEFAULT_DEVICE}"
    xcrun simctl boot "$device" || true
    open -a Simulator || true
    echo "Simulator listo: $device"
    ;;
  gps)
    target="${1:-santiago}"
    case "$target" in
      santiago) coords="-33.4489,-70.6693" ;;
      valparaiso) coords="-33.0472,-71.6127" ;;
      *) coords="$target" ;;
    esac
    xcrun simctl location booted set "$coords"
    echo "GPS simulado en: $coords"
    ;;
  appearance)
    mode="${1:-}"
    if [[ "$mode" != "light" && "$mode" != "dark" ]]; then
      echo "Error: especifica 'light' o 'dark'." >&2
      exit 1
    fi
    xcrun simctl ui booted appearance "$mode"
    echo "Apariencia cambiada a: $mode"
    ;;
  reset-permissions)
    xcrun simctl privacy booted reset all "$BUNDLE_ID"
    echo "Permisos reiniciados para $BUNDLE_ID"
    ;;
  screenshot)
    out="${1:-docs/evidencias/screenshot.png}"
    mkdir -p "$(dirname "$out")"
    xcrun simctl io booted screenshot "$out"
    echo "Captura guardada en: $out"
    ;;
  logs)
    xcrun simctl spawn booted log stream --predicate 'process == "Panorama"'
    ;;
  help|-h|--help)
    usage
    ;;
  *)
    echo "Comando desconocido: $cmd" >&2
    usage
    exit 1
    ;;
esac
