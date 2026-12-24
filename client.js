window.__ModuleLoader__.load({
  id: 'dsh-ascii-eye',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const DEFAULTS = Object.freeze({
      DOT: 5,
      PETALS: 5,
      PUPIL: 0.32,
      SPIN: 0.14,
      GREY: 225,
    });

    const FIELD_SPECS = Object.freeze([
      { key: 'DOT', min: 3, max: 12, step: 1, label: 'dot', hint: 'dotHint', wide: false },
      { key: 'PETALS', min: 3, max: 12, step: 1, label: 'petals', hint: 'petalsHint', wide: false },
      { key: 'PUPIL', min: 0, max: 1, step: 0.01, label: 'pupil', hint: 'pupilHint', wide: false },
      { key: 'SPIN', min: 0, max: 0.8, step: 0.01, label: 'spin', hint: 'spinHint', wide: false },
      { key: 'GREY', min: 20, max: 255, step: 1, label: 'grey', hint: 'greyHint', wide: true },
    ]);

    const SETTINGS_NS = 'asciiEyeSettings';
    const SETTINGS_KEY = 'dsh-ascii-eye#ascii-eye';
    const MAX_CANVAS_PIXELS = 8_000_000;
    const MAX_PREVIEW_PIXELS = 1_000_000;
    const MAX_DPR = 2;
    // Keeps the eye clearly readable as artwork without competing with text
    // laid directly over it. GREY still scales every dot's opacity linearly.
    const DOT_OPACITY = 0.26;
    const FRAME_INTERVAL = 1000 / 30;
    const START_ANGLE = -Math.PI / 2;
    const TAU = Math.PI * 2;
    const FALLBACK_BASE = [21, 21, 23];
    const FALLBACK_MONO = 'ui-monospace, "Cascadia Mono", "Cascadia Code", Consolas, "Courier New", monospace';
    // The last four levels are used for the lid, rim and petal outlines; the
    // lower levels give the iris its stippled ASCII texture.
    const GLYPHS = [' ', '.', ':', '+', '*', '#', '%', '@'];

    const SETTINGS_COPY = {
      ru: {
        title: 'Параметры ASCII-глаза',
        intro: 'Пять констант из Python-скетча. Предпросмотр следует за ползунками сразу, а «Сохранить» применяет значения к фону.',
        preview: 'Живой предпросмотр',
        dot: 'размер точки',
        dotHint: 'Шаг сетки и размер одного ASCII-знака в пикселях. Больше — крупнее и разреженнее точки.',
        petals: 'лепестки радужки',
        petalsHint: 'Число лепестков в формуле: r = 0.14 + 0.74 · |cos(PETALS · φ / 2)|^0.75 − 0.17 · |cos(PETALS · φ / 2)|^18.',
        pupil: 'радиус зрачка',
        pupilHint: 'Радиус тёмного зрачка в долях радиуса радужки: от 0 до 1.',
        spin: 'скорость вращения',
        spinHint: 'Скорость в радианах в секунду. 0 — остановить вращение. При системном уменьшении движения вращение отключается.',
        grey: 'яркость точек',
        greyHint: 'Яркость ASCII-точек от 20 до 255. В светлой теме оттенок зеркально инвертируется, чтобы глаз оставался виден.',
        unitPx: ' px',
        unitSpin: ' рад/с',
        unitGrey: ' / 255',
        save: 'Сохранить',
        discard: 'Отменить изменения',
        defaults: 'Значения по умолчанию',
        idle: 'Настройки сохранены.',
        unsaved: 'Есть несохранённые изменения.',
        saving: 'Сохраняю…',
        saved: 'Сохранено — глаз уже использует новые параметры.',
        failed: 'Не удалось сохранить. Попробуйте ещё раз.',
        loading: 'Загружаем настройки…',
        locked: 'Настройки недоступны для изменения в этом профиле.',
      },
      en: {
        title: 'ASCII eye settings',
        intro: 'The five constants from the Python sketch. The preview follows the sliders immediately; Save applies the values to the background.',
        preview: 'Live preview',
        dot: 'dot size',
        dotHint: 'Grid spacing and size of one ASCII glyph in pixels. Larger values mean bigger, more widely spaced dots.',
        petals: 'iris petals',
        petalsHint: 'Number of petals in the outline formula: r = 0.14 + 0.74 · |cos(PETALS · φ / 2)|^0.75 − 0.17 · |cos(PETALS · φ / 2)|^18.',
        pupil: 'pupil radius',
        pupilHint: 'Radius of the dark pupil as a fraction of the iris radius: from 0 to 1.',
        spin: 'rotation speed',
        spinHint: 'Rotation in radians per second. Set it to 0 to stop the rotation. System reduced-motion preference also stops it.',
        grey: 'dot brightness',
        greyHint: 'Brightness of the ASCII dots from 20 to 255. On a light theme the shade is mirrored so the eye stays visible.',
        unitPx: ' px',
        unitSpin: ' rad/s',
        unitGrey: ' / 255',
        save: 'Save',
        discard: 'Discard',
        defaults: 'Reset to defaults',
        idle: 'Settings are saved.',
        unsaved: 'You have unsaved changes.',
        saving: 'Saving…',
        saved: 'Saved — the eye is already using the new values.',
        failed: 'Couldn’t save. Please try again.',
        loading: 'Loading settings…',
        locked: 'Settings can’t be changed in this profile.',
      },
      zh: {
        title: 'ASCII 眼睛参数',
        intro: '来自 Python 草图的五个常量。预览会随滑块立即变化，点击“保存”后应用到背景。',
        preview: '实时预览',
        dot: '点的大小',
        dotHint: '一个 ASCII 字符的网格间距和字号（像素）。数值越大，点越大、越稀疏。',
        petals: '虹膜花瓣',
        petalsHint: '轮廓公式中的花瓣数：r = 0.14 + 0.74 · |cos(PETALS · φ / 2)|^0.75 − 0.17 · |cos(PETALS · φ / 2)|^18。',
        pupil: '瞳孔半径',
        pupilHint: '黑色瞳孔半径与虹膜半径之比：0 到 1。',
        spin: '旋转速度',
        spinHint: '旋转速度（弧度/秒）。设为 0 可停止旋转；系统开启“减少动态效果”时也会停止。',
        grey: '点的亮度',
        greyHint: 'ASCII 点的亮度，范围 20 到 255。浅色主题会镜像该灰度，让眼睛依然可见。',
        unitPx: ' px',
        unitSpin: ' rad/s',
        unitGrey: ' / 255',
        save: '保存',
        discard: '放弃',
        defaults: '恢复默认值',
        idle: '设置已保存。',
        unsaved: '有未保存的更改。',
        saving: '正在保存…',
        saved: '已保存，眼睛已使用新参数。',
        failed: '保存失败，请重试。',
        loading: '正在加载设置…',
        locked: '无法在当前配置中修改设置。',
      },
    };

    const SETTINGS_CSS = `
      .ascii-eye-settings {
        display: flex;
        flex-direction: column;
        gap: 16px;
        width: 100%;
        max-width: 860px;
        padding: 4px 0;
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        line-height: 1.5;
      }
      .ascii-eye-heading-block { min-width: 0; }
      .ascii-eye-heading { margin: 0; font-size: 16px; line-height: 22px; font-weight: 600; color: var(--dsw-alias-label-primary); }
      .ascii-eye-intro { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .ascii-eye-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(220px, 330px); align-items: center; gap: 18px; }
      .ascii-eye-preview { position: relative; height: 136px; overflow: hidden; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
      .ascii-eye-preview canvas { display: block; width: 100%; height: calc(100% - 18px); }
      .ascii-eye-preview-label { position: absolute; right: 0; bottom: 2px; left: 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; text-align: center; pointer-events: none; }
      .ascii-eye-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .ascii-eye-setting { display: flex; flex-direction: column; gap: 9px; min-width: 0; padding: 13px 15px 14px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
      .ascii-eye-setting-wide { grid-column: 1 / -1; }
      .ascii-eye-setting-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 20px; }
      .ascii-eye-setting-label { display: inline-flex; align-items: baseline; flex-wrap: wrap; gap: 6px; min-width: 0; color: var(--dsw-alias-label-primary); font-weight: 600; }
      .ascii-eye-setting-label code { color: var(--dsw-alias-brand-primary); font-family: ui-monospace, Consolas, monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.02em; }
      .ascii-eye-setting-label span { color: var(--dsw-alias-label-secondary); font-weight: 500; }
      .ascii-eye-setting-value { flex: none; color: var(--dsw-alias-brand-primary); font-family: ui-monospace, Consolas, monospace; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .ascii-eye-range { width: 100%; min-height: 18px; margin: 0; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; }
      .ascii-eye-range:disabled { cursor: default; opacity: 0.5; }
      .ascii-eye-range:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 3px; border-radius: 4px; }
      .ascii-eye-range-ends { display: flex; justify-content: space-between; gap: 8px; margin-top: -5px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.2; font-variant-numeric: tabular-nums; }
      .ascii-eye-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
      .ascii-eye-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-top: 2px; }
      .ascii-eye-status { flex: 1 1 210px; min-height: 20px; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .ascii-eye-status[data-tone="success"] { color: var(--dsw-alias-state-success-primary); }
      .ascii-eye-status[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
      .ascii-eye-buttons { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-left: auto; }
      .ascii-eye-button { appearance: none; min-height: 32px; padding: 5px 13px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; }
      .ascii-eye-button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .ascii-eye-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .ascii-eye-button:disabled { opacity: 0.45; cursor: default; }
      .ascii-eye-button-primary { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font-weight: 600; }
      .ascii-eye-button-primary:hover:not(:disabled) { background: var(--dsw-alias-brand-primary); opacity: 0.9; }
      @media (prefers-reduced-motion: reduce) {
        .ascii-eye-settings * { scroll-behavior: auto; }
      }
      @media (max-width: 760px) {
        .ascii-eye-top { grid-template-columns: 1fr; }
        .ascii-eye-grid { grid-template-columns: 1fr; }
        .ascii-eye-setting-wide { grid-column: auto; }
      }
    `;

    // The eye is painted in a document portal so it can sit below #root rather
    // than on top of the interface like a normal shell overlay. These selectors
    // use the renderer's documented data-slot seams. They only apply while the
    // background canvas is mounted; removing the plugin restores every surface.
    const BACKGROUND_CSS = `
      html:has([data-ascii-eye-root]) { background: transparent !important; }
      body:has([data-ascii-eye-root]) { background: transparent !important; }
      body:has([data-ascii-eye-root]) #root > [data-slot="root"] > div {
        background: transparent !important;
      }
      body:has([data-ascii-eye-root]) #root div:has(> [data-slot="main"]),
      body:has([data-ascii-eye-root]) #root div:has(> div > [data-slot="main"]) {
        background: transparent !important;
      }
      body:has([data-ascii-eye-root]) #root [data-slot="main.conversation"] > div[data-phase] {
        background: transparent !important;
      }
    `;

    function clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }

    function numberSetting(ref, fallback, min, max) {
      try {
        const value = ref && typeof ref.get === 'function' ? ref.get() : ref;
        if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
        return clamp(value, min, max);
      } catch {
        return fallback;
      }
    }

    function snapToStep(value, field) {
      const clamped = clamp(Number.isFinite(value) ? value : DEFAULTS[field.key], field.min, field.max);
      const steps = Math.round((clamped - field.min) / field.step);
      return Number((field.min + steps * field.step).toFixed(4));
    }

    function normalizeValues(source) {
      const result = {};
      for (const field of FIELD_SPECS) {
        const fallback = DEFAULTS[field.key];
        const read = numberSetting(source ? source[field.key] : undefined, fallback, field.min, field.max);
        result[field.key] = snapToStep(read, field);
      }
      return result;
    }

    function subscribeSetting(ref, listener) {
      if (!ref || typeof ref.subscribe !== 'function') return () => {};
      try {
        const dispose = ref.subscribe(listener);
        return typeof dispose === 'function' ? dispose : () => {};
      } catch {
        return () => {};
      }
    }

    function hash2(x, y) {
      let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      n ^= n >>> 16;
      return (n >>> 0) / 4294967295;
    }

    function glyphFor(level) {
      const index = Math.floor(clamp(level, 0, 0.9999) * GLYPHS.length);
      return GLYPHS[index];
    }

    function toRgbString(color) {
      return `rgb(${Math.round(clamp(color[0], 0, 255))}, ${Math.round(clamp(color[1], 0, 255))}, ${Math.round(clamp(color[2], 0, 255))})`;
    }

    function mixRgb(from, to, amount) {
      return [
        from[0] + (to[0] - from[0]) * amount,
        from[1] + (to[1] - from[1]) * amount,
        from[2] + (to[2] - from[2]) * amount,
      ];
    }

    // Resolve any CSS colour through a canvas fillStyle so named colours,
    // colour-mix() output and hex values all arrive as three finite channels.
    function colorToRgb(raw, context, fallback) {
      try {
        context.fillStyle = '#010203';
        context.fillStyle = raw;
        const normalized = context.fillStyle;
        if (typeof normalized !== 'string') return fallback;
        if (normalized[0] === '#') {
          if (normalized.length === 4) {
            return [
              Number.parseInt(normalized[1] + normalized[1], 16),
              Number.parseInt(normalized[2] + normalized[2], 16),
              Number.parseInt(normalized[3] + normalized[3], 16),
            ];
          }
          if (normalized.length === 7) {
            return [
              Number.parseInt(normalized.slice(1, 3), 16),
              Number.parseInt(normalized.slice(3, 5), 16),
              Number.parseInt(normalized.slice(5, 7), 16),
            ];
          }
        }
        const rgb = normalized.match(/^rgba?\(([^)]+)\)$/i);
        if (rgb) {
          const channels = rgb[1].split(/[,\s/]+/).slice(0, 3).map(Number);
          if (channels.length === 3 && channels.every(Number.isFinite)) return channels;
        }
        const srgb = normalized.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
        if (srgb) return [Number(srgb[1]) * 255, Number(srgb[2]) * 255, Number(srgb[3]) * 255];
      } catch {
        // Keep the last-resort default below.
      }
      return fallback;
    }

    function readPalette(probe, context, grey) {
      let baseRaw = 'rgb(21, 21, 23)';
      let mono = FALLBACK_MONO;
      try {
        probe.style.color = 'var(--dsw-alias-bg-base)';
        const resolved = window.getComputedStyle(probe).color;
        probe.style.color = '';
        if (resolved) baseRaw = resolved;
      } catch {
        // Use the styled default background.
      }
      try {
        const bodyStyle = window.getComputedStyle(document.body);
        const custom = bodyStyle.getPropertyValue('--dsh-font-family-code').trim();
        probe.style.fontFamily = custom || 'var(--ds-font-family-code)';
        const resolved = window.getComputedStyle(probe).fontFamily.trim();
        probe.style.fontFamily = '';
        if (resolved && !resolved.startsWith('var(')) mono = resolved;
      } catch {
        // Use the built-in code-font stack.
      }
      const base = colorToRgb(baseRaw, context, FALLBACK_BASE);
      const dark = document.body && typeof document.body.hasAttribute === 'function'
        ? document.body.hasAttribute('data-ds-dark-theme')
        : (base[0] * 0.2126 + base[1] * 0.7152 + base[2] * 0.0722) < 128;
      const dotGrey = Math.round(clamp(dark ? grey : 255 - grey, 0, 255));
      const strength = (clamp(grey, 0, 255) / 255) * DOT_OPACITY;
      const pupil = dark
        ? mixRgb(base, [0, 0, 0], 0.35)
        : mixRgb([dotGrey, dotGrey, dotGrey], [0, 0, 0], 0.25);
      return {
        dark,
        base,
        ink: [dotGrey, dotGrey, dotGrey],
        inkCss: `rgb(${dotGrey}, ${dotGrey}, ${dotGrey})`,
        pupil,
        pupilCss: toRgbString(pupil),
        strength,
        mono,
      };
    }

    function nowMs() {
      return typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    }

    function fontFor(dot, mono) {
      return `600 ${(dot * 1.1).toFixed(2)}px ${mono}`;
    }

    function paintStaticEye(target, colors, settings, view) {
      const centralTint = mixRgb(colors.base, colors.ink, colors.dark ? 0.05 : 0.022);
      const edgeTint = colors.dark
        ? mixRgb(colors.base, [0, 0, 0], 0.15)
        : mixRgb(colors.base, [236, 240, 244], 0.35);
      const gradient = target.createRadialGradient(
        view.centerX, view.centerY, 0, view.centerX, view.centerY, Math.max(view.width, view.height) * 0.72,
      );
      gradient.addColorStop(0, toRgbString(centralTint));
      gradient.addColorStop(0.55, toRgbString(colors.base));
      gradient.addColorStop(1, toRgbString(edgeTint));
      target.fillStyle = gradient;
      target.fillRect(0, 0, view.width, view.height);

      // The pupil is a solid dark disk in both themes; the iris reserves the
      // same radius as a gap, so none of its dots overlap the pupil.
      const pupilRadius = settings.PUPIL * view.irisRadius;
      if (pupilRadius > 0.25) {
        target.beginPath();
        target.arc(view.centerX, view.centerY, pupilRadius, 0, TAU);
        target.fillStyle = colors.pupilCss;
        target.fill();
      }

      target.fillStyle = colors.inkCss;
      target.textAlign = 'center';
      target.textBaseline = 'middle';
      target.font = fontFor(settings.DOT, colors.mono);
      paintDust(target, colors, settings, view);
      paintLids(target, colors, settings, view);
      target.globalAlpha = 1;
    }

    function paintDust(target, colors, settings, view) {
      const step = Math.max(14, settings.DOT * 3);
      const pupilRadius = settings.PUPIL * view.irisRadius;
      let row = 0;
      for (let y = step * 0.5; y < view.height; y += step, row += 1) {
        let column = 0;
        for (let x = step * 0.5; x < view.width; x += step, column += 1) {
          const chance = hash2(column + 19, row + 43);
          if (chance > 0.058) continue;
          if (pupilRadius > 0 && Math.hypot(x - view.centerX, y - view.centerY) < pupilRadius) continue;
          const pick = hash2(column + 71, row + 113);
          const glyph = pick < 0.58 ? '.' : pick < 0.82 ? ',' : pick < 0.94 ? '`' : ':';
          target.globalAlpha = colors.strength * (0.24 + chance * 4.2);
          target.fillText(glyph, x, y);
        }
      }
    }

    function paintLids(target, colors, settings, view) {
      const step = settings.DOT;
      const columns = Math.floor(view.halfWidth / step);
      for (let i = -columns; i <= columns; i += 1) {
        const normalizedX = (i * step) / view.halfWidth;
        if (Math.abs(normalizedX) > 0.985) continue;
        const factor = Math.max(0, 1 - normalizedX * normalizedX);
        const fade = Math.pow(factor, 0.55);
        const row = Math.max(0, Math.round((view.lidHeight * factor) / step));
        for (const sign of [-1, 1]) {
          const upper = sign < 0;
          const noise = hash2(i + (upper ? 137 : 421), upper ? 73 : 191);
          const level = (upper ? 0.4 : 0.27) + 0.29 * fade + (noise - 0.5) * 0.16;
          const glyph = glyphFor(level);
          if (glyph === ' ') continue;
          target.globalAlpha = colors.strength * ((upper ? 0.84 : 0.66) + (upper ? 0.16 : 0.14) * fade);
          target.fillText(glyph, view.centerX + i * step, view.centerY + sign * row * step);
        }
      }
    }

    function forEachIrisGlyph(settings, angle, radius, visit) {
      const step = settings.DOT;
      const petals = settings.PETALS;
      const pupil = settings.PUPIL;
      const columns = Math.ceil(radius / step);
      // Two glyphs wide at the default scale keeps these lines visible even
      // when the grid is sparse; thicker DOT values scale with it.
      const edgeWidth = Math.max((step * 1.25) / radius, 0.018);
      const rimWidth = Math.max((step * 1.02) / radius, 0.015);
      for (let j = -columns; j <= columns; j += 1) {
        const dy = j * step;
        for (let i = -columns; i <= columns; i += 1) {
          const dx = i * step;
          const radiusNorm = Math.sqrt(dx * dx + dy * dy) / radius;
          if (radiusNorm > 0.81 || radiusNorm <= pupil) continue;
          const phi = Math.atan2(dy, dx) - angle;
          const c = Math.abs(Math.cos((petals * phi) / 2));
          const boundary = 0.14 + 0.74 * Math.pow(c, 0.75) - 0.17 * Math.pow(c, 18);
          if (radiusNorm >= boundary) continue;

          const noise = hash2(i * 3 + 101, j * 5 + 57);
          const innerGap = radiusNorm - pupil;
          const outerGap = boundary - radiusNorm;
          const atRim = innerGap <= rimWidth;
          const atEdge = outerGap <= edgeWidth;
          let level;
          let alphaFactor;

          if (atRim) {
            level = 0.86 + 0.12 * noise;
            alphaFactor = 0.9 + 0.1 * noise;
          } else if (atEdge) {
            level = 0.68 + 0.15 * c + (noise - 0.5) * 0.1;
            alphaFactor = 0.86 + 0.14 * c;
          } else {
            const t = innerGap / Math.max(0.0001, boundary - pupil);
            const rays = 0.5 + 0.5 * Math.cos(phi * petals * 4 + t * 7);
            const crest = Math.pow(c, 6);
            level = 0.1 + 0.28 * (1 - t) + 0.09 * rays + 0.15 * crest;
            level *= 0.45 + 0.95 * noise;
            level += (noise - 0.5) * 0.08;
            alphaFactor = 0.55 + 0.45 * clamp(level, 0, 1);
          }

          const glyph = glyphFor(level);
          if (glyph === ' ') continue;
          visit(glyph, dx, dy, alphaFactor);
        }
      }
    }

    function drawIrisLayer(target, colors, settings, angle, view) {
      target.fillStyle = colors.inkCss;
      target.textAlign = 'center';
      target.textBaseline = 'middle';
      target.font = fontFor(settings.DOT, colors.mono);
      forEachIrisGlyph(settings, angle, view.irisRadius, (glyph, dx, dy, alphaFactor) => {
        target.globalAlpha = colors.strength * alphaFactor;
        target.fillText(glyph, view.centerX + dx, view.centerY + dy);
      });
    }

    function AsciiEyeBackground(props = {}) {
      const canvasRef = React.useRef(null);
      const probeRef = React.useRef(null);
      const config = props.config || {};
      const dotRef = config.DOT;
      const petalsRef = config.PETALS;
      const pupilRef = config.PUPIL;
      const spinRef = config.SPIN;
      const greyRef = config.GREY;
      const useDocumentPortal = props.useDocumentPortal;
      const Portal = typeof useDocumentPortal === 'function' ? useDocumentPortal() : null;

      React.useEffect(() => {
        const canvas = canvasRef.current;
        const probe = probeRef.current;
        if (!canvas || !probe) return undefined;
        let context = null;
        try {
          context = canvas.getContext('2d', { alpha: true });
        } catch {
          context = null;
        }
        if (!context) return undefined;

        let staticCanvas = null;
        let staticContext = null;
        try {
          staticCanvas = document.createElement('canvas');
          staticContext = staticCanvas.getContext('2d', { alpha: true });
        } catch {
          staticCanvas = null;
          staticContext = null;
        }
        if (!staticCanvas || !staticContext) return undefined;

        const currentConfig = { DOT: dotRef, PETALS: petalsRef, PUPIL: pupilRef, SPIN: spinRef, GREY: greyRef };
        const motionQuery = typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-reduced-motion: reduce)')
          : null;
        let settings = normalizeValues(currentConfig);
        let palette = null;
        let width = 0;
        let height = 0;
        let dpr = 1;
        let centerX = 0;
        let centerY = 0;
        let halfWidth = 0;
        let lidHeight = 0;
        let irisRadius = 0;
        let staticDirty = true;
        let disposed = false;
        let raf = 0;
        let lastTime = 0;
        let lastPaint = 0;
        let angle = START_ANGLE;
        let reduced = Boolean(motionQuery && motionQuery.matches);

        function measureLayout() {
          let nextWidth = 1;
          let nextHeight = 1;
          try {
            nextWidth = Math.max(1, Math.round(window.innerWidth || document.documentElement.clientWidth || 1));
            nextHeight = Math.max(1, Math.round(window.innerHeight || document.documentElement.clientHeight || 1));
          } catch {
            nextWidth = 1;
            nextHeight = 1;
          }
          let rect = null;
          try {
            const anchor = document.querySelector('[data-slot="main"]');
            rect = anchor && anchor.parentElement ? anchor.parentElement.getBoundingClientRect() : null;
          } catch {
            rect = null;
          }
          const hasArea = Boolean(rect && rect.width > 20 && rect.height > 20);
          const areaLeft = hasArea ? rect.left : 0;
          const areaTop = hasArea ? rect.top : 0;
          const areaWidth = hasArea ? rect.width : nextWidth;
          const areaHeight = hasArea ? rect.height : nextHeight;
          const nextHalfWidth = Math.max(90, Math.min(areaWidth * 0.45, areaHeight * 0.68));
          return {
            width: nextWidth,
            height: nextHeight,
            centerX: areaLeft + areaWidth / 2,
            centerY: areaTop + areaHeight / 2,
            halfWidth: nextHalfWidth,
            lidHeight: nextHalfWidth * 0.46,
            irisRadius: nextHalfWidth * 0.46 * 1.16,
          };
        }

        function syncSize(force) {
          const next = measureLayout();
          let nextDpr = 1;
          try {
            nextDpr = Math.max(0.5, Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_CANVAS_PIXELS / Math.max(1, next.width * next.height))));
          } catch {
            nextDpr = 1;
          }
          if (!force
            && next.width === width
            && next.height === height
            && nextDpr === dpr
            && next.centerX === centerX
            && next.centerY === centerY
            && next.halfWidth === halfWidth) {
            return false;
          }
          width = next.width;
          height = next.height;
          dpr = nextDpr;
          centerX = next.centerX;
          centerY = next.centerY;
          halfWidth = next.halfWidth;
          lidHeight = next.lidHeight;
          irisRadius = next.irisRadius;
          canvas.width = Math.max(1, Math.round(width * dpr));
          canvas.height = Math.max(1, Math.round(height * dpr));
          staticCanvas.width = canvas.width;
          staticCanvas.height = canvas.height;
          staticDirty = true;
          return true;
        }

        function paintStatic() {
          staticDirty = false;
          palette = readPalette(probe, staticContext, settings.GREY);
          const colors = palette;
          staticContext.setTransform(1, 0, 0, 1, 0, 0);
          staticContext.globalAlpha = 1;
          staticContext.clearRect(0, 0, staticCanvas.width, staticCanvas.height);
          staticContext.setTransform(dpr, 0, 0, dpr, 0, 0);
          paintStaticEye(staticContext, colors, settings, {
            width, height, centerX, centerY, halfWidth, lidHeight, irisRadius,
          });
        }

        function renderFrame() {
          if (disposed || width <= 0) return;
          if (staticDirty || palette === null) paintStatic();
          context.setTransform(1, 0, 0, 1, 0, 0);
          context.globalAlpha = 1;
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(staticCanvas, 0, 0);
          context.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawIrisLayer(context, palette, settings, angle, { centerX, centerY, irisRadius });
          context.globalAlpha = 1;
        }

        function shouldAnimate() {
          return !disposed && !document.hidden && !reduced && settings.SPIN > 0;
        }

        function syncLoop() {
          if (disposed) return;
          if (shouldAnimate()) {
            if (raf === 0) {
              lastTime = 0;
              raf = requestAnimationFrame(frame);
            }
          } else if (raf !== 0) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        }

        function frame(timestamp) {
          raf = 0;
          if (disposed || document.hidden) return;
          if (!shouldAnimate()) {
            renderFrame();
            return;
          }
          if (lastTime === 0) lastTime = timestamp;
          const delta = Math.min(0.25, Math.max(0, (timestamp - lastTime) / 1000));
          lastTime = timestamp;
          angle = (angle + settings.SPIN * delta) % TAU;
          if (lastPaint === 0 || timestamp - lastPaint >= FRAME_INTERVAL - 1) {
            renderFrame();
            lastPaint = timestamp;
          }
          if (shouldAnimate()) raf = requestAnimationFrame(frame);
        }

        function reloadSettings() {
          if (disposed) return;
          settings = normalizeValues(currentConfig);
          staticDirty = true;
          renderFrame();
          lastPaint = nowMs();
          syncLoop();
        }

        function onResize() {
          if (disposed) return;
          if (syncSize(false)) {
            renderFrame();
            lastPaint = nowMs();
          }
          syncLoop();
        }

        function onVisibilityChange() {
          if (disposed) return;
          if (document.hidden) {
            if (raf !== 0) {
              cancelAnimationFrame(raf);
              raf = 0;
            }
            return;
          }
          lastTime = 0;
          renderFrame();
          lastPaint = nowMs();
          syncLoop();
        }

        function onMotionChange(event) {
          if (disposed) return;
          reduced = Boolean(event && event.matches);
          if (reduced) {
            if (raf !== 0) {
              cancelAnimationFrame(raf);
              raf = 0;
            }
            angle = START_ANGLE;
          }
          lastTime = 0;
          renderFrame();
          lastPaint = nowMs();
          syncLoop();
        }

        let themeObserver = null;
        if (typeof MutationObserver !== 'undefined' && document.body) {
          themeObserver = new MutationObserver(() => {
            if (disposed) return;
            staticDirty = true;
            renderFrame();
            lastPaint = nowMs();
            syncLoop();
          });
          themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style'] });
        }

        let resizeObserver = null;
        let observedElement = document.documentElement;
        try {
          const anchor = document.querySelector('[data-slot="main"]');
          if (anchor && anchor.parentElement) observedElement = anchor.parentElement;
        } catch {
          observedElement = document.documentElement;
        }
        if (typeof ResizeObserver !== 'undefined' && observedElement) {
          resizeObserver = new ResizeObserver(onResize);
          resizeObserver.observe(observedElement);
        }
        window.addEventListener('resize', onResize, { passive: true });
        document.addEventListener('visibilitychange', onVisibilityChange);
        if (motionQuery) {
          if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotionChange);
          else if (typeof motionQuery.addListener === 'function') motionQuery.addListener(onMotionChange);
        }
        const stopSettingListeners = [
          subscribeSetting(dotRef, reloadSettings),
          subscribeSetting(petalsRef, reloadSettings),
          subscribeSetting(pupilRef, reloadSettings),
          subscribeSetting(spinRef, reloadSettings),
          subscribeSetting(greyRef, reloadSettings),
        ];

        syncSize(true);
        renderFrame();
        lastPaint = nowMs();
        syncLoop();

        return () => {
          disposed = true;
          if (raf !== 0) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
          for (const stop of stopSettingListeners) stop();
          window.removeEventListener('resize', onResize);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          if (motionQuery) {
            if (typeof motionQuery.removeEventListener === 'function') motionQuery.removeEventListener('change', onMotionChange);
            else if (typeof motionQuery.removeListener === 'function') motionQuery.removeListener(onMotionChange);
          }
          if (resizeObserver) resizeObserver.disconnect();
          if (themeObserver) themeObserver.disconnect();
          canvas.width = 0;
          canvas.height = 0;
          staticCanvas.width = 0;
          staticCanvas.height = 0;
        };
      }, [dotRef, petalsRef, pupilRef, spinRef, greyRef]);

      const content = [
        h('style', { key: 'style' }, BACKGROUND_CSS),
        h(
          'div',
          {
            key: 'eye',
            'data-ascii-eye-root': '',
            'aria-hidden': true,
            style: {
              position: 'fixed',
              inset: 0,
              zIndex: -1,
              overflow: 'hidden',
              pointerEvents: 'none',
              userSelect: 'none',
              background: 'var(--dsw-alias-bg-base)',
              contain: 'strict',
            },
          },
          h('canvas', {
            ref: canvasRef,
            'data-ascii-eye-canvas': '',
            style: {
              display: 'block',
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            },
          }),
          h('span', {
            ref: probeRef,
            'aria-hidden': true,
            style: {
              position: 'absolute',
              width: 0,
              height: 0,
              overflow: 'hidden',
              visibility: 'hidden',
              pointerEvents: 'none',
            },
          }),
        ),
      ];
      return Portal ? h(Portal, { key: 'portal' }, content) : h(React.Fragment, null, content);
    }

    function EyePreview(props = {}) {
      const canvasRef = React.useRef(null);
      const probeRef = React.useRef(null);
      const values = props.values || DEFAULTS;
      const dot = values.DOT;
      const petals = values.PETALS;
      const pupil = values.PUPIL;
      const spin = values.SPIN;
      const grey = values.GREY;

      React.useEffect(() => {
        const canvas = canvasRef.current;
        const probe = probeRef.current;
        if (!canvas || !probe) return undefined;
        let context = null;
        try {
          context = canvas.getContext('2d', { alpha: true });
        } catch {
          context = null;
        }
        if (!context) return undefined;

        const settings = normalizeValues({ DOT: dot, PETALS: petals, PUPIL: pupil, SPIN: spin, GREY: grey });
        const motionQuery = typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-reduced-motion: reduce)')
          : null;
        let reduced = Boolean(motionQuery && motionQuery.matches);
        let disposed = false;
        let raf = 0;
        let lastTime = 0;
        let lastPaint = 0;
        let angle = START_ANGLE;
        let width = 0;
        let height = 0;
        let dpr = 1;
        let layout = null;

        function syncPreviewSize(force) {
          let rect = null;
          try {
            rect = canvas.getBoundingClientRect();
          } catch {
            rect = null;
          }
          const nextWidth = Math.max(48, Math.round(rect && rect.width > 20 ? rect.width : 300));
          const nextHeight = Math.max(48, Math.round(rect && rect.height > 20 ? rect.height : 132));
          let nextDpr = 1;
          try {
            nextDpr = Math.max(0.5, Math.min(
              window.devicePixelRatio || 1,
              MAX_DPR,
              Math.sqrt(MAX_PREVIEW_PIXELS / Math.max(1, nextWidth * nextHeight)),
            ));
          } catch {
            nextDpr = 1;
          }
          if (!force && nextWidth === width && nextHeight === height && nextDpr === dpr) return false;
          width = nextWidth;
          height = nextHeight;
          dpr = nextDpr;
          canvas.width = Math.max(1, Math.round(width * dpr));
          canvas.height = Math.max(1, Math.round(height * dpr));
          const halfWidth = Math.max(36, Math.min((width - 16) * 0.45, (height - 16) / 0.92));
          layout = {
            width,
            height,
            centerX: width / 2,
            centerY: height / 2,
            halfWidth,
            lidHeight: halfWidth * 0.46,
            irisRadius: halfWidth * 0.46 * 1.16,
          };
          return true;
        }

        function renderPreview() {
          if (disposed || !layout) return;
          const colors = readPalette(probe, context, settings.GREY);
          context.setTransform(1, 0, 0, 1, 0, 0);
          context.globalAlpha = 1;
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.setTransform(dpr, 0, 0, dpr, 0, 0);
          paintStaticEye(context, colors, settings, layout);
          drawIrisLayer(context, colors, settings, angle, layout);
          context.globalAlpha = 1;
        }

        function shouldAnimate() {
          return !disposed && !document.hidden && !reduced && settings.SPIN > 0;
        }

        function syncLoop() {
          if (disposed) return;
          if (shouldAnimate()) {
            if (raf === 0) {
              lastTime = 0;
              raf = requestAnimationFrame(frame);
            }
          } else if (raf !== 0) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        }

        function frame(timestamp) {
          raf = 0;
          if (disposed || document.hidden) return;
          if (!shouldAnimate()) {
            renderPreview();
            return;
          }
          if (lastTime === 0) lastTime = timestamp;
          const delta = Math.min(0.25, Math.max(0, (timestamp - lastTime) / 1000));
          lastTime = timestamp;
          angle = (angle + settings.SPIN * delta) % TAU;
          if (lastPaint === 0 || timestamp - lastPaint >= FRAME_INTERVAL - 1) {
            renderPreview();
            lastPaint = timestamp;
          }
          if (shouldAnimate()) raf = requestAnimationFrame(frame);
        }

        function onResize() {
          if (disposed) return;
          if (syncPreviewSize(false)) {
            renderPreview();
            lastPaint = nowMs();
          }
          syncLoop();
        }

        function onVisibilityChange() {
          if (disposed) return;
          if (document.hidden) {
            if (raf !== 0) {
              cancelAnimationFrame(raf);
              raf = 0;
            }
            return;
          }
          lastTime = 0;
          renderPreview();
          lastPaint = nowMs();
          syncLoop();
        }

        function onMotionChange(event) {
          if (disposed) return;
          reduced = Boolean(event && event.matches);
          if (reduced) {
            if (raf !== 0) {
              cancelAnimationFrame(raf);
              raf = 0;
            }
            angle = START_ANGLE;
          }
          lastTime = 0;
          renderPreview();
          lastPaint = nowMs();
          syncLoop();
        }

        let themeObserver = null;
        if (typeof MutationObserver !== 'undefined' && document.body) {
          themeObserver = new MutationObserver(() => {
            if (disposed) return;
            renderPreview();
            lastPaint = nowMs();
            syncLoop();
          });
          themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style'] });
        }

        let resizeObserver = null;
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(onResize);
          resizeObserver.observe(canvas);
        }
        window.addEventListener('resize', onResize, { passive: true });
        document.addEventListener('visibilitychange', onVisibilityChange);
        if (motionQuery) {
          if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', onMotionChange);
          else if (typeof motionQuery.addListener === 'function') motionQuery.addListener(onMotionChange);
        }

        syncPreviewSize(true);
        renderPreview();
        lastPaint = nowMs();
        syncLoop();

        return () => {
          disposed = true;
          if (raf !== 0) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
          window.removeEventListener('resize', onResize);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          if (motionQuery) {
            if (typeof motionQuery.removeEventListener === 'function') motionQuery.removeEventListener('change', onMotionChange);
            else if (typeof motionQuery.removeListener === 'function') motionQuery.removeListener(onMotionChange);
          }
          if (resizeObserver) resizeObserver.disconnect();
          if (themeObserver) themeObserver.disconnect();
          canvas.width = 0;
          canvas.height = 0;
        };
      }, [dot, petals, pupil, spin, grey]);

      return h(
        React.Fragment,
        null,
        h('canvas', { ref: canvasRef, 'aria-hidden': true }),
        h('span', {
          ref: probeRef,
          'aria-hidden': true,
          style: {
            position: 'absolute',
            width: 0,
            height: 0,
            overflow: 'hidden',
            visibility: 'hidden',
            pointerEvents: 'none',
          },
        }),
      );
    }

    function formatValue(key, value, translate) {
      if (key === 'DOT') return `${Math.round(value)}${translate('unitPx')}`;
      if (key === 'PUPIL') return Number(value).toFixed(2);
      if (key === 'SPIN') return `${Number(value).toFixed(2)}${translate('unitSpin')}`;
      if (key === 'GREY') return `${Math.round(value)}${translate('unitGrey')}`;
      return String(Math.round(value));
    }

    function formatBound(key, value, translate) {
      if (key === 'DOT') return `${Math.round(value)}${translate('unitPx')}`;
      if (key === 'PUPIL') return Number(value).toFixed(2);
      if (key === 'SPIN') return `${Number(value)}${translate('unitSpin')}`;
      if (key === 'GREY') return String(Math.round(value));
      return String(Math.round(value));
    }

    function EyeSettings(props = {}) {
      const form = props.form;
      const translate = typeof props.t === 'function'
        ? props.t
        : key => SETTINGS_COPY.en[key] || key;
      const state = form && form.state;
      const saved = normalizeValues(state && state.value && typeof state.value === 'object' ? state.value : {});
      const savedDot = saved.DOT;
      const savedPetals = saved.PETALS;
      const savedPupil = saved.PUPIL;
      const savedSpin = saved.SPIN;
      const savedGrey = saved.GREY;
      const revision = state ? state.revision : undefined;
      const [draft, setDraft] = React.useState(() => ({ ...saved }));
      const [saving, setSaving] = React.useState(false);
      const [status, setStatus] = React.useState(null);

      React.useEffect(() => {
        setDraft({ DOT: savedDot, PETALS: savedPetals, PUPIL: savedPupil, SPIN: savedSpin, GREY: savedGrey });
      }, [savedDot, savedPetals, savedPupil, savedSpin, savedGrey, revision]);

      const writable = Boolean(state && state.writable);
      const dirty = FIELD_SPECS.some(field => draft[field.key] !== saved[field.key]);
      const disabled = !form || !state || !writable || saving;

      function updateValue(field, rawValue) {
        const next = snapToStep(Number(rawValue), field);
        setDraft(previous => previous[field.key] === next ? previous : { ...previous, [field.key]: next });
        setStatus(null);
      }

      async function save() {
        if (!form || !state || !writable || saving || !dirty) return;
        setSaving(true);
        setStatus(null);
        try {
          const operations = FIELD_SPECS.map(field => ({
            op: 'set',
            path: [field.key],
            value: draft[field.key],
          }));
          const accepted = await form.mutate(operations, state.revision);
          setStatus(accepted ? 'saved' : 'failed');
        } catch {
          setStatus('failed');
        } finally {
          setSaving(false);
        }
      }

      function discard() {
        setDraft({ ...saved });
        setStatus(null);
      }

      function resetDefaults() {
        setDraft({ ...DEFAULTS });
        setStatus(null);
      }

      let statusKey = 'idle';
      let statusTone = 'neutral';
      if (!form || !state) {
        statusKey = 'loading';
      } else if (!writable) {
        statusKey = 'locked';
      } else if (status === 'saved') {
        statusKey = 'saved';
        statusTone = 'success';
      } else if (status === 'failed') {
        statusKey = 'failed';
        statusTone = 'error';
      } else if (saving) {
        statusKey = 'saving';
      } else if (dirty) {
        statusKey = 'unsaved';
      }

      function renderSetting(field) {
        const id = `ascii-eye-${field.key.toLowerCase()}`;
        const hintId = `${id}-hint`;
        return h(
          'div',
          {
            className: `ascii-eye-setting${field.wide ? ' ascii-eye-setting-wide' : ''}`,
            key: field.key,
          },
          h(
            'div',
            { className: 'ascii-eye-setting-head' },
            h(
              'label',
              { className: 'ascii-eye-setting-label', htmlFor: id },
              h('code', null, field.key),
              h('span', null, translate(field.label)),
            ),
            h('output', { className: 'ascii-eye-setting-value', htmlFor: id }, formatValue(field.key, draft[field.key], translate)),
          ),
          h('input', {
            id,
            className: 'ascii-eye-range',
            type: 'range',
            min: field.min,
            max: field.max,
            step: field.step,
            value: draft[field.key],
            disabled,
            'data-setting': field.key,
            'aria-describedby': hintId,
            onChange(event) {
              updateValue(field, event.target.value);
            },
          }),
          h(
            'div',
            { className: 'ascii-eye-range-ends', 'aria-hidden': true },
            h('span', null, formatBound(field.key, field.min, translate)),
            h('span', null, formatBound(field.key, field.max, translate)),
          ),
          h('p', { className: 'ascii-eye-hint', id: hintId }, translate(field.hint)),
        );
      }

      return h(
        'div',
        {
          className: 'ascii-eye-settings',
          role: 'group',
          'aria-label': translate('title'),
          'data-ascii-eye-settings': '',
        },
        h('style', { key: 'style' }, SETTINGS_CSS),
        h(
          'div',
          { className: 'ascii-eye-top', key: 'heading' },
          h(
            'div',
            { className: 'ascii-eye-heading-block' },
            h('h3', { className: 'ascii-eye-heading' }, translate('title')),
            h('p', { className: 'ascii-eye-intro' }, translate('intro')),
          ),
          h(
            'div',
            {
              className: 'ascii-eye-preview',
              role: 'img',
              'aria-label': translate('preview'),
            },
            h(EyePreview, { key: 'canvas', values: draft }),
            h('span', { className: 'ascii-eye-preview-label', 'aria-hidden': true }, translate('preview')),
          ),
        ),
        h('div', { className: 'ascii-eye-grid', key: 'grid' }, FIELD_SPECS.map(renderSetting)),
        h(
          'div',
          { className: 'ascii-eye-actions', key: 'actions' },
          h(
            'span',
            {
              className: 'ascii-eye-status',
              role: 'status',
              'aria-live': 'polite',
              'aria-atomic': 'true',
              'data-tone': statusTone,
            },
            translate(statusKey),
          ),
          h(
            'div',
            { className: 'ascii-eye-buttons' },
            h('button', {
              type: 'button',
              className: 'ascii-eye-button',
              disabled,
              onClick: resetDefaults,
            }, translate('defaults')),
            h('button', {
              type: 'button',
              className: 'ascii-eye-button',
              disabled: disabled || !dirty,
              onClick: discard,
            }, translate('discard')),
            h('button', {
              type: 'button',
              className: 'ascii-eye-button ascii-eye-button-primary',
              disabled: disabled || !dirty,
              onClick() { void save(); },
            }, saving ? translate('saving') : translate('save')),
          ),
        ),
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx, config) {
        const liveConfig = config || {};
        const binding = {
          DOT: liveConfig.DOT,
          PETALS: liveConfig.PETALS,
          PUPIL: liveConfig.PUPIL,
          SPIN: liveConfig.SPIN,
          GREY: liveConfig.GREY,
        };
        ctx.effect(
          () => ctx.locale.register(SETTINGS_NS, SETTINGS_COPY),
          'ascii-eye: settings locale',
        );
        ctx.effect(
          () => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
            name: 'shell.overlay',
            id: 'ascii-eye',
            order: -1100,
            inject: () => ({ config: binding }),
          }, AsciiEyeBackground)),
          'ascii-eye: background portal',
        );
        ctx.effect(
          () => ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
            name: 'plugins.row.config',
            key: SETTINGS_KEY,
            locale: SETTINGS_NS,
          }, EyeSettings)),
          'ascii-eye: row settings',
        );
      },
    };
  },
});
