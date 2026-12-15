+++
title = "Visual reference approval"
description = "Maintainer acceptance, redistribution and checksums for the 60 Linux visual references."
template = "page.html"
weight = 26
+++

On 2026-12-11, maintainer Kai (@KaiKorla) confirmed no visual issues in the overview and explicitly approved each of the 60 PNGs below as a canonical visual reference and for redistribution with the MIT-licensed project source. Publication remains a separate maintainer decision.

The candidates came from one capture on GitHub-hosted Ubuntu 24.04 x64 image
`20261129.29.1`, with Node `24.15.0`, npm `11.12.1` and Playwright `1.64.1`.
All three engines recorded matching font inventories. Maintainers retain the
original capture provenance and artifact identifiers with the approval evidence.

Source files are under `snapshots/browser/visual.spec.ts/{engine}-linux/` within the corresponding candidate artifact. Approved copies use the same filename under `test/baselines/browser/visual.spec.ts/{engine}-linux/`. All copies were checked byte-for-byte against the recorded PNG SHA-256 values.

The six popover decisions cover the captured viewport. The [popover qualification](@/development/popover-focus-qualification.md) records separate keyboard, overlap and viewport limits. The [visual baseline procedure](@/development/visual-baselines.md) governs later updates and strict comparisons.

The approval record and transfer received AI assistance. The approval decisions are the maintainer’s.

## Chromium on Linux

Browser `156.0.8078.4 / r1248`.

| PNG | Pixels | SHA-256 | Maintainer decision |
| --- | --- | --- | --- |
| `overview-blue-light.png` | 1024 × 900 | `89d525888481cad2cc96da5ff1fe439e3d751837cc28756ac0cc59f171e9ebaa` | Approved for baseline use and redistribution |
| `overview-blue-dark.png` | 1024 × 900 | `8616e63b36195c83200047bdcc86c979ce2c396444e9fc87741586f6979036e6` | Approved for baseline use and redistribution |
| `overview-green-light.png` | 1024 × 900 | `c072c86d480464635415ec833ceeb74cbaf49542729c7f6759c654ac57f735a1` | Approved for baseline use and redistribution |
| `overview-green-dark.png` | 1024 × 900 | `0308d41f49306fee7b8231ca1c274c3ef6a12a4f5636ac908da6c4696a9aab37` | Approved for baseline use and redistribution |
| `overview-violet-light.png` | 1024 × 900 | `34f752d30257f374d4ef4e6a49b8b6ad14abc3e1608b06df095bda87d33e67e2` | Approved for baseline use and redistribution |
| `overview-violet-dark.png` | 1024 × 900 | `18ea005e2840adf33eeb49fb4ad988b8d4db697610e8b6512d6a396af4b1bc26` | Approved for baseline use and redistribution |
| `overview-orange-light.png` | 1024 × 900 | `25683f1a37e6c1470e6be389df15c138555e58fa29347e7870a7343dc320d9fd` | Approved for baseline use and redistribution |
| `overview-orange-dark.png` | 1024 × 900 | `6defc79aa399b3439edf6b5522e8d1037392a711a5aef61273acfc539608921a` | Approved for baseline use and redistribution |
| `forms-focus-light.png` | 320 × 900 | `aa9ccc287ad89daf923b7c188265ecf421b13901809c2acd91ff475125fe1441` | Approved for baseline use and redistribution |
| `forms-focus-dark.png` | 320 × 900 | `41405bc34ba2eb00f4aeeb0e86f3b28923b9ca6a4b4a0d8fde8ca95fab051557` | Approved for baseline use and redistribution |
| `scoped-themes-light.png` | 320 × 900 | `dfe78b17e2b41918d862f300b15203d6016ebe116991c216883c12615752600f` | Approved for baseline use and redistribution |
| `scoped-themes-dark.png` | 320 × 900 | `bcb69161f7341636f42505f1caddc7a879bc8771adacf4cf34b6bf84e9f71119` | Approved for baseline use and redistribution |
| `dialog-light.png` | 320 × 900 | `322174044bb5119b495df1b10dba2d0333de36726227c3e3ae4d3a7a9a193f3f` | Approved for baseline use and redistribution |
| `dialog-dark.png` | 320 × 900 | `7d9df69801e059b8a5491ac7c3b1e33e38f6bbaf507b85c88f912c5f165eb73d` | Approved for baseline use and redistribution |
| `popover-light.png` | 320 × 900 | `3b3754cac1a9bad1e8f44f502e1fa73cba78e81cc6af123b7fc290dabf3c429c` | Approved for baseline use and redistribution |
| `popover-dark.png` | 320 × 900 | `8e43c69989d68409fddfcb6bd383bf9d9fbfe2ee47274fb963eb8cde80d92b59` | Approved for baseline use and redistribution |
| `media-light.png` | 320 × 900 | `1517e3623c960a554b53577867cac822d1e8f51bd02c92219dd80007570de210` | Approved for baseline use and redistribution |
| `media-dark.png` | 320 × 900 | `dbd8063a2330d401de6a17165c5ed257a7a096f441bb3a9f0abcf72cab4c165e` | Approved for baseline use and redistribution |
| `media-controls-light.png` | 320 × 900 | `3d379ba16c19f935c02781c3ae9f8f0b8ff1a05a0ed6450b67d1462f1137d965` | Approved for baseline use and redistribution |
| `media-controls-dark.png` | 320 × 900 | `cf81863685614d6a4cc53bfb401a0967be3c7657c1dbe1f213be2ba5eabe9076` | Approved for baseline use and redistribution |

## Firefox on Linux

Browser `157.0 / r1555`.

| PNG | Pixels | SHA-256 | Maintainer decision |
| --- | --- | --- | --- |
| `overview-blue-light.png` | 1024 × 900 | `5763641ff05476ca1e2172d180a86b1705ccca730ac7c4e242a0d014abb0cf81` | Approved for baseline use and redistribution |
| `overview-blue-dark.png` | 1024 × 900 | `9ed7b9d5eedf14cc305563d4cd23eb0d40c43e774dfd68a2244594f231e821ce` | Approved for baseline use and redistribution |
| `overview-green-light.png` | 1024 × 900 | `4b14d3e233cb19acca531b2594f851461deca4092edeb1884078b7b388b1d08b` | Approved for baseline use and redistribution |
| `overview-green-dark.png` | 1024 × 900 | `0b2c59d8c8bd5fddcd80fc438d3327d59300482e39f95f7a3f539cbe317f60cf` | Approved for baseline use and redistribution |
| `overview-violet-light.png` | 1024 × 900 | `9a283a36c9bd91aaab4c60841513953e040b21be9e664b2fb4f95952159928e9` | Approved for baseline use and redistribution |
| `overview-violet-dark.png` | 1024 × 900 | `d09ea4462f5cd7878baf5b15b97f1d5c88a37630f4346dd4893c257061e67a04` | Approved for baseline use and redistribution |
| `overview-orange-light.png` | 1024 × 900 | `b63076784cea98c50c29172acf82d862b5c2aaf95c135beb865b19e1e05cfd55` | Approved for baseline use and redistribution |
| `overview-orange-dark.png` | 1024 × 900 | `23b5068b6fc69d0e241d229200275466cc317d9fe6d6b315a0a336ce651de228` | Approved for baseline use and redistribution |
| `forms-focus-light.png` | 320 × 900 | `94551856e9091f23c91ea9d2d3401964854bf347e616b04a3415ef7644f3bba8` | Approved for baseline use and redistribution |
| `forms-focus-dark.png` | 320 × 900 | `566bb5d9f4da8667370e74b90046e1bcf0838bea9d0013686c43fcd30d42c21e` | Approved for baseline use and redistribution |
| `scoped-themes-light.png` | 320 × 900 | `4b588a3b01c1748e7ec098cc43980574f2302eb9ae88fe1af1750daf2795dfd3` | Approved for baseline use and redistribution |
| `scoped-themes-dark.png` | 320 × 900 | `7742541710e74e83fa4c511b184468b2314aead93fe039f74c446c885c512115` | Approved for baseline use and redistribution |
| `dialog-light.png` | 320 × 900 | `39262a64a73e3e0d5086e070d472e2bcf220c0d105c33a94bfaaddd83b128993` | Approved for baseline use and redistribution |
| `dialog-dark.png` | 320 × 900 | `be3b1c1a51bef75e8cfbc97729821f78669f410148d12c767c9da23422e7bee5` | Approved for baseline use and redistribution |
| `popover-light.png` | 320 × 900 | `7ba93466620b320bbf665751784cf83e4d1af3a1e1eca295b75e04f64e1b881f` | Approved for baseline use and redistribution |
| `popover-dark.png` | 320 × 900 | `f3cbdb5d58edc200096635adb3948e406a5093d3d23b843b4537cca01d38023f` | Approved for baseline use and redistribution |
| `media-light.png` | 320 × 900 | `e51c9a4529fde07c3fd780e41340486f7b4f179ffdb5b9b102a5f71561f0947b` | Approved for baseline use and redistribution |
| `media-dark.png` | 320 × 900 | `bfcca0c1904e15a3702b9bd2a15d8a315f20996287aa0b741a3356dec5946ac6` | Approved for baseline use and redistribution |
| `media-controls-light.png` | 320 × 900 | `86f4eca2cc8ea3fb277a796e040cc5deb81d06da398898c43f583d78066c655e` | Approved for baseline use and redistribution |
| `media-controls-dark.png` | 320 × 900 | `232841b8285f3c982af753b81b5336ac0b7a9f884ccd9208e98ee72a5f295204` | Approved for baseline use and redistribution |

## WebKit on Linux

Browser `27.2 / r2370`.

| PNG | Pixels | SHA-256 | Maintainer decision |
| --- | --- | --- | --- |
| `overview-blue-light.png` | 1024 × 900 | `c6c7fbaad5b393b5e7e1de1a32f914e46edff3f74204101d004e71cd9f46a6a7` | Approved for baseline use and redistribution |
| `overview-blue-dark.png` | 1024 × 900 | `fff7c58ba967ea1c46106f85f1f96f4700f798542762fc0f9ca1f9adc5a13f68` | Approved for baseline use and redistribution |
| `overview-green-light.png` | 1024 × 900 | `9528d2118aa7f0d2a444cc094f8d21990ce33d9eae9f9eea4cc8335294cba6ad` | Approved for baseline use and redistribution |
| `overview-green-dark.png` | 1024 × 900 | `17b6756596c5616f5225bd6f18fc2828631b6b966de7d92c8d254d0c3cd84d14` | Approved for baseline use and redistribution |
| `overview-violet-light.png` | 1024 × 900 | `4453816043506bd516f262b0f34273c104d3865c72c11c939867499b2612e3df` | Approved for baseline use and redistribution |
| `overview-violet-dark.png` | 1024 × 900 | `a43bb56e284c174035bb8f2cc15014ec9e4612366d90396cb07c5cc3a6c34f5f` | Approved for baseline use and redistribution |
| `overview-orange-light.png` | 1024 × 900 | `6354dc14146978fb38fd3ac56312ff372c86bd132527406338b5d3631741da84` | Approved for baseline use and redistribution |
| `overview-orange-dark.png` | 1024 × 900 | `23ffb71656db072b25fe9f0a7233a57084cd9a5139f6d977b40d7f9d200f32b6` | Approved for baseline use and redistribution |
| `forms-focus-light.png` | 320 × 900 | `969d8ad322175e0581953c766846e3ca88c30bf333f61374f068503dfabf1500` | Approved for baseline use and redistribution |
| `forms-focus-dark.png` | 320 × 900 | `64cf229c8287219455a0f641867388c55218fd12aec23d5bdb6e4b36d24fddc0` | Approved for baseline use and redistribution |
| `scoped-themes-light.png` | 320 × 900 | `ae2464ba9321d62072b86d854bf8946716027223aaa40123826c54056054a125` | Approved for baseline use and redistribution |
| `scoped-themes-dark.png` | 320 × 900 | `665a25f341db39d6bb005771721222cfcd3e962c2ce5b1db4ae18229dd04032a` | Approved for baseline use and redistribution |
| `dialog-light.png` | 320 × 900 | `35c131c5b488f6cf433c5e6c218384c70614760288705cb101c5ccb4d2fcf97f` | Approved for baseline use and redistribution |
| `dialog-dark.png` | 320 × 900 | `fc7472bf1e14eadb8ba79e87488de94f2bacbc1a88e765b6b4c24e9d4915ba74` | Approved for baseline use and redistribution |
| `popover-light.png` | 320 × 900 | `c23fdc29e8a2341f50bbbd4a8e97872534cc4b40ac3c1037a1ae226f8364d9e3` | Approved for baseline use and redistribution |
| `popover-dark.png` | 320 × 900 | `e7febbe83a59daa0999138e3128b371c87f07772b8eef94498213803fbe8458f` | Approved for baseline use and redistribution |
| `media-light.png` | 320 × 900 | `66e4c276464a27f5e0a5eff92e91d9c830e7646cc9322c6af0762fe72d0fc4f0` | Approved for baseline use and redistribution |
| `media-dark.png` | 320 × 900 | `aab63a8c55f550db25bdcb2bc090849c11103d51553c4436307b594e58c6d803` | Approved for baseline use and redistribution |
| `media-controls-light.png` | 320 × 900 | `1e4cd36c88f88882e0ad819c9991cbd530d10a545e99322fb507aded18dbc702` | Approved for baseline use and redistribution |
| `media-controls-dark.png` | 320 × 900 | `c2003da0ec127c8720e7adcef06cc66ba4456181617676c7ef5fe2daa27dfdb7` | Approved for baseline use and redistribution |
