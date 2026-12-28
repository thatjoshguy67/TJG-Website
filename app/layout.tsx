import WebMCP from './components/WebMCP';
import {
  ACCENT_COLORS, ACCENT_DARK_BACKGROUNDS, ACCENT_DARK_CONTAINER_BACKGROUNDS,
  ACCENT_LIGHT_BACKGROUNDS, ACCENT_LIGHT_CONTAINER_BACKGROUNDS, LEGACY_ACCENTS, type AccentColor,
} from '../lib/themeColors';
import { ThemeProvider } from './components/ThemeProvider';
import { BlogFlagProvider } from './components/BlogFlagProvider';
import { getBlogEnabled } from '../lib/getBlogFlag';
import { getCornerSmoothingEnabled } from '../lib/getCornerSmoothingFlag';
import { getFmpSeparatedViewEnabled } from '../lib/getFmpSeparatedViewFlag';
import { customAccentColorEnabled } from '../flags';
import { resolveBooleanFlag } from '../lib/resolveBooleanFlag';
import { getSeslRedesignEnabled } from '../lib/getSeslRedesignFlag';
import { getCompactMobileNavEnabled } from '../lib/getCompactMobileNavFlag';
import { getOneUiSansFlexEnabled, getOneUiSansFlexEffectsEnabled } from '../lib/getOneUiSansFlexFlag';
import './globals.css';
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import ProgressiveBlur from './components/ProgressiveBlur';
import DiscordPopup from './components/DiscordPopup';
import Navigation from './components/Navigation';
import type { Metadata, Viewport } from 'next';
import { getSiteContext } from '../lib/siteEdition';
import { after } from 'next/server';
import { flexFaces, revision } from '../lib/flexFonts';
import { Google_Sans_Code } from 'next/font/google';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

// Generate both schemes from the same palette as Settings and Playground.
// Selecting the accent in the head applies all surfaces before hydration.
const paletteStyles = (Object.keys(ACCENT_COLORS) as AccentColor[]).map(key =>
  `html[data-accent="${key}"] {
    --accent: ${ACCENT_COLORS[key]};
    --light-background: ${ACCENT_LIGHT_BACKGROUNDS[key]};
    --light-container-background: ${ACCENT_LIGHT_CONTAINER_BACKGROUNDS[key]};
    --dark-background: ${ACCENT_DARK_BACKGROUNDS[key]};
    --dark-container-background: ${ACCENT_DARK_CONTAINER_BACKGROUNDS[key]};
  }`
).join('');

const googleSansCode = Google_Sans_Code({
  preload: false,
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  adjustFontFallback: false,
  fallback: ['monospace'],
  variable: '--font-mono',
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteContext();
  const siteUrl = site.canonicalOrigin;
  const isCollege = site.edition === 'college';
  const favicon = site.environment === 'production' ? '/favicon.ico' : `/favicon-${site.environment}.ico`;
  const title = isCollege ? 'College Portfolio | That Josh Guy' : 'That Josh Guy';
  const description = isCollege
    ? 'Josh Skinner’s college portfolio, featuring game development projects, process work, and development blogs.'
    : 'Designer, tech journalist, and Samsung/Android creator — explore my work, articles, and design projects.';

  return {
    metadataBase: new URL(site.origin),
    robots: !site.indexable ? { index: false, follow: true } : undefined,
    title,
    description,
    keywords: 'Josh Skinner, That Josh Guy, UI/UX Designer, Graphic Designer, Web Developer, Writer, Portfolio, Freelance, Creative',
    authors: [{ name: 'Josh Skinner' }],
    openGraph: {
      type: 'website',
      url: siteUrl,
      title,
      description,
      images: [
        {
          url: '/images/preview.png',
          width: 1200,
          height: 630,
          alt: 'That Josh Guy Portfolio Preview'
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      site: '@thatjoshguy',
      creator: '@thatjoshguy',
      title,
      description,
      images: ['/images/preview.png']
    },
    icons: {
      icon: favicon
    }
  };
}

// Bound the cost of a cold revision lookup. Allow Next to finish filling
// its shared fetch cache even when we already sent the bundled faces.
async function getFlexAssets() {
  if (!await getOneUiSansFlexEnabled()) return null;
  const pending = revision();
  const ref = await Promise.race([pending, new Promise<null>(resolve => setTimeout(resolve, 50))]);
  if (!ref) after(async () => { await pending; });
  return flexFaces(ref);
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [blogEnabledValue, cornerSmoothingEnabledValue, fmpSeparatedViewEnabledValue, site,
    seslRedesignValue, compactMobileNav, flexAssets, effectsEnabled, customAccentEnabled] = await Promise.all([
    getBlogEnabled(), getCornerSmoothingEnabled(), getFmpSeparatedViewEnabled(), getSiteContext(),
    getSeslRedesignEnabled(), getCompactMobileNavEnabled(), getFlexAssets(), getOneUiSansFlexEffectsEnabled(),
    resolveBooleanFlag(customAccentColorEnabled),
  ]);
  const oneUiSansFlex = Boolean(flexAssets);
  const customAccentAvailable = seslRedesignValue && customAccentEnabled;
  const flexEffects = oneUiSansFlex && effectsEnabled;
  
  return (
    <html lang="en" className={googleSansCode.variable} data-site-edition={site.edition} data-site-environment={site.environment} data-scroll-behavior="smooth"
      data-sesl-redesign={seslRedesignValue ? "true" : undefined}
      data-one-ui-sans-flex={oneUiSansFlex ? "true" : undefined}
      data-flex-effects={flexEffects || undefined}
      suppressHydrationWarning>
      <head>
        <style>{paletteStyles}</style>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var viewportWidth = window.innerWidth;
                var viewportHeight = window.innerHeight;
                var frame = 0;
                var hasCoarsePointer = window.matchMedia('(pointer: coarse)');

                function lockHeroViewportHeight() {
                  viewportWidth = window.innerWidth;
                  viewportHeight = window.innerHeight;
                  document.documentElement.style.setProperty(
                    '--hero-viewport-height',
                    viewportHeight + 'px'
                  );
                }

                function scheduleHeroViewportLock() {
                  cancelAnimationFrame(frame);
                  frame = requestAnimationFrame(lockHeroViewportHeight);
                }

                lockHeroViewportHeight();

                window.addEventListener('resize', function() {
                  var widthChanged = window.innerWidth !== viewportWidth;
                  var heightChanged = window.innerHeight !== viewportHeight;

                  if (!widthChanged && (!heightChanged || hasCoarsePointer.matches)) return;
                  scheduleHeroViewportLock();
                }, { passive: true });

                window.addEventListener('orientationchange', scheduleHeroViewportLock, { passive: true });
              })();
            `,
          }}
        />
        {/* Warm the small local face first. Browsers can otherwise show a
            system font until the larger variable face finishes loading. */}
        <link
          rel="preload"
          href="/fonts/oneuisans-subset.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
          fetchPriority="high"
        />
        {flexAssets && <style>{flexAssets.css}</style>}
        {flexAssets && (
          <link rel="preload" href={flexAssets.preload} as="font" type="font/woff2" crossOrigin="anonymous" />
        )}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  var currentTheme = theme === 'light' || theme === 'dark'
                    ? theme
                    : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
                  document.documentElement.dataset.theme = currentTheme;
                  var backgrounds = currentTheme === 'dark'
                    ? ${JSON.stringify(ACCENT_DARK_BACKGROUNDS)}
                    : ${JSON.stringify(ACCENT_LIGHT_BACKGROUNDS)};
                  var accentColor = localStorage.getItem('accentColor') || 'blue';
                  var legacy = ${JSON.stringify(LEGACY_ACCENTS)};
                  if (Object.prototype.hasOwnProperty.call(legacy, accentColor)) accentColor = legacy[accentColor];
                  if (!Object.prototype.hasOwnProperty.call(backgrounds, accentColor)) accentColor = 'blue';
                  document.documentElement.dataset.accent = accentColor;
                  var custom = ${customAccentAvailable ? "localStorage.getItem('customAccent')" : 'null'};
                  if (custom && /^#[0-9a-f]{6}$/i.test(custom)) {
                    document.documentElement.style.setProperty('--custom-accent', custom);
                  }
                  // React hoists a second meta if its server-rendered content
                  // changes before hydration. The bootstrap owns this tag.
                  var themeColorMeta = document.createElement('meta');
                  themeColorMeta.name = 'theme-color';
                  themeColorMeta.content = backgrounds[accentColor];
                  document.head.appendChild(themeColorMeta);
                  // Samsung Internet draws scrolled content behind its own status-bar scrim.
                  if (/SamsungBrowser/.test(navigator.userAgent)) {
                    document.documentElement.dataset.browser = 'samsung';
                  } else if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
                    document.documentElement.dataset.browser = 'ios';
                  }
                  var progressiveBlur = localStorage.getItem('progressiveBlur');
                  if (progressiveBlur) {
                    document.documentElement.dataset.progressiveBlur = progressiveBlur;
                  } else {
                    document.documentElement.dataset.progressiveBlur = 'true';
                  }
                  document.documentElement.dataset.buttonShapes = localStorage.getItem('buttonShapes') === 'true' ? 'true' : 'false';
                  var csAvailable = ${cornerSmoothingEnabledValue ? 'true' : 'false'};
                  var csLisseSupported = 'ResizeObserver' in window && window.CSS && CSS.supports && CSS.supports('clip-path', 'path("M 0 0 L 1 0 L 1 1 Z")');
                  var csSaved = localStorage.getItem('cornerSmoothing');
                  var csEnabled = csAvailable && csLisseSupported && (csSaved === null ? true : csSaved === 'true');
                  document.documentElement.dataset.cornerSmoothing = csEnabled ? 'true' : 'false';
                } catch (e) {}
              })();
            `
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <WebMCP />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var storedNavState = sessionStorage.getItem('sidebar-collapsed');
                  document.body.classList.toggle(
                    'nav-collapsed',
                    !!document.documentElement.dataset.seslRedesign || storedNavState !== 'false'
                  );
                } catch (e) {
                  document.body.classList.add('nav-collapsed');
                }
              })();
            `,
          }}
        />
        <ThemeProvider customAccentAvailable={customAccentAvailable} cornerSmoothingAvailable={cornerSmoothingEnabledValue} fmpSeparatedViewAvailable={fmpSeparatedViewEnabledValue} seslRedesign={seslRedesignValue} flexFont={oneUiSansFlex} flexEffects={flexEffects}>
          <BlogFlagProvider blogEnabled={blogEnabledValue}>
            <a className="skip-link" href="#main-content" data-no-smooth-corners="">Skip to main content</a>
            <ProgressiveBlur />
            <ProgressiveBlur position="bottom" />
            <Navigation compactMobileNav={seslRedesignValue && compactMobileNav} />
            <main className="site-main" id="main-content" tabIndex={-1}>
              {children}
            </main>
            {!seslRedesignValue && site.edition !== 'college' && <DiscordPopup />}
          </BlogFlagProvider>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
