# Contributing

**declass-css is a human-directed, AI-assisted open-source project.**
Human and AI-assisted contributions are welcome and use the same review standards.
Using AI is optional. Human maintainers own architecture, security, licensing,
acceptance and releases.

Read the [full contributor guide](docs/content/development/contributing.md) and
[build and testing guide](docs/content/development/build-testing.md) before opening
a pull request. AI coding agents must also follow [AGENTS.md](AGENTS.md).

1. Search existing issues and documentation. Report bugs with minimal semantic HTML,
   reproduction steps, expected/actual behavior and browser/OS versions. Substantial
   API/token, architecture, dependency, licensing or policy changes need prior human
   authorization; small fixes need no separate issue.
2. Submit a focused pull request explaining the problem, resulting behavior, linked
   issue, documentation and compatibility impact. Match existing formatting and
   preserve semantic, classless native HTML/CSS and the 53-token contract.
3. Run the relevant build, TypeScript, source-integrity and Playwright checks. For
   documentation, run `npm run docs:check` and appropriate smoke tests. Report actual
   commands, environments, results, failures, skips and unverified requirements.
4. Disclose material AI assistance briefly, state what you reviewed and verified,
   and remain responsible for the complete contribution. Detailed prompt logs are
   unnecessary. Identify third-party code/assets, sources, licenses and notices;
   submit only work you have the right to contribute.
5. A human maintainer reviews and accepts changes. Contributors and agents do not
   approve their own work. CI success grants no publication authority; visual
   references require deliberate human review and manual release gates stay open.

## Commit messages and signatures

Every submitted commit must follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).
Use `type(scope): description` with an optional scope, for example
`fix(forms): preserve visible focus`. Use `feat` for features and `fix` for bug
fixes. Types such as `docs`, `test`, and `chore` are also welcome. Separate an
optional body and any footers with blank lines. Mark a breaking change with
`!` immediately before the colon or a `BREAKING CHANGE: description` footer.

Enable the versioned message hook once per clone. If you already use a custom
hooks directory, have its `commit-msg` hook call the project's hook.

```sh
git config --local core.hooksPath .githooks
```

CI checks the commits introduced by pull requests and pushes to `main`.
Sign commits with a key GitHub can verify. Maintainers keep `main` linear and
review the Conventional Commit message of any squash before merging. See the
[repository rules](docs/content/development/releasing.md#maintainer-github-setup).
Release versions still come from human-authorized tags.

For security concerns, use private vulnerability reporting if available; otherwise
request a private contact channel without posting sensitive details publicly.

The project uses the maintainer-authorized [MIT License](LICENSE). Changes to
licensing or third-party redistribution terms require human authorization. Release versions
come only from authorized Git tags; the private development package is not a version
source. See the [release gates](docs/content/development/releasing.md).
