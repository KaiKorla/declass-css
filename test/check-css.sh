#!/bin/sh
# Native public-token audit. Output: stable id<TAB>status<TAB>details records.
# Playwright independently checks the source entry/layer contract; Lightning CSS
# owns general CSS parsing and bundling.
set -eu
LC_ALL=C
export LC_ALL
script_dir=$(CDPATH= cd -P "$(dirname "$0")" && pwd)
root=$(CDPATH= cd -P "$script_dir/.." && pwd)
case $# in
    0) ;;
    2) [ "$1" = --root ] || { printf '%s\n' 'Usage: check-css.sh [--root PATH]' >&2; exit 2; }
       root=$(CDPATH= cd -P "$2" && pwd) ;;
    *) printf '%s\n' 'Usage: check-css.sh [--root PATH]' >&2; exit 2 ;;
esac
set -- "$script_dir/public-tokens.tsv"
missing=
for name in tokens themes base typography structure content forms print; do
    file=$root/src/$name.css
    if [ ! -f "$file" ] || [ ! -r "$file" ]; then missing=$file; fi
    set -- "$@" "$file"
done
if [ ! -f "$root/examples/demo.css" ] || [ ! -r "$root/examples/demo.css" ]; then missing=$root/examples/demo.css; fi
set -- "$@" "$root/examples/demo.css"
if [ -n "$missing" ]; then
    printf 'static.public-token-interface\tFAIL\tMissing or unreadable stylesheet: %s\n' "$missing"
    printf 'static.token-dependencies\tFAIL\tMissing or unreadable stylesheet: %s\n' "$missing"
    exit 1
fi
exec awk -f "$script_dir/check-css.awk" "$@"
