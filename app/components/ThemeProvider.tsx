"use client";
import { accentRoles, isAccentHex, ACCENT_COLORS, ACCENT_DARK_BACKGROUNDS, ACCENT_LIGHT_BACKGROUNDS, LEGACY_ACCENTS, type AccentColor } from '../../lib/themeColors';
import { localPreferences } from '../../lib/browserStorage';

import React, { Suspense, createContext, lazy, useCallback, useMemo, useContext, useEffect, useState } from 'react';
import { supportsLisseSmoothCorners } from '../utils/cornerSmoothingSupport';

import { defaultQuality, useBlurQuality } from './useBlurQuality';
import { HoverHints } from './ui/Hints';
import IconMotion from './ui/IconMotion';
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
  customAccentAvailable: boolean;
  customAccent: string | null;
  setCustomAccent: (color: string) => void;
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

const SeslContext = createContext(false);
const FlexEffectsContext = createContext(false);
const ThemeContext = createContext<ThemeContextType>({
  theme: 'auto',
  setTheme: () => {},
  customAccentAvailable: false,
  customAccent: null, setCustomAccent: () => {},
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
  customAccentAvailable?: boolean;
  cornerSmoothingAvailable?: boolean;
  fmpSeparatedViewAvailable?: boolean;
  seslRedesign?: boolean;
  flexFont?: boolean;
  flexEffects?: boolean;
}

export function ThemeProvider({ children, customAccentAvailable = false, cornerSmoothingAvailable = false, fmpSeparatedViewAvailable = false, seslRedesign = false, flexFont = false, flexEffects = false }: ThemeProviderProps) {
  // Keep the server render and the first client render identical. Stored
  // preferences are applied after hydration; the head script handles the
  // pre-hydration visual theme without changing React's element tree.
  const [theme, setTheme] = useState<Theme>('auto');
  const [customAccent, setCustomAccentState] = useState<string | null>(null);
  const [accentColor, setAccentColorState] = useState<AccentColor>('blue');
  const [blurEnabled, setBlurEnabledState] = useState(true);
  const blurQuality = useBlurQuality(seslRedesign && blurEnabled);
  const [buttonShapes, setButtonShapesState] = useState(false);
  const [cornerSmoothing, setCornerSmoothingState] = useState(false);
  const [cornerSmoothingSupported, setCornerSmoothingSupported] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // WebKit may defer activating a preloaded fallback while a unicode-range
    // face is pending. Make the local face available to every Flex text run.
    if (flexFont) void document.fonts.load('400 16px "One UI Sans"').catch(() => {});
  }, [flexFont]);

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
    const custom = customAccentAvailable ? localPreferences.getItem('customAccent') : null;
    setCustomAccentState(isAccentHex(custom) ? custom : null);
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
  }, [cornerSmoothingAvailable, customAccentAvailable]);

  useEffect(() => {
    if (!hydrated) return;
    localPreferences.setItem('theme', theme);
    document.documentElement.dataset.accent = accentColor;

    const style = document.documentElement.style;
    const roles = customAccent && accentRoles(customAccent);
    style.setProperty('--custom-accent', customAccent);
    style.setProperty('--custom-primary', roles ? roles.primary : null);
    style.setProperty('--custom-control', roles ? roles.control : null);
    style.setProperty('--custom-link-light', roles ? roles.light : null);
    style.setProperty('--custom-link-dark', roles ? roles.dark : null);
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
  }, [accentColor, customAccent, hydrated, theme]);

  useEffect(() => {
    if (!hydrated) return;

    localPreferences.setItem('progressiveBlur', blurEnabled.toString());
    document.documentElement.dataset.progressiveBlur = blurEnabled.toString();
  }, [blurEnabled, hydrated]);

  useEffect(() => {
    if (!hydrated) return;

    document.documentElement.dataset.cornerSmoothing = (cornerSmoothingAvailable && cornerSmoothing).toString();
  }, [cornerSmoothing, cornerSmoothingAvailable, hydrated]);

  const setAccentColor = useCallback((color: AccentColor) => {
    setCustomAccentState(null);
    localPreferences.removeItem('customAccent');
    setAccentColorState(color);
    document.documentElement.dataset.accent = color;
    localPreferences.setItem('accentColor', color);
  }, []);

  const setCustomAccent = useCallback((hex: string) => {
    if (!customAccentAvailable || !isAccentHex(hex)) return;
    // Use the neutral canvas behind custom accents.
    setAccentColorState('blue');
    setCustomAccentState(hex);
    localPreferences.setItem('accentColor', 'blue');
    localPreferences.setItem('customAccent', hex);
  }, [customAccentAvailable]);

  const setBlurEnabled = useCallback((enabled: boolean) => {
    setBlurEnabledState(enabled);
    document.documentElement.dataset.progressiveBlur = enabled.toString();
    localPreferences.setItem('progressiveBlur', enabled.toString());
  }, []);

  const setButtonShapes = useCallback((enabled: boolean) => {
    setButtonShapesState(enabled);
    document.documentElement.dataset.buttonShapes = String(enabled);
    localPreferences.setItem('buttonShapes', String(enabled));
  }, []);

  const setCornerSmoothing = useCallback((enabled: boolean) => {
    if (!cornerSmoothingAvailable || !cornerSmoothingSupported) return;
    setCornerSmoothingState(enabled);
    document.documentElement.dataset.cornerSmoothing = enabled.toString();
    localPreferences.setItem('cornerSmoothing', enabled.toString());
  }, [cornerSmoothingAvailable, cornerSmoothingSupported]);

  const preferences = useMemo(() => ({
    theme, setTheme, accentColor, setAccentColor, customAccentAvailable, customAccent, setCustomAccent,
    blurEnabled, setBlurEnabled, blurQuality, buttonShapes, setButtonShapes, cornerSmoothing, setCornerSmoothing,
    cornerSmoothingSupported, cornerSmoothingAvailable, fmpSeparatedViewAvailable, seslRedesign, flexFont, flexEffects, hydrated,
  }), [
    theme, accentColor, setAccentColor, customAccentAvailable, customAccent, setCustomAccent,
    blurEnabled, setBlurEnabled, blurQuality, buttonShapes, setButtonShapes, cornerSmoothing, setCornerSmoothing,
    cornerSmoothingSupported, cornerSmoothingAvailable, fmpSeparatedViewAvailable, seslRedesign, flexFont, flexEffects, hydrated,
  ]);

  return (
    <SeslContext.Provider value={seslRedesign}>
      <FlexEffectsContext.Provider value={flexEffects}>
        <ThemeContext.Provider value={preferences}>
          {children}
          {flexEffects && <FlexTypography />}
          <IconMotion />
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
      </FlexEffectsContext.Provider>
    </SeslContext.Provider>
  );
}

/** Whether the SESL redesign flag is on for this request. */
export const useSesl = () => useContext(SeslContext);
export const useFlexEffects = () => useContext(FlexEffectsContext);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
