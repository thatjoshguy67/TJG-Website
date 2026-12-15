"use client";
import { ACCENT_COLORS, ACCENT_DARK_BACKGROUNDS, ACCENT_LIGHT_BACKGROUNDS, LEGACY_ACCENTS, type AccentColor } from '../../lib/themeColors';
import { localPreferences } from '../../lib/browserStorage';

import React, { Suspense, createContext, lazy, useContext, useEffect, useState } from 'react';
import { supportsLisseSmoothCorners } from '../utils/cornerSmoothingSupport';

import { defaultQuality, useBlurQuality } from './useBlurQuality';
import { HoverHints } from './ui/Hints';
import PressFeedback from './ui/PressFeedback';
import FlexTypography from './FlexTypography';
const LazyCornerSmoothingManager = lazy(
  () => import('./CornerSmoothingManager').then((module) => ({
    default: module.CornerSmoothingManager,
  })),
);

type Theme = 'light' | 'dark' | 'auto';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  accentColor: AccentColor;
  setAccentColor: (color: AccentColor) => void;
  blurEnabled: boolean;
  blurQuality: ReturnType<typeof useBlurQuality>;
  setBlurEnabled: (enabled: boolean) => void;
  buttonShapes: boolean;
  setButtonShapes: (enabled: boolean) => void;
  cornerSmoothing: boolean;
  setCornerSmoothing: (enabled: boolean) => void;
  cornerSmoothingSupported: boolean;
  cornerSmoothingAvailable: boolean;
  fmpSeparatedViewAvailable: boolean;
  seslRedesign: boolean;
  flexFont: boolean;
  flexEffects: boolean;
  hydrated: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'auto',
  setTheme: () => {},
  accentColor: 'blue',
  setAccentColor: () => {},
  blurEnabled: true,
  blurQuality: { quality: defaultQuality, save: () => {} },
  setBlurEnabled: () => {},
  buttonShapes: false,
  setButtonShapes: () => {},
  cornerSmoothing: false,
  setCornerSmoothing: () => {},
  cornerSmoothingSupported: false,
  cornerSmoothingAvailable: false,
  fmpSeparatedViewAvailable: false,
  seslRedesign: false,
  flexFont: false,
  flexEffects: false,
  hydrated: false,
});

const getCornerSmoothingSupported = (): boolean => {
  return supportsLisseSmoothCorners();
};

const getInitialAccentColor = (): AccentColor => {
  if (typeof window !== 'undefined') {
    const saved = localPreferences.getItem('accentColor') as AccentColor;
    if (saved && Object.hasOwn(ACCENT_COLORS, saved)) return saved;
    // Migrate old color values to new ones
    if (saved && Object.hasOwn(LEGACY_ACCENTS, saved)) {
      const newColor = LEGACY_ACCENTS[saved];
      localPreferences.setItem('accentColor', newColor);
      return newColor;
    }
  }
  return 'blue';
};

function updateThemeColorMeta(resolvedTheme: 'dark' | 'light', accent: AccentColor) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    // Storage can be blocked before the bootstrap creates the tag.
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = resolvedTheme === 'dark'
    ? ACCENT_DARK_BACKGROUNDS[accent]
    : ACCENT_LIGHT_BACKGROUNDS[accent];
}

interface ThemeProviderProps {
  children: React.ReactNode;
  cornerSmoothingAvailable?: boolean;
  fmpSeparatedViewAvailable?: boolean;
  seslRedesign?: boolean;
  flexFont?: boolean;
  flexEffects?: boolean;
}

export function ThemeProvider({ children, cornerSmoothingAvailable = false, fmpSeparatedViewAvailable = false, seslRedesign = false, flexFont = false, flexEffects = false }: ThemeProviderProps) {
  // Keep the server render and the first client render identical. Stored
  // preferences are applied after hydration; the head script handles the
  // pre-hydration visual theme without changing React's element tree.
  const [theme, setTheme] = useState<Theme>('auto');
  const [accentColor, setAccentColorState] = useState<AccentColor>('blue');
  const [blurEnabled, setBlurEnabledState] = useState(true);
  const blurQuality = useBlurQuality(seslRedesign && blurEnabled);
  const [buttonShapes, setButtonShapesState] = useState(false);
  const [cornerSmoothing, setCornerSmoothingState] = useState(false);
  const [cornerSmoothingSupported, setCornerSmoothingSupported] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const storedTheme = localPreferences.getItem('theme');
    const initialTheme: Theme = storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'auto'
      ? storedTheme
      : 'auto';
    const initialAccent = getInitialAccentColor();
    const storedBlur = localPreferences.getItem('progressiveBlur');
    const initialBlur = storedBlur === null ? true : storedBlur === 'true';
    const smoothingSupported = getCornerSmoothingSupported();
    const storedSmoothing = localPreferences.getItem('cornerSmoothing');
    const initialSmoothing = cornerSmoothingAvailable
      && smoothingSupported
      && (storedSmoothing === null ? true : storedSmoothing === 'true');
    const resolvedTheme = initialTheme === 'auto'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : initialTheme;

    setTheme(initialTheme);
    setAccentColorState(initialAccent);
    setBlurEnabledState(initialBlur);
    setButtonShapesState(localPreferences.getItem('buttonShapes') === 'true');
    setCornerSmoothingSupported(smoothingSupported);
    setCornerSmoothingState(initialSmoothing);

    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.progressiveBlur = initialBlur.toString();
    document.documentElement.dataset.cornerSmoothing = initialSmoothing.toString();
    document.documentElement.dataset.accent = initialAccent;
    updateThemeColorMeta(resolvedTheme, initialAccent);
    setHydrated(true);
  }, [cornerSmoothingAvailable]);

  useEffect(() => {
    if (!hydrated) return;
    localPreferences.setItem('theme', theme);
    document.documentElement.dataset.accent = accentColor;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const resolved = theme === 'auto' ? (media.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
      updateThemeColorMeta(resolved, accentColor);
    };
    applyTheme();
    if (theme !== 'auto') return;
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [accentColor, hydrated, theme]);

  useEffect(() => {
    if (!hydrated) return;

    localPreferences.setItem('progressiveBlur', blurEnabled.toString());
    document.documentElement.dataset.progressiveBlur = blurEnabled.toString();
  }, [blurEnabled, hydrated]);

  useEffect(() => {
    if (!hydrated) return;

    document.documentElement.dataset.cornerSmoothing = (cornerSmoothingAvailable && cornerSmoothing).toString();
  }, [cornerSmoothing, cornerSmoothingAvailable, hydrated]);

  const setAccentColor = (color: AccentColor) => {
    setAccentColorState(color);
    document.documentElement.dataset.accent = color;
    localPreferences.setItem('accentColor', color);
  };

  const setBlurEnabled = (enabled: boolean) => {
    setBlurEnabledState(enabled);
    document.documentElement.dataset.progressiveBlur = enabled.toString();
    localPreferences.setItem('progressiveBlur', enabled.toString());
  };

  const setButtonShapes = (enabled: boolean) => {
    setButtonShapesState(enabled);
    document.documentElement.dataset.buttonShapes = String(enabled);
    localPreferences.setItem('buttonShapes', String(enabled));
  };

  const setCornerSmoothing = (enabled: boolean) => {
    if (!cornerSmoothingAvailable || !cornerSmoothingSupported) return;
    setCornerSmoothingState(enabled);
    document.documentElement.dataset.cornerSmoothing = enabled.toString();
    localPreferences.setItem('cornerSmoothing', enabled.toString());
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, accentColor, setAccentColor, blurEnabled, setBlurEnabled, blurQuality, buttonShapes, setButtonShapes, cornerSmoothing, setCornerSmoothing, cornerSmoothingSupported, cornerSmoothingAvailable, fmpSeparatedViewAvailable, seslRedesign, flexFont, flexEffects, hydrated }}>
      {children}
      {flexEffects && <FlexTypography />}
      {(seslRedesign || flexEffects) && <PressFeedback sesl={seslRedesign} flexEffects={flexEffects} />}
      {seslRedesign && <HoverHints />}
      {hydrated && cornerSmoothingAvailable && cornerSmoothing
        ? (
          <Suspense fallback={null}>
            <LazyCornerSmoothingManager enabled />
          </Suspense>
        )
        : null}
    </ThemeContext.Provider>
  );
}

/** Whether the SESL redesign flag is on for this request. */
export const useSesl = () => useTheme().seslRedesign;

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
