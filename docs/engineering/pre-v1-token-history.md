# Pre-v1 token history

## Breaking namespace migration

T03 migrates all 49 public names from `--sf-<suffix>` to `--declass-<suffix>`
for v1.0.0. Suffixes, defaults, dependencies and inheritance are unchanged. Update
consumer custom-property declarations and `var()` references together with the
framework stylesheet. There are no legacy aliases or fallbacks: old-name overrides
no longer customize the framework. The examples below use the implemented namespace.

### Page-width migration (T04.9a)

Following T03, T04.9a intentionally changes `--declass-content-width` from a `70ch`
body/overlay measure to the common content-region maximum, defaulting to `75rem`.
Four new width tokens bring the inventory to 53; all other defaults are preserved.
Native overlays now have an independent internal `70ch` maximum, unaffected by any
page-width token. Consumers that need a narrower reading measure can set
`--declass-main-width: 70ch` separately. Review existing content-width overrides:
they now bound main and the optional outer aside's common region, not the body.
See the [implemented layout contract](../content/layout-media.md#document-layout-and-navigation).
