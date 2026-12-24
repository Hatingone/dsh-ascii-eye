# Third-party notices

The following unmodified runtime libraries are distributed inside the plugin
under `vendor/` so that installation does not depend on package-manager
hoisting. Both are MIT-licensed. Only the import specifier in
`vendor/schemastery/index.mjs` was changed, to point at the copy beside it.

## @deepseek-ai/schemastery 3.20.1

- Description: type-driven schema validator
- Source: DeepSeek Harness, `vendor/schemastery`
- Repository: https://github.com/deepseek-ai/deepseek-harness
- License: MIT — see [`vendor/schemastery/LICENSE`](vendor/schemastery/LICENSE)
- Distributed file: `index.mjs` (from the package's `lib/index.mjs`)

## @deepseek-ai/cosmokit 1.10.1

- Description: common utilities used by the schema validator
- Source: DeepSeek Harness, `vendor/cosmokit`
- Repository: https://github.com/deepseek-ai/deepseek-harness
- License: MIT — see [`vendor/cosmokit/LICENSE`](vendor/cosmokit/LICENSE)
- Distributed file: `index.js` (from the package's `lib/index.js`)
