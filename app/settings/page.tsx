"use client";
import { CategoryHeader, ItemGroup, ItemSection, NavigationRow, SwitchRow, ChoiceRow } from '../components/ui/Rows';
import PageTransition from '../components/ui/PageTransition';
import GoToTop from '../components/ui/GoToTop';

import { localPreferences } from '../../lib/browserStorage';
import { getSettingsReturnPath, rememberSettingsReturnPath } from '../../lib/settingsNavigation';

import { useTheme } from '../components/ThemeProvider';
import { HorizontalRadioGroup } from '../components/ui/Preferences';
import ColorPickerPreference from '../components/ui/ColorPickerPreference';
import { ACCENT_COLORS, type AccentColor } from '../../lib/themeColors';
import { useEffect, useSyncExternalStore, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Home, Education, Labs, Open, SecurityOutline, Selected } from '@thatjoshguy/oneui-icons';
import { LoadingDots } from '../components/LoadingAnim';
import TopAppBar from '../components/TopAppBar';
import { OPEN_TRANSITION } from '../components/ui/transitionTypes';
import { ExpandableGroup } from '../components/ui/Controls';
import { Button } from '../components/ui/Button';
import SuggestionCard from '../components/ui/SuggestionCard';
import BlurPreference from '../components/BlurPreference';
import ThemeChoices from '../components/ThemeChoices';
import { ReadingPreferenceRows } from '../blog/ReadingPreferenceControls';
import { useReadingPreferences } from '../blog/useReadingPreferences';
import { READING_LAYOUT_CHOICES } from '../blog/readingPreferenceDefinitions';


type DeveloperSiteLink = {
  label: string;
  href: string;
  icon: typeof Home;
  motion: string;
  badge?: typeof Labs;
};

const DEVELOPER_SITE_GROUPS: Record<'sites' | 'admin', DeveloperSiteLink[]> = {
  sites: [
    { label: 'Main site', href: 'https://tjg.gg', icon: Home, motion: 'home' },
    { label: 'College site', href: 'https://college.tjg.gg', icon: Education, motion: 'tilt' },
    { label: 'Beta site', href: 'https://beta.tjg.gg', icon: Labs, motion: 'flask' },
    { label: 'College beta site', href: 'https://college.beta.tjg.gg', icon: Education, motion: 'tilt', badge: Labs },
  ],
  admin: [
    { label: 'Admin site', href: 'https://admin.tjg.gg', icon: SecurityOutline, motion: 'shield' },
    { label: 'Sanity Studio', href: 'https://studio.tjg.gg', icon: Open, motion: 'open' },
  ],
};

function SiteLinks({ currentHostname, expandable }: { currentHostname: string; expandable: boolean }) {
  const rows = (links: DeveloperSiteLink[]) => links.map(({ label, href, icon: Icon, motion, badge: Badge }) => {
    const hostname = new URL(href).hostname;
    const isCurrentSite = currentHostname === hostname;
    return (
      <NavigationRow key={href} href={href} aria-current={isCurrentSite ? 'true' : undefined}
        label={label} description={hostname}
        leading={
          <div className="list-item-icon" style={{ flexShrink: 0 }} aria-hidden="true">
            <Icon data-icon-motion={motion} size={24} color="currentColor" />
            {Badge && (
              <Badge size={14} color="currentColor" style={{
                position: 'absolute', right: -5, bottom: -5,
                background: 'var(--container-background)', borderRadius: 4,
                padding: 2, boxSizing: 'content-box',
              }} />
            )}
          </div>
        }
        trailing={isCurrentSite ? <Selected size={24} color="var(--sesl-sys-primary-bright)" aria-label="Current site" /> : undefined}
      />
    );
  });

  const { sites, admin } = DEVELOPER_SITE_GROUPS;
  if (!expandable) return <>
    <ItemSection>{rows(sites)}</ItemSection>
    <ItemSection>{rows(admin)}</ItemSection>
  </>;

  return <>
    <CategoryHeader />
    <ExpandableGroup label="Sites and tools">
      <ItemGroup>{rows(sites)}{rows(admin)}</ItemGroup>
    </ExpandableGroup>
  </>;
}

function subscribeDeveloperOptions(update: () => void) {
  window.addEventListener('developer-options-changed', update);
  return () => window.removeEventListener('developer-options-changed', update);
}

function SettingsContent() {
  const { hydrated: mounted, seslRedesign, blurEnabled, blurQuality, buttonShapes, setButtonShapes, theme, setTheme, accentColor, setAccentColor, customAccentAvailable, customAccent, setCustomAccent, cornerSmoothing, setCornerSmoothing, cornerSmoothingSupported, cornerSmoothingAvailable } = useTheme();
  const currentHostname = mounted ? window.location.hostname : '';
  const devOptionsEnabled = useSyncExternalStore(subscribeDeveloperOptions,
    () => localPreferences.getItem('developer-options-enabled') === 'true', () => false);
  const { preferences, setPreferences } = useReadingPreferences();
  const searchParams = useSearchParams();
  const from = searchParams.get('from');
  const backHref = mounted ? getSettingsReturnPath(from) : '/';
  useEffect(() => {
    if (mounted) rememberSettingsReturnPath(backHref);
  }, [backHref, mounted]);

  const handleDevOptionsChange = (enabled: boolean) => {
    localPreferences.setItem('developer-options-enabled', String(enabled));
    window.dispatchEvent(new Event('developer-options-changed'));
  };

  const blogSettings = (
    <>
      <ItemSection title="Blog">
        <ChoiceRow label="Reading layout" description="Text size, paragraph spacing, and image size" options={READING_LAYOUT_CHOICES}
          value={preferences.compact} onChange={compact => setPreferences(p => ({ ...p, compact }))} />
        <ReadingPreferenceRows preferences={preferences} setPreferences={setPreferences} />
      </ItemSection>
    </>
  );

  return (
    <>
      <div className="main-content">
        <TopAppBar
          title="Settings"
          backHref={backHref}
        />
        <div className="settings-layout">
          <div className="settings-column">
            <CategoryHeader>Theme</CategoryHeader>
            <div className="panel" style={{ padding: 'var(--padding-xll)' }}>
              {mounted && <ThemeChoices value={theme} onChange={setTheme} accent={accentColor} />}
            </div>

            <CategoryHeader>Accent color</CategoryHeader>
            <div className="panel accent-color-scroll">
              {mounted && <HorizontalRadioGroup label="Accent color" className="accent-color-selection" inputName="accentColor"
                options={Object.keys(ACCENT_COLORS) as AccentColor[]} value={customAccent ? null : accentColor}
                onChange={setAccentColor} render={(key, selected, input) => <>
                  <input type="radio" {...input} />
                  <div className="accent-color-swatch" style={{ backgroundColor: ACCENT_COLORS[key] }}>
                    {selected && <Selected size={24} color="var(--on-accent-swatch)" aria-hidden="true" />}
                  </div>
                  <span>{key[0].toUpperCase() + key.slice(1)}</span>
                </>} />}
            </div>
            <ItemGroup>
              {customAccentAvailable && <ColorPickerPreference value={customAccent} initial={ACCENT_COLORS[accentColor]} onChange={setCustomAccent} />}
              <BlurPreference />
              {seslRedesign && <SwitchRow id="button-shapes" label="Show button shapes"
                description="Highlight text buttons so they’re easier to spot."
                checked={buttonShapes} onChange={setButtonShapes} />}

              {cornerSmoothingAvailable && (
                <SwitchRow id="corner-smoothing-toggle" checked={cornerSmoothing} onChange={setCornerSmoothing} disabled={!cornerSmoothingSupported} label={<>Corner smoothing</>} description={<>{cornerSmoothingSupported
                          ? 'Smooth the corners of cards, buttons, and other rounded elements'
                          : 'Not supported on this browser'}</>} />
              )}

            </ItemGroup>

            {mounted && seslRedesign && blurEnabled && !blurQuality.quality.adaptive &&
              <SuggestionCard label="Reduce blur automatically when scrolling slows down"
                icon={<Labs size={24} />} dismissKey="adaptiveBlurSuggestionDismissed"
                action={<Button emphasis="low" onClick={() => blurQuality.save({ ...blurQuality.quality, adaptive: true })}>Enable</Button>} />}

            {devOptionsEnabled && blogSettings}

          </div>
          <div className="settings-column">
            {!devOptionsEnabled && blogSettings}
            {devOptionsEnabled && (
              <>
                <ItemSection title="Developer options">
                  <SwitchRow id="developer-options-toggle" checked={devOptionsEnabled} onChange={handleDevOptionsChange} label={<>Use developer options</>} />
                  <NavigationRow className="settings-flags-link" transitionTypes={[...OPEN_TRANSITION, 'sesl-flags']}
                    href="/settings/feature-flags" label={<>Feature Flags</>} description={<>Override server side feature flags</>} />
                  <NavigationRow href="/playground" label={<>Component Playground</>} description={<>Browse and test UI components</>} />
                </ItemSection>
                <SiteLinks currentHostname={currentHostname} expandable={seslRedesign} />
              </>
            )}
            <ItemSection>
              <NavigationRow href="/settings/about" label={<>About this site</>} />
            </ItemSection>
          </div>
        </div>
        </div>
    </>
  );
}

export default function Settings() {
  return (
    <PageTransition>
      <div className="page settings-page">
        <div className="page-body">
          <Suspense fallback={
            <div className="page-loading-spinner">
              <LoadingDots />
            </div>
          }>
            <SettingsContent />
          </Suspense>
        </div>
      </div>
      <GoToTop />
    </PageTransition>
  );
}
