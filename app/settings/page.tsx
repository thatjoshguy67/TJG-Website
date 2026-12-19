"use client";
import { CategoryHeader, ItemGroup, ItemSection, NavigationRow, SwitchRow, ChoiceRow } from '../components/ui/Rows';
import PageTransition from '../components/ui/PageTransition';
import GoToTop from '../components/ui/GoToTop';

import { localPreferences } from '../../lib/browserStorage';
import { getSettingsReturnPath, rememberSettingsReturnPath } from '../../lib/settingsNavigation';

import { useTheme } from '../components/ThemeProvider';
import { ACCENT_COLORS, type AccentColor } from '../../lib/themeColors';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Home, Education, Labs, SecurityOutline, Selected } from '@thatjoshguy/oneui-icons';
import { LoadingDots } from '../components/LoadingAnim';
import TopAppBar from '../components/TopAppBar';
import BlurPreference from '../components/BlurPreference';
import ThemeChoices from '../components/ThemeChoices';
import { ReadingPreferenceRows } from '../blog/ReadingPreferenceControls';
import { useReadingPreferences } from '../blog/useReadingPreferences';
import { READING_LAYOUT_CHOICES } from '../blog/readingPreferenceDefinitions';


type DeveloperSiteLink = {
  label: string;
  href: string;
  icon: typeof Home;
  badge?: typeof Labs;
};

const DEVELOPER_SITE_GROUPS: Record<'sites' | 'admin', DeveloperSiteLink[]> = {
  sites: [
    { label: 'Main site', href: 'https://tjg.gg', icon: Home },
    { label: 'College site', href: 'https://college.tjg.gg', icon: Education },
    { label: 'Beta site', href: 'https://beta.tjg.gg', icon: Labs },
    { label: 'College beta site', href: 'https://college.beta.tjg.gg', icon: Education, badge: Labs },
  ],
  admin: [{ label: 'Admin site', href: 'https://admin.tjg.gg', icon: SecurityOutline }],
};

function SiteLinkGroup({ links, currentHostname }: { links: DeveloperSiteLink[]; currentHostname: string }) {
  return (
    <>
      <CategoryHeader />
      <ItemGroup>
        {links.map(({ label, href, icon: Icon, badge: Badge }) => {
          const hostname = new URL(href).hostname;
          const isCurrentSite = currentHostname === hostname;
          return (
            <NavigationRow key={href} href={href} aria-current={isCurrentSite ? 'true' : undefined} label={<>{label}</>} description={<>{hostname}</>} leading={<div className="list-item-icon" style={{ flexShrink: 0 }} aria-hidden="true">
                <Icon size={24} color="currentColor" />
                {Badge && (
                  <Badge size={14} color="currentColor" style={{
                    position: 'absolute', right: -5, bottom: -5,
                    background: 'var(--container-background)', borderRadius: 4,
                    padding: 2, boxSizing: 'content-box',
                  }} />
                )}
              </div>} trailing={isCurrentSite ? <Selected size={24} color="var(--sesl-sys-primary-bright)" aria-label="Current site" /> : undefined} />
          );
        })}
      </ItemGroup>
    </>
  );
}


function SettingsContent() {
  const { seslRedesign, buttonShapes, setButtonShapes, theme, setTheme, accentColor, setAccentColor, cornerSmoothing, setCornerSmoothing, cornerSmoothingSupported, cornerSmoothingAvailable } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [currentHostname, setCurrentHostname] = useState('');
  const [devOptionsEnabled, setDevOptionsEnabled] = useState(false);
  const { preferences, setPreferences } = useReadingPreferences();
  const searchParams = useSearchParams();
  const from = searchParams.get('from');
  const [backHref, setBackHref] = useState('/');
  useEffect(() => {
    const returnPath = getSettingsReturnPath(from);
    rememberSettingsReturnPath(returnPath);
    setBackHref(returnPath);
  }, [from]);
  useEffect(() => {
    setMounted(true);
    setCurrentHostname(window.location.hostname);
  }, []);

  useEffect(() => {
    const checkDevOptions = () => {
      setDevOptionsEnabled(localPreferences.getItem('developer-options-enabled') === 'true');
    };
    checkDevOptions();
    window.addEventListener('developer-options-changed', checkDevOptions);
    return () => window.removeEventListener('developer-options-changed', checkDevOptions);
  }, []);

  const handleDevOptionsChange = (enabled: boolean) => {
    localPreferences.setItem('developer-options-enabled', String(enabled));
    setDevOptionsEnabled(enabled);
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
              <div className="accent-color-selection">
                {mounted && (Object.keys(ACCENT_COLORS) as AccentColor[]).map(key => (
                  <label key={key} className={accentColor === key ? 'selected' : ''}>
                    <input
                      type="radio"
                      name="accentColor"
                      value={key}
                      checked={accentColor === key}
                      onChange={() => setAccentColor(key)}
                    />
                    <div className="accent-color-swatch" style={{ backgroundColor: ACCENT_COLORS[key] }}>
                      {accentColor === key && <Selected size={24} color="var(--on-accent-swatch)" aria-hidden="true" />}
                    </div>
                    <span>{key[0].toUpperCase() + key.slice(1)}</span>
                  </label>
                ))}
              </div>
            </div>
            <ItemGroup>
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

            {devOptionsEnabled && blogSettings}

          </div>
          <div className="settings-column">
            {!devOptionsEnabled && blogSettings}
            {devOptionsEnabled && (
              <>
                <ItemSection title="Developer options">
                  <SwitchRow id="developer-options-toggle" checked={devOptionsEnabled} onChange={handleDevOptionsChange} label={<>Use developer options</>} />
                  <NavigationRow href="/settings/feature-flags" label={<>Feature Flags</>} description={<>Override server side feature flags</>} />
                  <NavigationRow href="/playground" label={<>Component Playground</>} description={<>Browse and test UI components</>} />
                </ItemSection>
              </>
            )}
            {devOptionsEnabled && <SiteLinkGroup links={DEVELOPER_SITE_GROUPS.sites} currentHostname={currentHostname} />}
            {devOptionsEnabled && <SiteLinkGroup links={DEVELOPER_SITE_GROUPS.admin} currentHostname={currentHostname} />}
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
