import './styles.css';
import type { Locale } from '../i18n/locales';
import { INTRO_TRANSLATIONS, type IntroTranslations } from './locales';

const LOCALE_STORAGE_KEY = 'goodshot_locale';
const INTRO_LOCALE_LABELS: Record<Locale, string> = {
  'zh-Hant': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어'
};

function detectIntroLocale(): Locale {
  const lang = (typeof navigator !== 'undefined' ? navigator.language : 'zh-Hant').toLowerCase();
  if (lang.startsWith('ja')) return 'ja';
  if (lang.startsWith('ko')) return 'ko';
  if (
    lang.startsWith('zh-hant') ||
    lang.startsWith('zh-tw') ||
    lang.startsWith('zh-hk') ||
    lang.startsWith('zh-mo')
  ) {
    return 'zh-Hant';
  }
  return 'en';
}

function getSavedLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY) as Locale | null;
    if (saved && saved in INTRO_TRANSLATIONS) return saved;
  } catch {
    // Ignore storage errors
  }
  return detectIntroLocale();
}

function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage errors
  }
}

type BrushDemo = 'pencil' | 'normal' | 'fountain';
type PaperDemo = 'grid' | 'dot' | 'blank';

let currentLocale: Locale = getSavedLocale();
let manualReducedMotion = false;
let pinnedBrush: BrushDemo | null = null;
let pinnedPaper: PaperDemo | null = null;
let activeStage = 1;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const subProgress = (p: number, start: number, end: number): number =>
  clamp01((p - start) / Math.max(0.001, end - start));

function prefersReducedMotion(): boolean {
  return (
    manualReducedMotion ||
    (typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  );
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildMosaicRects(): string {
  const palette = [
    '#94a3b8',
    '#64748b',
    '#cbd5e1',
    '#475569',
    '#e2e8f0',
    '#94a3b8',
    '#334155',
    '#cbd5e1'
  ];
  const rects: string[] = [];
  let idx = 0;
  for (let y = 0; y < 36; y += 9) {
    for (let x = 0; x < 234; x += 13) {
      const color = palette[(idx * 3 + y) % palette.length];
      rects.push(`<rect x="${x}" y="${y}" width="13" height="9" fill="${color}" />`);
      idx++;
    }
  }
  return rects.join('');
}

const MOSAIC_SVG_TILES = buildMosaicRects();

function renderHeroVisual(tr: IntroTranslations): string {
  return `
    <picture id="heroShotPicture" class="hero-shot-picture">
      <!-- Future portrait mobile screenshot slot: add hero-mobile.png here when ready -->
      <img
        id="heroRealShot"
        class="hero-shot-img"
        src="./intro/hero-desktop.png"
        alt="GoodShot — ${escapeHtml(tr.heroEyebrow)}"
        loading="eager"
        decoding="async"
      />
    </picture>
    <svg id="heroFallbackSvg" class="hero-fallback-svg is-hidden" viewBox="0 0 640 430" role="img" aria-label="GoodShot Preview">
      <defs>
        <linearGradient id="heroSky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e0f2fe" />
          <stop offset="55%" stop-color="#f0fdf4" />
          <stop offset="100%" stop-color="#fef9c3" />
        </linearGradient>
        <filter id="heroShadow" x="-15%" y="-15%" width="135%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#0f172a" flood-opacity="0.18" />
        </filter>
      </defs>

      <rect width="640" height="430" rx="18" fill="url(#heroSky)" />

      <!-- Mockup Document Card inside Hero -->
      <g filter="url(#heroShadow)">
        <rect x="44" y="42" width="552" height="346" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" />
        <rect x="44" y="42" width="552" height="44" rx="16" fill="#f8fafc" />
        <circle cx="70" cy="64" r="5" fill="#fca5a5" />
        <circle cx="86" cy="64" r="5" fill="#fcd34d" />
        <circle cx="102" cy="64" r="5" fill="#86efac" />
        <text x="128" y="69" font-size="14" font-weight="700" fill="#334155">${escapeHtml(tr.heroCardTitle)}</text>

        <!-- Scenic Illustration Thumbnail (Guishan Island silhouette nod) -->
        <rect x="74" y="108" width="236" height="154" rx="12" fill="#0f766e" />
        <circle cx="262" cy="142" r="18" fill="#fde047" opacity="0.9" />
        <path d="M 88 228 L 150 186 L 204 152 L 244 184 L 296 228 Z" fill="#115e59" />
        <path d="M 204 152 L 244 184 L 220 228 L 150 186 Z" fill="#2dd4bf" opacity="0.35" />
        <rect x="74" y="224" width="236" height="38" rx="6" fill="#134e4a" />

        <!-- Mockup Text Lines -->
        <rect x="334" y="114" width="180" height="14" rx="7" fill="#cbd5e1" />
        <rect x="334" y="140" width="224" height="10" rx="5" fill="#e2e8f0" />
        <rect x="334" y="160" width="196" height="10" rx="5" fill="#e2e8f0" />

        <!-- Highlighted Target Pill -->
        <rect x="334" y="196" width="214" height="44" rx="10" fill="#eff6ff" stroke="#93c5fd" stroke-width="2" stroke-dasharray="6 5" />
        <rect x="350" y="212" width="142" height="12" rx="6" fill="#3b82f6" opacity="0.45" />
      </g>

      <!-- Step 1 Badge -->
      <g filter="url(#heroShadow)" transform="translate(332, 196)">
        <circle cx="0" cy="0" r="18" fill="#ef4444" stroke="#ffffff" stroke-width="3" />
        <text x="0" y="5" text-anchor="middle" font-size="16" font-weight="800" fill="#ffffff">1</text>
      </g>

      <!-- Sticky Note Card (outer group holds position/rotation; inner group floats safely) -->
      <g filter="url(#heroShadow)" transform="translate(76, 282) rotate(-2.5)">
        <g class="hero-float-note">
          <rect x="0" y="0" width="276" height="74" rx="14" fill="#fde047" stroke="#0f172a" stroke-width="2.5" />
          <text x="138" y="43" text-anchor="middle" font-size="16.5" font-weight="800" fill="#0f172a">${escapeHtml(tr.heroCardNote)}</text>
        </g>
      </g>

      <!-- Signature GoodShot Tapered Red Arrow + Capsule Label -->
      <g class="hero-float-arrow" filter="url(#heroShadow)">
        <path
          d="M 488 318 Q 466 280 448 252 L 434 259 L 436 226 L 467 240 L 455 247 Q 478 276 496 314 Z"
          fill="#ef4444"
          stroke="#ffffff"
          stroke-width="3.5"
          stroke-linejoin="round"
        />
        <g transform="translate(372, 314)">
          <rect x="0" y="0" width="204" height="42" rx="21" fill="#ef4444" stroke="#ffffff" stroke-width="3" />
          <text x="102" y="26" text-anchor="middle" font-size="15" font-weight="800" fill="#ffffff">${escapeHtml(tr.heroCardTag)}</text>
        </g>
      </g>

      <!-- Tilted Emoji Stamp -->
      <g transform="translate(556, 108) rotate(12)">
        <text x="0" y="0" text-anchor="middle" font-size="38">⭐</text>
      </g>
    </svg>
  `;
}

function renderStage1Scene(tr: IntroTranslations): string {
  return `
    <div class="stage-scene is-active" data-scene="1">
      <svg viewBox="0 0 640 440" aria-hidden="true">
        <defs>
          <filter id="s1Sh" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0f172a" flood-opacity="0.2" />
          </filter>
          <clipPath id="s1ArrowClip">
            <rect id="s1ArrowClipRect" x="150" y="100" width="380" height="220" />
          </clipPath>
        </defs>

        <rect width="640" height="440" fill="#f1f5f9" />

        <!-- Clean UI Mockup Card -->
        <rect x="44" y="38" width="552" height="364" rx="18" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />
        <rect x="44" y="38" width="552" height="54" rx="18" fill="#f8fafc" />
        <text x="74" y="71" font-size="16" font-weight="800" fill="#0f172a">${escapeHtml(tr.s1VisualHeader)}</text>

        <!-- Export Button Target at Top-Right -->
        <rect x="466" y="50" width="108" height="32" rx="16" fill="#2563eb" />
        <text x="520" y="71" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">PNG 匯出</text>

        <!-- Step Rows -->
        <rect x="74" y="120" width="330" height="58" rx="12" fill="#f8fafc" stroke="#e2e8f0" />
        <text x="118" y="154" font-size="15" font-weight="650" fill="#334155">${escapeHtml(tr.s1VisualStep1)}</text>

        <rect x="74" y="196" width="330" height="58" rx="12" fill="#f8fafc" stroke="#e2e8f0" />
        <text x="118" y="230" font-size="15" font-weight="650" fill="#334155">${escapeHtml(tr.s1VisualStep2)}</text>

        <rect x="74" y="272" width="250" height="96" rx="12" fill="#f8fafc" stroke="#e2e8f0" />
        <rect x="94" y="294" width="130" height="12" rx="6" fill="#cbd5e1" />
        <rect x="94" y="318" width="188" height="10" rx="5" fill="#e2e8f0" />
        <rect x="94" y="338" width="154" height="10" rx="5" fill="#e2e8f0" />

        <!-- Animated Tapered Curved Red Arrow -->
        <g clip-path="url(#s1ArrowClip)" filter="url(#s1Sh)">
          <path
            d="M 358 298 Q 442 238 498 118 L 481 121 L 512 88 L 522 133 L 507 123 Q 452 248 364 306 Z"
            fill="#ef4444"
            stroke="#ffffff"
            stroke-width="4"
            stroke-linejoin="round"
          />
        </g>

        <!-- Step Badges ① ② ③ -->
        <g id="s1Step1" filter="url(#s1Sh)" transform="translate(80, 149)">
          <circle r="19" fill="#ef4444" stroke="#ffffff" stroke-width="3.2" />
          <text y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#ffffff">1</text>
        </g>
        <g id="s1Step2" filter="url(#s1Sh)" transform="translate(80, 225)">
          <circle r="19" fill="#f97316" stroke="#ffffff" stroke-width="3.2" />
          <text y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#ffffff">2</text>
        </g>
        <g id="s1Step3" filter="url(#s1Sh)" transform="translate(464, 66)">
          <circle r="19" fill="#2563eb" stroke="#ffffff" stroke-width="3.2" />
          <text y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#ffffff">3</text>
        </g>

        <!-- Auto-expanding Capsule Text Label -->
        <g id="s1Capsule" filter="url(#s1Sh)" transform="translate(274, 304)">
          <rect x="0" y="0" width="286" height="54" rx="27" fill="#facc15" stroke="#0f172a" stroke-width="3" />
          <text x="143" y="33" text-anchor="middle" font-size="17" font-weight="850" fill="#0f172a">${escapeHtml(tr.s1VisualCapsule)}</text>
        </g>
      </svg>
    </div>
  `;
}

function renderStage2Scene(tr: IntroTranslations): string {
  return `
    <div class="stage-scene" data-scene="2">
      <svg viewBox="0 0 640 440" aria-hidden="true">
        <defs>
          <filter id="s2Sh" x="-18%" y="-18%" width="136%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#0f172a" flood-opacity="0.18" />
          </filter>
        </defs>

        <rect width="640" height="440" fill="#f1f5f9" />

        <!-- Dense Worksheet Background (showing why sticky notes matter!) -->
        <rect x="40" y="34" width="560" height="372" rx="18" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />
        <text x="72" y="76" font-size="18" font-weight="800" fill="#1e293b">Q3. 分數四則運算練習： (3/4 + 5/8) × 8/11 = ?</text>
        <text x="72" y="114" font-size="16" font-weight="600" fill="#475569">= (6/8 + 5/8) × 8/11</text>
        <text x="72" y="146" font-size="16" font-weight="600" fill="#475569">= 11/8 × 8/11 = 88/88</text>
        <rect x="72" y="176" width="480" height="10" rx="5" fill="#e2e8f0" />
        <rect x="72" y="198" width="436" height="10" rx="5" fill="#e2e8f0" />
        <rect x="72" y="220" width="460" height="10" rx="5" fill="#e2e8f0" />

        <!-- 1) Semi-transparent Dashed Box (Highlights without covering text!) -->
        <g id="s2DashedGroup">
          <rect
            x="60"
            y="92"
            width="284"
            height="72"
            rx="14"
            fill="rgba(37, 99, 235, 0.12)"
            stroke="#2563eb"
            stroke-width="2.8"
            stroke-dasharray="9 6"
          />
          <rect x="356" y="110" width="218" height="32" rx="16" fill="#eff6ff" stroke="#bfdbfe" />
          <text x="465" y="131" text-anchor="middle" font-size="12.5" font-weight="750" fill="#1d4ed8">${escapeHtml(tr.s2VisualDashedLabel)}</text>
        </g>

        <!-- Existing Ink Note that demonstrates Layer Reordering -->
        <g id="s2UnderLayerText">
          <text x="108" y="276" font-size="16" font-weight="800" fill="#0f172a">${escapeHtml(tr.s2VisualStickyTitle)}</text>
        </g>

        <!-- 2) Solid Sticky-Note Box (Yellow Rounded Card) -->
        <g id="s2StickyCard" filter="url(#s2Sh)">
          <rect x="86" y="242" width="468" height="134" rx="18" fill="#fde047" stroke="#0f172a" stroke-width="2.8" />
        </g>

        <!-- Foreground Layer Title (emerges crisp on top after layer move!) -->
        <g id="s2TopLayerText">
          <text x="112" y="278" font-size="16" font-weight="850" fill="#0f172a">${escapeHtml(tr.s2VisualStickyTitle)}</text>
        </g>

        <!-- 3) Handwriting Brush Strokes on the Sticky Note (Pencil / Normal / Fountain) -->
        <g id="s2HandwritingGroup">
          <text x="112" y="314" font-size="18" font-weight="750" fill="#1e293b">${escapeHtml(tr.s2VisualStickyHand)}</text>
          <!-- Expressive Brush Curve (changes texture/taper by brush mode) -->
          <path
            id="s2BrushStrokePath"
            d="M 112 344 Q 210 330 318 344 T 512 338"
            fill="none"
            stroke="#dc2626"
            stroke-width="4.5"
            stroke-linecap="round"
            pathLength="100"
            stroke-dasharray="100"
            stroke-dashoffset="0"
          />
        </g>

        <!-- 4) Layer Order Indicator Pill & Active Brush Badge -->
        <g id="s2LayerHud" filter="url(#s2Sh)" transform="translate(328, 198)">
          <rect x="0" y="0" width="234" height="34" rx="17" fill="#0f172a" />
          <text id="s2LayerHudText" x="117" y="22" text-anchor="middle" font-size="12.5" font-weight="750" fill="#f8fafc">${escapeHtml(tr.s2VisualLayerBadgeAfter)}</text>
        </g>
      </svg>
    </div>
  `;
}

function renderStage3Scene(tr: IntroTranslations): string {
  return `
    <div class="stage-scene" data-scene="3">
      <svg viewBox="0 0 640 440" aria-hidden="true">
        <defs>
          <filter id="s3StickerShadow" x="-25%" y="-25%" width="150%" height="155%">
            <feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#0f172a" flood-opacity="0.24" />
          </filter>
        </defs>

        <rect width="640" height="440" fill="#f1f5f9" />
        <rect x="40" y="34" width="560" height="372" rx="18" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />

        <!-- Subtle Cutout Hint Pill -->
        <rect x="64" y="54" width="246" height="32" rx="16" fill="#f1f5f9" />
        <text x="187" y="75" text-anchor="middle" font-size="12.5" font-weight="750" fill="#475569">✂️ ${escapeHtml(tr.s3VisualCutHint)}</text>

        <!-- Original Faint Source Outline left behind after snipping -->
        <path
          d="M 122 170 C 124 122, 260 112, 286 156 C 314 202, 294 286, 238 296 C 170 308, 120 236, 122 170 Z"
          fill="#f8fafc"
          stroke="#94a3b8"
          stroke-width="2"
          stroke-dasharray="6 6"
        />

        <!-- Freehand Lasso Scissors Trace Path -->
        <path
          id="s3LassoPath"
          d="M 122 170 C 124 122, 260 112, 286 156 C 314 202, 294 286, 238 296 C 170 308, 120 236, 122 170 Z"
          fill="none"
          stroke="#2563eb"
          stroke-width="2.5"
          stroke-dasharray="100"
          pathLength="100"
        />

        <!-- Lifted Freehand Sticker Cutout (White Sticker Border + 3D Drop Shadow + Rotation!) -->
        <g id="s3StickerGroup" transform="translate(226, 214)">
          <g filter="url(#s3StickerShadow)">
            <!-- White Sticker Border -->
            <path
              id="s3StickerWhiteBorder"
              d="M -96 -42 C -94 -88, 36 -98, 62 -56 C 88 -10, 68 72, 14 82 C -52 94, -98 22, -96 -42 Z"
              fill="#0d9488"
              stroke="#ffffff"
              stroke-width="14"
              stroke-linejoin="round"
            />
            <!-- Inner Cute Mountain & Sun Illustration -->
            <circle cx="22" cy="-42" r="18" fill="#fde047" />
            <path d="M -78 44 L -26 -8 L 16 -30 L 54 18 L 62 48 L -64 56 Z" fill="#115e59" />
            <path d="M 16 -30 L 54 18 L 18 52 L -26 -8 Z" fill="#5eead4" opacity="0.45" />
          </g>

          <!-- GoodShot Blue Dashed Selection Box + Bottom-Left Rotation Handle 🔄 -->
          <g id="s3SelectionBox">
            <rect
              x="-108"
              y="-96"
              width="196"
              height="196"
              rx="10"
              fill="none"
              stroke="#3b82f6"
              stroke-width="2"
              stroke-dasharray="6 4"
            />
            <!-- Top-right resize dot -->
            <circle cx="88" cy="-96" r="6" fill="#ffffff" stroke="#3b82f6" stroke-width="2.5" />
            <!-- Bottom-left signature Rotation Handle 🔄 -->
            <g transform="translate(-108, 100)">
              <circle r="14" fill="#ffffff" stroke="#3b82f6" stroke-width="2.5" />
              <text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#2563eb">↻</text>
            </g>
          </g>
        </g>

        <!-- Rotated Capsule Label -->
        <g id="s3RotatedLabel" filter="url(#s3StickerShadow)" transform="translate(442, 168) rotate(5)">
          <rect x="-98" y="-25" width="196" height="50" rx="25" fill="#facc15" stroke="#0f172a" stroke-width="2.8" />
          <text x="0" y="7" text-anchor="middle" font-size="17" font-weight="850" fill="#0f172a">${escapeHtml(tr.s3VisualLabel)}</text>
        </g>

        <!-- Rotated Emojis -->
        <g id="s3EmojiThumb" transform="translate(402, 286) rotate(-12)">
          <text x="0" y="0" text-anchor="middle" font-size="54">👍</text>
        </g>
        <g id="s3EmojiStar" transform="translate(508, 264) rotate(16)">
          <text x="0" y="0" text-anchor="middle" font-size="46">⭐</text>
        </g>

        <!-- Angle Readout Pill -->
        <g id="s3AngleBadge" transform="translate(392, 344)">
          <rect x="0" y="0" width="154" height="32" rx="16" fill="#eff6ff" stroke="#93c5fd" />
          <text x="77" y="21" text-anchor="middle" font-size="12.5" font-weight="750" fill="#1d4ed8">↻ ${escapeHtml(tr.s3VisualAngle)}</text>
        </g>
      </svg>
    </div>
  `;
}

function renderStage4Scene(tr: IntroTranslations): string {
  return `
    <div class="stage-scene" data-scene="4">
      <svg viewBox="0 0 640 440" aria-hidden="true">
        <defs>
          <!-- Spotlight Cutout Mask: White dims document, Black reveals illuminated spotlight box! -->
          <mask id="s4SpotlightMask">
            <rect width="640" height="440" fill="#ffffff" />
            <rect id="s4SpotHole" x="58" y="132" width="524" height="84" rx="16" fill="#000000" />
          </mask>
          <clipPath id="s4MosaicRevealClip">
            <rect id="s4MosaicClipRect" x="0" y="0" width="234" height="36" rx="8" />
          </clipPath>
        </defs>

        <rect width="640" height="440" fill="#0f172a" />

        <!-- Roster Document Sheet -->
        <rect x="40" y="34" width="560" height="372" rx="18" fill="#ffffff" />
        <rect x="40" y="34" width="560" height="54" rx="18" fill="#f1f5f9" />
        <text x="72" y="68" font-size="17" font-weight="800" fill="#0f172a">${escapeHtml(tr.s4VisualDocTitle)}</text>

        <!-- Distracting Background Rows -->
        <rect x="72" y="102" width="210" height="12" rx="6" fill="#cbd5e1" />
        <rect x="304" y="102" width="160" height="12" rx="6" fill="#e2e8f0" />

        <!-- Target Highlighted Row (Illuminated by Spotlight!) -->
        <rect x="64" y="138" width="512" height="72" rx="14" fill="#fefce8" stroke="#facc15" stroke-width="2" />
        <circle cx="96" cy="174" r="14" fill="#ef4444" />
        <text x="96" y="179" text-anchor="middle" font-size="14" font-weight="800" fill="#ffffff">!</text>
        <text x="124" y="180" font-size="16.5" font-weight="800" fill="#0f172a">${escapeHtml(tr.s4VisualHighlight)}</text>

        <!-- Private Info Row (To be pixelated by Mosaic!) -->
        <rect x="64" y="236" width="512" height="74" rx="14" fill="#f8fafc" stroke="#e2e8f0" />
        <text x="86" y="279" font-size="15.5" font-weight="700" fill="#334155">${escapeHtml(tr.s4VisualPrivateLabel)}</text>

        <rect x="72" y="334" width="380" height="12" rx="6" fill="#e2e8f0" />
        <rect x="72" y="358" width="290" height="12" rx="6" fill="#e2e8f0" />

        <!-- Theater Spotlight Dimming Overlay -->
        <rect
          id="s4DimOverlay"
          x="40"
          y="34"
          width="560"
          height="372"
          rx="18"
          fill="#020617"
          opacity="0.68"
          mask="url(#s4SpotlightMask)"
        />

        <!-- Luminous Spotlight Ring -->
        <rect
          id="s4SpotRing"
          x="58"
          y="132"
          width="524"
          height="84"
          rx="16"
          fill="none"
          stroke="#38bdf8"
          stroke-width="2.5"
        />

        <!-- Live Pixel Mosaic Bar Sweeping over the Phone Number -->
        <g transform="translate(82, 255)" clip-path="url(#s4MosaicRevealClip)">
          ${MOSAIC_SVG_TILES}
        </g>

        <!-- Local Privacy Shield Badge -->
        <g id="s4PrivacyBadge" transform="translate(336, 257)">
          <rect x="0" y="0" width="222" height="34" rx="17" fill="#065f46" stroke="#34d399" stroke-width="1.5" />
          <text x="111" y="22" text-anchor="middle" font-size="12.5" font-weight="750" fill="#ecfdf5">🔒 ${escapeHtml(tr.s4VisualPrivateDone)}</text>
        </g>
      </svg>
    </div>
  `;
}

function renderStage5Scene(tr: IntroTranslations): string {
  return `
    <div class="stage-scene" data-scene="5">
      <svg viewBox="0 0 640 440" aria-hidden="true">
        <defs>
          <pattern id="s5GridPattern" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#cbd5e1" stroke-width="1" />
          </pattern>
          <pattern id="s5DotPattern" width="26" height="26" patternUnits="userSpaceOnUse">
            <circle cx="13" cy="13" r="1.6" fill="#94a3b8" />
          </pattern>
        </defs>

        <!-- Paper Sheet Base -->
        <rect id="s5PaperBg" x="24" y="20" width="592" height="400" rx="18" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />
        <rect id="s5GridOverlay" x="24" y="20" width="592" height="400" rx="18" fill="url(#s5GridPattern)" />
        <rect id="s5DotOverlay" x="24" y="20" width="592" height="400" rx="18" fill="url(#s5DotPattern)" opacity="0" />

        <!-- Hand-drawn Geometry Triangle Sketch -->
        <g id="s5SketchGroup">
          <path
            id="s5TrianglePath"
            d="M 118 308 L 326 308 L 234 134 Z"
            fill="rgba(59, 130, 246, 0.08)"
            stroke="#1e293b"
            stroke-width="3.2"
            stroke-linejoin="round"
            pathLength="100"
            stroke-dasharray="100"
          />
          <!-- Dashed Altitude Line -->
          <line x1="234" y1="134" x2="234" y2="308" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="6 5" />
          <!-- Right-angle square mark -->
          <polyline points="234,292 250,292 250,308" fill="none" stroke="#2563eb" stroke-width="2" />
          <text x="222" y="338" text-anchor="middle" font-size="16" font-weight="800" fill="#334155">b = 12 cm</text>
          <text x="190" y="246" text-anchor="middle" font-size="14.5" font-weight="800" fill="#2563eb">h = 8 cm</text>
        </g>

        <!-- Straight Chisel Highlighter Bar (under formula) -->
        <rect
          id="s5HighlighterBar"
          x="352"
          y="184"
          width="234"
          height="26"
          rx="4"
          fill="#fde047"
          opacity="0.75"
        />

        <!-- Formula & Solution Note -->
        <g id="s5FormulaGroup">
          <text x="360" y="203" font-size="18.5" font-weight="850" fill="#0f172a">${escapeHtml(tr.s5VisualFormulaNote)}</text>
          <text x="360" y="246" font-size="18.5" font-weight="800" fill="#2563eb">= 12 × 8 ÷ 2 = 48 cm²</text>
          <text x="572" y="246" font-size="22" fill="#16a34a" font-weight="900">✔</text>
        </g>
      </svg>
    </div>
  `;
}

function renderIntroApp(): void {
  const host = document.getElementById('introApp');
  if (!host) return;
  const tr = INTRO_TRANSLATIONS[currentLocale];
  document.documentElement.lang = currentLocale;
  document.title = tr.pageTitle;

  const localeOptions = (Object.keys(INTRO_LOCALE_LABELS) as Locale[])
    .map(
      (loc) =>
        `<option value="${loc}" ${loc === currentLocale ? 'selected' : ''}>${INTRO_LOCALE_LABELS[loc]}</option>`
    )
    .join('');

  host.innerHTML = `
    <header class="intro-nav">
      <div class="intro-nav-inner">
        <a href="./" class="brand-link">
          <img src="./icon.svg" alt="GoodShot" />
          <span>GoodShot</span>
        </a>

        <nav class="nav-links" aria-label="Primary">
          <a href="#features" class="nav-anchor">${escapeHtml(tr.navFeatures)}</a>
          <a href="#ecosystem" class="nav-anchor">${escapeHtml(tr.navPrivacy)}</a>
        </nav>

        <div class="nav-controls">
          <button type="button" id="btnToggleMotion" class="motion-toggle-btn ${manualReducedMotion ? 'is-active' : ''}">
            ${escapeHtml(manualReducedMotion ? tr.reduceMotionOn : tr.reduceMotionOff)}
          </button>
          <select id="introLocaleSelect" class="locale-select" aria-label="Language">
            ${localeOptions}
          </select>
          <a href="./" class="btn-nav-cta">${escapeHtml(tr.navOpenEditor)} →</a>
        </div>
      </div>
    </header>

    <main>
      <!-- Hero Section -->
      <section class="hero-section">
        <div class="hero-inner">
          <div class="hero-copy">
            <div class="hero-eyebrow">✨ ${escapeHtml(tr.heroEyebrow)}</div>
            <h1 class="hero-title">${escapeHtml(tr.heroTitle)}</h1>
            <p class="hero-subtitle">${escapeHtml(tr.heroSubtitle)}</p>
            <div class="hero-actions">
              <a href="./" class="btn-primary">${escapeHtml(tr.heroCtaPrimary)} →</a>
              <a href="#features" class="btn-secondary">${escapeHtml(tr.heroCtaScroll)} ↓</a>
            </div>
            <div class="hero-trust-row">
              <span class="trust-pill"><span class="trust-dot"></span>${escapeHtml(tr.heroPillFree)}</span>
              <span class="trust-pill"><span class="trust-dot"></span>${escapeHtml(tr.heroPillLocal)}</span>
              <span class="trust-pill"><span class="trust-dot"></span>${escapeHtml(tr.heroPillInstant)}</span>
            </div>
          </div>

          <div class="hero-visual-card">
            ${renderHeroVisual(tr)}
          </div>
        </div>
      </section>

      <!-- Scrollytelling 5-Stage Showcase -->
      <section id="features" class="story-section">
        <div class="story-grid">
          <div class="story-chapters">
            <!-- Step 1 -->
            <article class="story-step is-active" data-stage="1">
              <span class="step-tag">${escapeHtml(tr.s1Tag)}</span>
              <h2 class="step-title">${escapeHtml(tr.s1Title)}</h2>
              <p class="step-body">${escapeHtml(tr.s1Body)}</p>
              <div class="step-chips">
                <span class="feature-chip">↗ ${escapeHtml(tr.s1Chip1)}</span>
                <span class="feature-chip">① ${escapeHtml(tr.s1Chip2)}</span>
                <span class="feature-chip">T ${escapeHtml(tr.s1Chip3)}</span>
              </div>
              <div class="mobile-scene-slot" data-mobile-slot="1"></div>
            </article>

            <!-- Step 2 -->
            <article class="story-step" data-stage="2">
              <span class="step-tag">${escapeHtml(tr.s2Tag)}</span>
              <h2 class="step-title">${escapeHtml(tr.s2Title)}</h2>
              <p class="step-body">${escapeHtml(tr.s2Body)}</p>
              <div class="step-chips">
                <span class="feature-chip">⬜ ${escapeHtml(tr.s2Chip1)}</span>
                <span class="feature-chip">🟨 ${escapeHtml(tr.s2Chip2)}</span>
                <span class="feature-chip">✒️ ${escapeHtml(tr.s2Chip3)}</span>
                <span class="feature-chip">⇅ ${escapeHtml(tr.s2Chip4)}</span>
              </div>
              <div class="interactive-pills" role="group" aria-label="Brushes">
                <button type="button" class="stage-pill-btn is-selected" data-brush="pencil">✏️ ${escapeHtml(tr.s2BrushPencil)}</button>
                <button type="button" class="stage-pill-btn" data-brush="normal">🖊️ ${escapeHtml(tr.s2BrushNormal)}</button>
                <button type="button" class="stage-pill-btn" data-brush="fountain">🖋️ ${escapeHtml(tr.s2BrushFountain)}</button>
              </div>
              <div class="mobile-scene-slot" data-mobile-slot="2"></div>
            </article>

            <!-- Step 3 -->
            <article class="story-step" data-stage="3">
              <span class="step-tag">${escapeHtml(tr.s3Tag)}</span>
              <h2 class="step-title">${escapeHtml(tr.s3Title)}</h2>
              <p class="step-body">${escapeHtml(tr.s3Body)}</p>
              <div class="step-chips">
                <span class="feature-chip">✂️ ${escapeHtml(tr.s3Chip1)}</span>
                <span class="feature-chip">✨ ${escapeHtml(tr.s3Chip2)}</span>
                <span class="feature-chip">↻ ${escapeHtml(tr.s3Chip3)}</span>
                <span class="feature-chip">📋 ${escapeHtml(tr.s3Chip4)}</span>
              </div>
              <div class="mobile-scene-slot" data-mobile-slot="3"></div>
            </article>

            <!-- Step 4 (Theater Contrast Shift!) -->
            <article class="story-step" data-stage="4">
              <span class="step-tag">${escapeHtml(tr.s4Tag)}</span>
              <h2 class="step-title">${escapeHtml(tr.s4Title)}</h2>
              <p class="step-body">${escapeHtml(tr.s4Body)}</p>
              <div class="step-chips">
                <span class="feature-chip">🔦 ${escapeHtml(tr.s4Chip1)}</span>
                <span class="feature-chip">▓ ${escapeHtml(tr.s4Chip2)}</span>
                <span class="feature-chip">🔒 ${escapeHtml(tr.s4Chip3)}</span>
              </div>
              <div class="mobile-scene-slot" data-mobile-slot="4"></div>
            </article>

            <!-- Step 5 -->
            <article class="story-step" data-stage="5">
              <span class="step-tag">${escapeHtml(tr.s5Tag)}</span>
              <h2 class="step-title">${escapeHtml(tr.s5Title)}</h2>
              <p class="step-body">${escapeHtml(tr.s5Body)}</p>
              <div class="step-chips">
                <span class="feature-chip">📝 ${escapeHtml(tr.s5Chip1)}</span>
                <span class="feature-chip">🎨 ${escapeHtml(tr.s5Chip2)}</span>
                <span class="feature-chip">🖍️ ${escapeHtml(tr.s5Chip3)}</span>
              </div>
              <div class="interactive-pills" role="group" aria-label="Paper styles">
                <button type="button" class="stage-pill-btn is-selected" data-paper="grid"># ${escapeHtml(tr.s5PaperGrid)}</button>
                <button type="button" class="stage-pill-btn" data-paper="dot">⋯ ${escapeHtml(tr.s5PaperDot)}</button>
                <button type="button" class="stage-pill-btn" data-paper="blank">📄 ${escapeHtml(tr.s5PaperBlank)}</button>
              </div>
              <div class="mobile-scene-slot" data-mobile-slot="5"></div>
            </article>
          </div>

          <!-- Desktop Sticky Studio Deck -->
          <div class="story-sticky-col">
            <div class="studio-frame">
              <div class="studio-topbar">
                <div class="window-dots" aria-hidden="true">
                  <span></span><span></span><span></span>
                </div>
                <div class="studio-stage-dots" aria-hidden="true">
                  <span class="stage-dot is-active" data-dot="1"></span>
                  <span class="stage-dot" data-dot="2"></span>
                  <span class="stage-dot" data-dot="3"></span>
                  <span class="stage-dot" data-dot="4"></span>
                  <span class="stage-dot" data-dot="5"></span>
                </div>
              </div>
              <div id="desktopStudioDeck" class="studio-deck">
                ${renderStage1Scene(tr)}
                ${renderStage2Scene(tr)}
                ${renderStage3Scene(tr)}
                ${renderStage4Scene(tr)}
                ${renderStage5Scene(tr)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Closing Ecosystem: Free Local Standalone vs Optional Extension Google Drive Sync -->
      <section id="ecosystem" class="ecosystem-section">
        <div class="eco-header">
          <span class="eco-eyebrow">${escapeHtml(tr.ecoEyebrow)}</span>
          <h2 class="eco-title">${escapeHtml(tr.ecoTitle)}</h2>
          <p class="eco-subtitle">${escapeHtml(tr.ecoSubtitle)}</p>
        </div>

        <div class="eco-cards">
          <div class="eco-card primary-mode">
            <span class="eco-badge">${escapeHtml(tr.cardLocalBadge)}</span>
            <h3>${escapeHtml(tr.cardLocalTitle)}</h3>
            <p>${escapeHtml(tr.cardLocalBody)}</p>
            <ul class="eco-points">
              <li><span class="eco-check">✓</span><span>${escapeHtml(tr.cardLocalPoint1)}</span></li>
              <li><span class="eco-check">✓</span><span>${escapeHtml(tr.cardLocalPoint2)}</span></li>
              <li><span class="eco-check">✓</span><span>${escapeHtml(tr.cardLocalPoint3)}</span></li>
            </ul>
            <a href="./" class="btn-primary">${escapeHtml(tr.cardLocalCta)} →</a>
            <div class="eco-mobile-hint">${escapeHtml(tr.cardLocalMobileHint)}</div>
          </div>

          <div class="eco-card cloud-mode">
            <span class="eco-badge">${escapeHtml(tr.cardCloudBadge)}</span>
            <h3>${escapeHtml(tr.cardCloudTitle)}</h3>
            <p>${escapeHtml(tr.cardCloudBody)}</p>
            <ul class="eco-points">
              <li><span class="eco-check">✓</span><span>${escapeHtml(tr.cardCloudPoint1)}</span></li>
              <li><span class="eco-check">✓</span><span>${escapeHtml(tr.cardCloudPoint2)}</span></li>
              <li><span class="eco-check">✓</span><span>${escapeHtml(tr.cardCloudPoint3)}</span></li>
            </ul>
            <div class="cloud-status-pill">🧩 ${escapeHtml(tr.cardCloudStatus)}</div>
          </div>
        </div>

        <div class="eco-embed-banner">
          <div class="eco-embed-copy">
            <span class="eco-badge">${escapeHtml(tr.cardEmbedBadge)}</span>
            <h3>${escapeHtml(tr.cardEmbedTitle)}</h3>
            <p>${escapeHtml(tr.cardEmbedBody)}</p>
          </div>
          <a
            href="https://github.com/shinhann/GoodShot/blob/main/${escapeHtml(tr.cardEmbedDocFile)}"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-secondary eco-embed-cta"
          >
            ${escapeHtml(tr.cardEmbedCta)} →
          </a>
        </div>
      </section>
    </main>

    <footer class="intro-footer">
      <div class="footer-inner">
        <div>
          <div class="footer-brand-line">
            <img src="./icon.svg" alt="GoodShot" />
            <span>GoodShot — ${escapeHtml(tr.footerTagline)}</span>
          </div>
          <div class="footer-author">
            © 2026 蔡欣翰 Hsin-Han Tsai (Charlie) · <a href="https://edudirectory.withgoogle.com/profiles/5927231143542784" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;text-underline-offset:2px;">${escapeHtml(tr.footerAuthorRole)}</a>
          </div>
          <div class="footer-license">${escapeHtml(tr.footerLicense)}</div>
        </div>

        <div class="footer-links">
          <a href="./">${escapeHtml(tr.footerOpenEditor)}</a>
          <a href="https://github.com/shinhann/GoodShot" target="_blank" rel="noopener noreferrer">${escapeHtml(tr.footerGithub)}</a>
          <a href="mailto:shinhann@shinhann.com">${escapeHtml(tr.footerFeedback)}</a>
        </div>
      </div>
    </footer>
  `;

  syncResponsiveScenePlacement();
  bindControls();
  updateAllScenesOnScroll();
}

function syncResponsiveScenePlacement(): void {
  const isMobile = window.matchMedia('(max-width: 959px)').matches;
  const deck = document.getElementById('desktopStudioDeck');
  if (!deck) return;

  for (let i = 1; i <= 5; i++) {
    const scene = document.querySelector<HTMLElement>(`.stage-scene[data-scene="${i}"]`);
    const slot = document.querySelector<HTMLElement>(`.mobile-scene-slot[data-mobile-slot="${i}"]`);
    if (!scene || !slot) continue;
    if (isMobile) {
      if (scene.parentElement !== slot) slot.appendChild(scene);
    } else {
      if (scene.parentElement !== deck) deck.appendChild(scene);
    }
  }
}

function applyBrushVisual(brush: BrushDemo): void {
  const strokePath = document.getElementById('s2BrushStrokePath');
  if (strokePath) {
    if (brush === 'pencil') {
      strokePath.setAttribute('stroke', '#475569');
      strokePath.setAttribute('stroke-width', '3.6');
      strokePath.setAttribute('stroke-dasharray', '3 1.5');
      strokePath.setAttribute('opacity', '0.82');
    } else if (brush === 'normal') {
      strokePath.setAttribute('stroke', '#2563eb');
      strokePath.setAttribute('stroke-width', '4.6');
      strokePath.setAttribute('stroke-dasharray', '100');
      strokePath.setAttribute('opacity', '1');
    } else {
      strokePath.setAttribute('stroke', '#dc2626');
      strokePath.setAttribute('stroke-width', '6.2');
      strokePath.setAttribute('stroke-dasharray', '100');
      strokePath.setAttribute('opacity', '1');
    }
  }
  document.querySelectorAll<HTMLButtonElement>('[data-brush]').forEach((btn) => {
    btn.classList.toggle('is-selected', btn.dataset.brush === brush);
  });
}

function applyPaperVisual(paper: PaperDemo): void {
  const paperBg = document.getElementById('s5PaperBg');
  const gridOverlay = document.getElementById('s5GridOverlay');
  const dotOverlay = document.getElementById('s5DotOverlay');
  if (paperBg && gridOverlay && dotOverlay) {
    if (paper === 'grid') {
      paperBg.setAttribute('fill', '#ffffff');
      gridOverlay.setAttribute('opacity', '1');
      dotOverlay.setAttribute('opacity', '0');
    } else if (paper === 'dot') {
      paperBg.setAttribute('fill', '#ffffff');
      gridOverlay.setAttribute('opacity', '0');
      dotOverlay.setAttribute('opacity', '1');
    } else {
      paperBg.setAttribute('fill', '#fefce8');
      gridOverlay.setAttribute('opacity', '0');
      dotOverlay.setAttribute('opacity', '0');
    }
  }
  document.querySelectorAll<HTMLButtonElement>('[data-paper]').forEach((btn) => {
    btn.classList.toggle('is-selected', btn.dataset.paper === paper);
  });
}

function scrubStage1(p: number): void {
  const arrowClip = document.getElementById('s1ArrowClipRect');
  const pArrow = subProgress(p, 0.04, 0.42);
  if (arrowClip) {
    arrowClip.setAttribute('width', String(Math.round(380 * pArrow)));
  }

  const steps: Array<[string, number, number]> = [
    ['s1Step1', 80, 149],
    ['s1Step2', 80, 225],
    ['s1Step3', 464, 66]
  ];
  steps.forEach(([id, x, y], i) => {
    const el = document.getElementById(id);
    if (!el) return;
    const sp = subProgress(p, 0.22 + i * 0.12, 0.4 + i * 0.12);
    const scale = 0.5 + 0.5 * sp;
    el.style.opacity = String(sp);
    el.setAttribute('transform', `translate(${x}, ${y}) scale(${scale.toFixed(3)})`);
  });

  const cap = document.getElementById('s1Capsule');
  if (cap) {
    const cp = subProgress(p, 0.5, 0.82);
    const scale = 0.86 + 0.14 * cp;
    cap.style.opacity = String(cp);
    cap.setAttribute('transform', `translate(274, ${314 - 10 * cp}) scale(${scale.toFixed(3)})`);
  }
}

function scrubStage2(p: number): void {
  const tr = INTRO_TRANSLATIONS[currentLocale];
  const dashed = document.getElementById('s2DashedGroup');
  if (dashed) {
    const dp = subProgress(p, 0.02, 0.26);
    dashed.style.opacity = String(dp);
  }

  const sticky = document.getElementById('s2StickyCard');
  if (sticky) {
    const sp = subProgress(p, 0.18, 0.44);
    sticky.style.opacity = String(sp);
    sticky.style.transform = `translateY(${(1 - sp) * 14}px)`;
  }

  // Layer ordering demo: before p=0.54 sticky covers title; after p=0.54 title rises cleanly above sticky!
  const topTitle = document.getElementById('s2TopLayerText');
  const hudText = document.getElementById('s2LayerHudText');
  const hudGroup = document.getElementById('s2LayerHud');
  const lp = subProgress(p, 0.46, 0.66);
  if (topTitle) {
    topTitle.style.opacity = String(lp);
  }
  if (hudGroup) {
    hudGroup.style.opacity = String(subProgress(p, 0.32, 0.5));
  }
  if (hudText) {
    hudText.textContent = lp > 0.45 ? tr.s2VisualLayerBadgeAfter : tr.s2VisualLayerBadgeBefore;
  }

  const hw = document.getElementById('s2HandwritingGroup');
  const strokePath = document.getElementById('s2BrushStrokePath');
  const wp = subProgress(p, 0.56, 0.88);
  if (hw) {
    hw.style.opacity = String(wp);
  }
  if (!pinnedBrush) {
    const autoBrush: BrushDemo = p < 0.64 ? 'pencil' : p < 0.78 ? 'normal' : 'fountain';
    applyBrushVisual(autoBrush);
  }
  if (strokePath && pinnedBrush !== 'pencil') {
    strokePath.setAttribute('stroke-dashoffset', String(Math.round((1 - wp) * 100)));
  }
}

function scrubStage3(p: number): void {
  const lasso = document.getElementById('s3LassoPath');
  const lp = subProgress(p, 0.04, 0.34);
  if (lasso) {
    lasso.setAttribute('stroke-dashoffset', String(Math.round((1 - lp) * 100)));
    lasso.style.opacity = String(p > 0.45 ? Math.max(0.2, 1 - subProgress(p, 0.45, 0.65)) : 1);
  }

  const sticker = document.getElementById('s3StickerGroup');
  const selBox = document.getElementById('s3SelectionBox');
  const liftP = subProgress(p, 0.28, 0.54);
  const rotP = subProgress(p, 0.58, 0.88);
  if (sticker) {
    const tx = 204 + 26 * liftP;
    const ty = 220 - 12 * liftP;
    const deg = -8 * rotP;
    const sc = 0.94 + 0.08 * liftP;
    sticker.setAttribute('transform', `translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) rotate(${deg.toFixed(2)}) scale(${sc.toFixed(3)})`);
    sticker.style.opacity = String(subProgress(p, 0.2, 0.38));
  }
  if (selBox) {
    selBox.style.opacity = String(subProgress(p, 0.52, 0.68));
  }

  const label = document.getElementById('s3RotatedLabel');
  if (label) {
    const qp = subProgress(p, 0.44, 0.72);
    const deg = 5 * rotP;
    label.style.opacity = String(qp);
    label.setAttribute('transform', `translate(442, 168) rotate(${deg.toFixed(2)}) scale(${(0.85 + 0.15 * qp).toFixed(3)})`);
  }

  const thumb = document.getElementById('s3EmojiThumb');
  const star = document.getElementById('s3EmojiStar');
  const ep = subProgress(p, 0.5, 0.78);
  if (thumb) {
    thumb.style.opacity = String(ep);
    thumb.setAttribute('transform', `translate(402, 286) rotate(${(-12 * rotP).toFixed(1)}) scale(${(0.6 + 0.4 * ep).toFixed(3)})`);
  }
  if (star) {
    star.style.opacity = String(ep);
    star.setAttribute('transform', `translate(508, 264) rotate(${(16 * rotP).toFixed(1)}) scale(${(0.6 + 0.4 * ep).toFixed(3)})`);
  }

  const angleBadge = document.getElementById('s3AngleBadge');
  if (angleBadge) {
    angleBadge.style.opacity = String(rotP);
  }
}

function scrubStage4(p: number): void {
  const dim = document.getElementById('s4DimOverlay');
  const ring = document.getElementById('s4SpotRing');
  const sp = subProgress(p, 0.06, 0.46);
  if (dim) {
    dim.setAttribute('opacity', (0.7 * sp).toFixed(3));
  }
  if (ring) {
    ring.style.opacity = String(sp);
  }

  const mosaicClip = document.getElementById('s4MosaicClipRect');
  const mp = subProgress(p, 0.42, 0.82);
  if (mosaicClip) {
    mosaicClip.setAttribute('width', String(Math.round(234 * mp)));
  }

  const badge = document.getElementById('s4PrivacyBadge');
  if (badge) {
    badge.style.opacity = String(subProgress(p, 0.68, 0.88));
  }
}

function scrubStage5(p: number): void {
  if (!pinnedPaper) {
    const autoPaper: PaperDemo = p < 0.36 ? 'grid' : p < 0.7 ? 'dot' : 'blank';
    applyPaperVisual(autoPaper);
  }

  const tri = document.getElementById('s5TrianglePath');
  const sketch = document.getElementById('s5SketchGroup');
  const sp = subProgress(p, 0.06, 0.45);
  if (sketch) sketch.style.opacity = String(Math.max(0.25, sp));
  if (tri) tri.setAttribute('stroke-dashoffset', String(Math.round((1 - sp) * 100)));

  const formula = document.getElementById('s5FormulaGroup');
  if (formula) {
    formula.style.opacity = String(subProgress(p, 0.36, 0.64));
  }

  const hl = document.getElementById('s5HighlighterBar');
  if (hl) {
    const hp = subProgress(p, 0.54, 0.86);
    hl.setAttribute('width', String(Math.round(234 * hp)));
  }
}

function updateAllScenesOnScroll(): void {
  const docEl = document.documentElement;
  const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
  const scrollRatio = clamp01(window.scrollY / maxScroll);
  docEl.style.setProperty('--scroll-ratio', scrollRatio.toFixed(4));

  const reduced = prefersReducedMotion();
  document.body.classList.toggle('reduced-motion', reduced);

  const steps = Array.from(document.querySelectorAll<HTMLElement>('.story-step'));
  const vh = window.innerHeight || 800;
  let closestStage = activeStage;
  let minCenterDist = Infinity;

  const progresses: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };

  steps.forEach((step) => {
    const stageNum = Number(step.dataset.stage || 1);
    const rect = step.getBoundingClientRect();
    const center = rect.top + rect.height / 2;
    const dist = Math.abs(center - vh * 0.5);
    if (dist < minCenterDist) {
      minCenterDist = dist;
      closestStage = stageNum;
    }

    if (reduced) {
      progresses[stageNum] = 1;
    } else {
      // Progress reaches 0 when step top enters 82% viewport, and 1 when step center passes 34% viewport
      const raw = (vh * 0.82 - rect.top) / Math.max(240, rect.height * 0.68);
      progresses[stageNum] = clamp01(raw);
    }
  });

  // Check if user is inside #features region for Theater Mode on Stage 4
  const step4 = document.querySelector<HTMLElement>('.story-step[data-stage="4"]');
  let isTheater = false;
  if (step4) {
    const r4 = step4.getBoundingClientRect();
    isTheater = r4.top < vh * 0.62 && r4.bottom > vh * 0.36;
  }
  document.body.classList.toggle('is-theater', isTheater);

  activeStage = closestStage;
  steps.forEach((step) => {
    step.classList.toggle('is-active', Number(step.dataset.stage) === activeStage);
  });

  const isMobile = window.matchMedia('(max-width: 959px)').matches;
  document.querySelectorAll<HTMLElement>('.stage-scene').forEach((scene) => {
    const num = Number(scene.dataset.scene);
    scene.classList.toggle('is-active', isMobile || num === activeStage);
  });

  document.querySelectorAll<HTMLElement>('.stage-dot').forEach((dot) => {
    dot.classList.toggle('is-active', Number(dot.dataset.dot) === activeStage);
  });

  scrubStage1(progresses[1]);
  scrubStage2(progresses[2]);
  scrubStage3(progresses[3]);
  scrubStage4(progresses[4]);
  scrubStage5(progresses[5]);
}

function bindControls(): void {
  const heroRealShot = document.getElementById('heroRealShot') as HTMLImageElement | null;
  const heroShotPicture = document.getElementById('heroShotPicture');
  const heroFallbackSvg = document.getElementById('heroFallbackSvg');
  heroRealShot?.addEventListener('error', () => {
    heroShotPicture?.classList.add('is-hidden');
    heroFallbackSvg?.classList.remove('is-hidden');
  });

  const localeSelect = document.getElementById('introLocaleSelect') as HTMLSelectElement | null;
  localeSelect?.addEventListener('change', () => {
    currentLocale = localeSelect.value as Locale;
    saveLocale(currentLocale);
    renderIntroApp();
  });

  const motionBtn = document.getElementById('btnToggleMotion') as HTMLButtonElement | null;
  motionBtn?.addEventListener('click', () => {
    manualReducedMotion = !manualReducedMotion;
    renderIntroApp();
  });

  document.querySelectorAll<HTMLButtonElement>('[data-brush]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pinnedBrush = (btn.dataset.brush as BrushDemo) || 'pencil';
      applyBrushVisual(pinnedBrush);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-paper]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pinnedPaper = (btn.dataset.paper as PaperDemo) || 'grid';
      applyPaperVisual(pinnedPaper);
    });
  });
}

let rafPending = false;
function scheduleScrollUpdate(): void {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => {
    rafPending = false;
    updateAllScenesOnScroll();
  });
}

window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
window.addEventListener('resize', () => {
  syncResponsiveScenePlacement();
  scheduleScrollUpdate();
});

renderIntroApp();
