#!/bin/sh
set -eu

check_message() {
  LC_ALL=C awk '
    { sub(/\r$/, "") }
    NR == 1 {
      header = /^[[:alpha:]][[:alnum:]-]*(\([^()]*[^()[:space:]][^()]*\))?!?: [^[:space:]]/
    }
    NR == 2 && $0 !~ /^[[:space:]]*$/ { exit 1 }
    END { if (!header) exit 1 }
  '
}

reject_message() {
  printf '%s: expected a Conventional Commits 1.0.0 header (type(scope)!: description) and a blank line before any body or footers.\n' "$1" >&2
  exit 1
}

if [ "$#" -eq 0 ]; then
  check_message || reject_message 'Commit message'
  exit 0
fi

if [ "$#" -ne 2 ]; then
  echo 'Usage: sh tools/check-commit-message.sh [base-sha head-sha]' >&2
  exit 2
fi

for sha in "$1" "$2"; do
  case "$sha" in
    *[!0-9a-f]*|'') exit 2 ;;
  esac
  test "${#sha}" -eq 40 || exit 2
done

# An initial push has no previous tip. A missing nonzero endpoint is an error.
git cat-file -e "$2^{commit}"
if [ "$1" = 0000000000000000000000000000000000000000 ]; then
  commits=$(git rev-list "$2")
else
  git cat-file -e "$1^{commit}"
  commits=$(git rev-list "$1..$2")
fi

for commit in $commits; do
  message=$(git show --no-show-signature --no-notes --format=%B --no-patch "$commit")
  printf '%s\n' "$message" | check_message || reject_message "$commit"
done
