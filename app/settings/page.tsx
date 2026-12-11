"use client";
import { CategoryHeader, ItemGroup, ItemSection, NavigationRow, SwitchRow, ChoiceRow } from '../components/ui/Rows';
import PageTransition from '../components/ui/PageTransition';

import { localPreferences } from '../../lib/browserStorage';
import { getSettingsReturnPath, rememberSettingsReturnPath } from '../../lib/settingsNavigation';

import { useTheme, ACCENT_COLORS, AccentColor } from '../components/ThemeProvider';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Home, Education, Labs, SecurityOutline, Selected } from '@thatjoshguy/oneui-icons';
import { LoadingDots } from '../components/LoadingAnim';
import TopAppBar from '../components/TopAppBar';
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
              </div>} trailing={isCurrentSite ? <Selected size={24} color="var(--sesl-sys-primary-high)" aria-label="Current site" /> : undefined} />
          );
        })}
      </ItemGroup>
    </>
  );
}


function SettingsContent() {
  const { theme, setTheme, accentColor, setAccentColor, blurEnabled, setBlurEnabled, cornerSmoothing, setCornerSmoothing, cornerSmoothingSupported, cornerSmoothingAvailable } = useTheme();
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
      <div className="main-content" style={{ animation: 'fadeInUp 0.4s cubic-bezier(0.2, 0.9, 0.3, 1) backwards' }}>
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
            <div
              className="panel accent-color-scroll"
              style={{
                marginBottom: '10px',
                padding: 'var(--padding-xll)',
                overflowX: 'auto',
                overflowY: 'hidden',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none'
              }}
            >
              <style jsx>{`
                .accent-color-scroll {
                  scrollbar-width: none;
                }
                .accent-color-scroll::-webkit-scrollbar {
                  display: none;
                  height: 0;
                  width: 0;
                }
              `}</style>
              <div className="accent-color-selection">
                {mounted && (
                  <>
                    <label className={accentColor === 'blue' ? 'selected' : ''}>
                      <input
                        type="radio"
                        name="accentColor"
                        value="blue"
                        checked={accentColor === 'blue'}
                        onChange={() => setAccentColor('blue')}
                      />
                      <div className="accent-color-swatch" style={{ backgroundColor: ACCENT_COLORS.blue }}>
                        {accentColor === 'blue' && (
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M22 6L11.2672 16.7381C10.9192 17.0873 10.35 17.0873 10.002 16.7381L3 9.73308" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span>Blue</span>
                    </label>
                    <label className={accentColor === 'coral' ? 'selected' : ''}>
                      <input
                        type="radio"
                        name="accentColor"
                        value="coral"
                        checked={accentColor === 'coral'}
                        onChange={() => setAccentColor('coral')}
                      />
                      <div className="accent-color-swatch" style={{ backgroundColor: ACCENT_COLORS.coral }}>
                        {accentColor === 'coral' && (
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M22 6L11.2672 16.7381C10.9192 17.0873 10.35 17.0873 10.002 16.7381L3 9.73308" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span>Coral</span>
                    </label>
                    <label className={accentColor === 'mint' ? 'selected' : ''}>
                      <input
                        type="radio"
                        name="accentColor"
                        value="mint"
                        checked={accentColor === 'mint'}
                        onChange={() => setAccentColor('mint')}
                      />
                      <div className="accent-color-swatch" style={{ backgroundColor: ACCENT_COLORS.mint }}>
                        {accentColor === 'mint' && (
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M22 6L11.2672 16.7381C10.9192 17.0873 10.35 17.0873 10.002 16.7381L3 9.73308" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span>Mint</span>
                    </label>
                    <label className={accentColor === 'lilac' ? 'selected' : ''}>
                      <input
                        type="radio"
                        name="accentColor"
                        value="lilac"
                        checked={accentColor === 'lilac'}
                        onChange={() => setAccentColor('lilac')}
                      />
                      <div className="accent-color-swatch" style={{ backgroundColor: ACCENT_COLORS.lilac }}>
                        {accentColor === 'lilac' && (
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M22 6L11.2672 16.7381C10.9192 17.0873 10.35 17.0873 10.002 16.7381L3 9.73308" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span>Lilac</span>
                    </label>
                    <label className={accentColor === 'mono' ? 'selected' : ''}>
                      <input
                        type="radio"
                        name="accentColor"
                        value="mono"
                        checked={accentColor === 'mono'}
                        onChange={() => setAccentColor('mono')}
                      />
                      <div className="accent-color-swatch" style={{ backgroundColor: ACCENT_COLORS.mono }}>
                        {accentColor === 'mono' && (
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M22 6L11.2672 16.7381C10.9192 17.0873 10.35 17.0873 10.002 16.7381L3 9.73308" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <span>Mono</span>
                    </label>
                  </>
                )}
              </div>
            </div>
            <ItemGroup>
              <SwitchRow id="progressive-blur-toggle" checked={blurEnabled} onChange={setBlurEnabled} label={<>Blur effects</>} description={<>Enable or disable the blur effects on scroll</>} />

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
    </PageTransition>
  );
}
