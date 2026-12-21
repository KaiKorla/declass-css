#!/bin/sh
set -eu

version=0.23.6
sha256=8f5132b3522412d04e395e0b25f6d68613ad272a873e54a2b3ebf664873024a4

test "$RUNNER_OS" = Linux
test "$RUNNER_ARCH" = X64
install_dir=$(mktemp -d "$RUNNER_TEMP/declass-zola.XXXXXX")
cd "$install_dir"
archive="zola-v${version}-x86_64-unknown-linux-gnu.tar.gz"
curl --disable --fail --silent --show-error --location \
  --proto '=https' --proto-redir '=https' --connect-timeout 30 --max-time 120 \
  --output "$archive" "https://github.com/getzola/zola/releases/download/v${version}/$archive"
checksum=$(sha256sum "$archive")
if [ "${checksum%% *}" != "$sha256" ]; then
  printf 'Zola archive SHA-256 mismatch\n' >&2
  exit 1
fi
tar -xzf "$archive" -- zola
test -f zola
test ! -L zola
actual=$(./zola --version)
if [ "$actual" != "zola $version" ]; then
  printf 'Expected zola %s, got %s\n' "$version" "$actual" >&2
  exit 1
fi
printf 'Verified Zola %s (sha256:%s)\n' "$version" "$sha256"
printf '%s\n' "$install_dir" >> "$GITHUB_PATH"
