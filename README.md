# ASCII eye background

[English](README.md) | [Русский](README.ru.md)

An ambient visual plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness): a quiet, slowly rotating ASCII eye painted behind the workspace. Its five constants come straight from the Python sketch that inspired the plugin, and every one of them is adjustable on the plugin's own page.

## Features

- An almond-shaped eyelid and a five-petal iris built from tiny ASCII glyphs, with a solid dark pupil that stays dark in both themes.
- Iris rotation follows the `SPIN` constant in real time; `0` stops it.
- Five live settings: `DOT`, `PETALS`, `PUPIL`, `SPIN` and `GREY`.
- A compact live preview on the settings page follows unsaved slider changes, so the whole eye stays visible while you tune it.
- Click-through background layer: it sits below the app, never above it, and does not capture the pointer.
- Follows the active light or dark theme. On a light theme the gray dot shade is mirrored (`255 - GREY`) so contrast stays visible.
- `SPIN` alone controls rotation; even when the OS asks for reduced motion, the explicit speed setting still drives the eye. Set it to `0` to stop. Hides the animation work while the document is hidden.
- Runs locally: no network requests, no access to session content, no extra runtime dependencies.

## Requirements

- DeepSeek Harness `0.3.0-rc.5` or a compatible `0.3.x` release. The package declares `engines.dsh: "^0.3.0-rc.5"` and was developed and verified against `0.3.0-rc.5` on Windows Desktop.
- A Desktop or Web profile with the **Plugins** page available.

## Install from GitHub

1. Open **Plugins** in the DSH sidebar.
2. Select **Add plugin** and enter:

   ```text
   https://github.com/Hatingone/dsh-ascii-eye
   ```

3. Confirm the installation and turn **ASCII eye background** on if it is not enabled automatically.

The package needs no build step, install scripts or runtime npm packages.

## Settings

Open **Plugins → ASCII eye background → Configure** (in the Russian UI: **Плагины → ASCII-глаз на фоне → Настроить**). The five source constants are shown with their original names:

| Constant | Meaning | Range | Default |
| --- | --- | --- | --- |
| `DOT` | Size and grid spacing of one ASCII dot, in pixels | 3–12 | 5 |
| `PETALS` | Number of petals in the iris outline | 3–12 | 5 |
| `PUPIL` | Radius of the solid dark pupil as a fraction of the iris radius | 0–1 | 0.32 |
| `SPIN` | Iris rotation speed, radians per second (`0` stops it) | 0–0.8 | 0.14 |
| `GREY` | Brightness of the dots, 20–255 | 20–255 | 225 |

Each slider shows its lower and upper bounds underneath, and the live preview at the top of the page follows the sliders before anything is saved. Select **Save** to write the values to the plugin's entry in the DSH profile and apply them to the background immediately — no restart is needed. **Discard** restores the saved values, and **Reset to defaults** fills in the five defaults above. In the Russian UI these buttons are **Сохранить**, **Отменить изменения** and **Значения по умолчанию**.

The petal boundary follows the sketch's formula:

```text
r(φ) = 0.14 + 0.74 · |cos(PETALS · φ / 2)|^0.75 − 0.17 · |cos(PETALS · φ / 2)|^18
```

The iris is the region between the pupil and this boundary; points outside it are left transparent. The shell around the eye is an almond-shaped ASCII eyelid, and a sparse field of tiny ASCII dots adds texture to the background.

## How it works

- The client half registers one entry in `shell.overlay` for its lifecycle and routes that entry through `useDocumentPortal()`. This places the fixed canvas behind `#root` at `z-index: -1`; it is `pointer-events: none` and never steals focus or clicks. A high-refresh drawing loop runs at about 30 fps, caches the static background (base gradient, dust and eyelids), and redraws only the iris over it.
- While the eye is mounted, a small global stylesheet makes the AppFrame, the centre column wrapper and the Conversation root transparent through the renderer's `data-slot` seams. The sidebar, cards, composer, code blocks, menus and dialogs keep their own theme surfaces, so the interface stays readable and the stylesheet removes itself with the canvas. Other main panels that paint an opaque background remain readable and simply cover the eye there.
- `Config` in `index.js` validates all five values in the Host and marks them `volatile`, so the running client receives changes without a profile restart. The client subscribes to each config reference directly; the canvas updates as soon as a save lands.
- The background colour comes from `--dsw-alias-bg-base`; dot colour is derived from `GREY` (mirrored in light mode), and the pupil is a solid dark disk so it reads as a pupil in either theme. Device pixel ratio is capped at 2 and the canvas pixel budget is 8,000,000, which keeps huge windows and high-DPI displays bounded.

## Development

The package is plain JavaScript with no build step. The smoke test uses a small DOM/Canvas/DOM-hook harness to check registration, the `Config` schema, the iris geometry formula, the static layers and pupil fill, animation, live setting updates, the reduced-motion override, visibility, theme mirroring, resizing, cleanup, and the settings form's save/discard/reset/error flow. The live preview and the settings flow are also exercised in the running DSH window.

```sh
git clone https://github.com/Hatingone/dsh-ascii-eye.git
cd dsh-ascii-eye
node test/smoke.mjs
```

To try a local checkout in DSH, pass its absolute directory to **Add plugin** or `plugin_manager`.

The small schema runtime is vendored under [`vendor/`](vendor) so the plugin does not depend on package-manager hoisting. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for attribution.

## Notes and limitations

- The transparent background treatment keys on DSH's stable `data-slot` markers (`main`, `main.conversation`) and on the AppFrame shape of `0.3.0-rc.5`. On a future incompatible DSH release the canvas may simply be covered by an opaque surface; in that case the plugin remains harmless and can be disabled from Plugins. Update the selectors in `BACKGROUND_CSS` if this happens.
- The eye is intentionally ambient — the dot opacity is capped below full brightness so text laid over the centre column stays legible. Increase `GREY` to 255 for a stronger effect, or reduce it for a quieter one.
- The test suite covers the live UI flow on the tested release; rendering details can still differ between Windows, macOS and Web browsers because fonts and device pixel ratios differ.

## License

[MIT](LICENSE) © 2026 Hatingone
