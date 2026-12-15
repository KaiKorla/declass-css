#!/bin/sh
set -eu

if [ "$GITHUB_REF_TYPE" = tag ]; then
  test "$PROFILE" = extended
fi
case "$PROFILE" in functional|extended) ;; *) exit 1 ;; esac
{
  echo '| Required automated job | Result |'
  echo '| --- | --- |'
  echo "| Static matrix | $STATIC |"
  echo "| Zola documentation and local links | $DOCS |"
  echo "| Three-platform distribution bytes | $DISTRIBUTION |"
  echo "| Functional browser matrix | $BROWSER |"
  if [ "$PROFILE" = extended ]; then
    echo "| Approved visual comparison matrix | $VISUAL |"
  else
    echo '| Approved visual comparison matrix | NOT EVALUATED |'
    echo ''
    echo 'Visual references were NOT EVALUATED; this profile cannot establish release readiness. Run extended validation with approved visual references and close every manual release gate.'
  fi
  echo ''
  echo 'Individual job summaries separate successful checks from expected browser failures. Unexpected failures and unexpected passes remain blocking.'
  echo 'Expected browser failures do not verify accessibility conformance. Native Safari keyboard verification and every manual release gate in docs/content/development/releasing.md remain mandatory.'
} >> "$GITHUB_STEP_SUMMARY"
test "$STATIC" = success
test "$DOCS" = success
test "$DISTRIBUTION" = success
test "$BROWSER" = success
test "${#MANIFEST}" = 64
case "$MANIFEST" in *[!0-9a-f]*) exit 1 ;; esac
if [ "$PROFILE" = extended ]; then
  test "$VISUAL" = success
  echo 'Required functional and approved-visual job results accepted; every manual release gate remains mandatory.' >> "$GITHUB_STEP_SUMMARY"
else
  echo 'Selected functional validation accepted; approved visual comparisons and every manual release gate remain open.' >> "$GITHUB_STEP_SUMMARY"
fi
echo "manifest_sha256=$MANIFEST" >> "$GITHUB_OUTPUT"
printf 'validated_sha=%s\n' "$EXPECTED_SHA" >> "$GITHUB_OUTPUT"
printf 'validation_url=%s\n' "$VALIDATION_URL" >> "$GITHUB_OUTPUT"
