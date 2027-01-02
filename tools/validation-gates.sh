#!/bin/sh
set -eu
# Keep hexadecimal ranges bytewise under every caller locale.
export LC_ALL=C

# Reusable calls inherit the caller's event. A signed tag can never opt down.
case "$GITHUB_EVENT_NAME:$GITHUB_REF_TYPE:$PROFILE" in
  pull_request:branch:standard|push:branch:standard|push:tag:extended|workflow_dispatch:branch:*|workflow_dispatch:tag:extended) ;;
  *) exit 1 ;;
esac
test "${#EXPECTED_SHA}" = 40
case "$EXPECTED_SHA" in *[!0-9a-f]*) exit 1 ;; esac
test "$EXPECTED_SHA" = "$GITHUB_SHA"

{
  echo '| Required automated job | Result |'
  echo '| --- | --- |'
  echo "| Profile | $PROFILE |"
  echo "| Static and distribution | $STATIC |"
  echo "| Zola documentation and local links | $DOCS |"
  echo "| Three-platform distribution bytes | $DISTRIBUTION |"
  echo "| Linux functional engines | $BROWSER |"
  echo "| Edge and macOS WebKit | $PLATFORM |"
  echo "| Approved visual comparison matrix | $VISUAL |"
  echo ''
  if [ "$PROFILE" != extended ]; then
    echo 'Approved visual comparisons were NOT EVALUATED. This profile cannot authorize a release.'
  fi
  echo 'Individual job summaries separate successful checks from expected browser failures. Unexpected failures and unexpected passes remain blocking.'
  echo 'Expected browser failures do not verify accessibility conformance. Native Safari keyboard verification and every manual release gate in docs/engineering/releasing.md remain mandatory.'
} >> "$GITHUB_STEP_SUMMARY"
# An omitted job has an empty result. Only the exact native skips below are valid.
test "$STATIC" = success
test "$DOCS" = success
case "$PROFILE:$DISTRIBUTION:$BROWSER:$PLATFORM:$VISUAL" in
  standard:skipped:success:skipped:skipped)
    test -z "$MANIFEST$COMPARED_ATTEMPT"
    exit 0 ;;
  compatibility:success:skipped:success:skipped|extended:success:success:success:success) ;;
  *) exit 1 ;;
esac

test "${#MANIFEST}" = 64
case "$MANIFEST" in *[!0-9a-f]*) exit 1 ;; esac
test -n "$COMPARED_ATTEMPT"
test "$COMPARED_ATTEMPT" = "$GITHUB_RUN_ATTEMPT"
test "$PROFILE" = extended || exit 0

test "$VALIDATION_URL" = "$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/attempts/$GITHUB_RUN_ATTEMPT"
echo 'Extended automated evidence accepted. Every manual release gate remains mandatory.' >> "$GITHUB_STEP_SUMMARY"
printf 'manifest_sha256=%s\nvalidated_sha=%s\nvalidation_url=%s\n' "$MANIFEST" "$EXPECTED_SHA" "$VALIDATION_URL" >> "$GITHUB_OUTPUT"
