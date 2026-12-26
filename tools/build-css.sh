#!/bin/sh
set -eu
export LC_ALL=C

if [ "$(head -n 1 LICENSE)" != 'MIT License' ] ||
   [ "$(tail -c 1 LICENSE | wc -l)" -ne 1 ] ||
   grep -Fq "$(printf '\r')" LICENSE || grep -Fq '*/' LICENSE; then
    echo 'LICENSE must be canonical LF text that fits in a CSS comment.' >&2
    exit 1
fi

mkdir -p build
work=$(mktemp -d build/.distribution.XXXXXX)
trap 'rm -rf "$work"' 0
trap 'exit 1' HUP INT TERM
banner=$(printf '/*!\n' && cat LICENSE && printf '*/\n')
targets='chrome 123, firefox 121, safari 17.5'

compile() {
    output=$1
    shift
    raw=$output.raw
    lightningcss --bundle --targets "$targets" "$@" src/semantic.css -o "$raw"
    css=$(cat "$raw")
    case "$css" in
        *"$banner"*) echo "$output already contains the license banner." >&2; exit 1 ;;
    esac
    if ! grep -q '[^[:space:]]' "$raw" || grep -Eiq '@import([^[:alnum:]_]|$)' "$raw"; then
        echo "$output must be a nonempty standalone bundle." >&2
        exit 1
    fi
    { printf '%s\n' "$banner" && cat "$raw"; } > "$output"
}

build_distribution() {
    mkdir "$1"
    compile "$1/declass.css"
    compile "$1/declass.min.css" --minify
    cp LICENSE "$1/LICENSE"
}

mode=${1:-}
set -- declass.css declass.min.css LICENSE
build_distribution "$work/first"
if [ "$mode" = --check ]; then
    build_distribution "$work/second"
    for file do cmp "$work/first/$file" "$work/second/$file"; done
    (
        cd "$work/first"
        if command -v sha256sum >/dev/null 2>&1; then
            sums=$(sha256sum -b "$@")
        else
            sums=$(shasum -a 256 -b "$@")
        fi
        # Hash exact bytes and retain the established two-space manifest format.
        printf '%s\n' "$sums" | sed 's/ \*/  /' > SHA256SUMS
    )
fi
mv "$work/first/declass.css" "$work/first/declass.min.css" "$work/first/LICENSE" build/
if [ "$mode" = --check ]; then mv "$work/first/SHA256SUMS" build/; fi
