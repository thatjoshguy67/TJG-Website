"use client";

import '../styles/settings.css';
import { createContext, useContext, useState, useCallback } from "react";
import dynamic from 'next/dynamic';
import type { ExampleId } from './catalogue';
import { StatusLabel } from '../components/ui/StatusLabel';
import { IconButton } from '../components/ui/IconButton';
import { Copy, Refresh } from '@thatjoshguy/oneui-icons';
import { CompoundInput } from '../components/ui/CompoundInput';
import { MobileNavTab } from '../components/MobileNavTab';
import { navigationItems } from '../components/NavIcons';
import Switch from '../components/Switch';
import OverrideControl, { type OverrideState } from '../settings/feature-flags/OverrideControl';
import AnimatedText from "../components/AnimatedText";
import { LoadingDots } from "../components/LoadingAnim";
import { DiscordSuggestion } from '../components/DiscordPopup';
import Toast from "../components/Toast";
import { Filmstrip, ExpandableActionRow, IconTabs } from '@thatjoshguy/oneui';
import { Home, Apps, Contact, Settings, Add, Open } from '@thatjoshguy/oneui-icons';
import NativeSlideshow from "../blog/NativeSlideshow";
import { useTheme, useSesl } from '../components/ThemeProvider';
import { ACCENT_COLORS, ACCENT_DARK_BACKGROUNDS, ACCENT_LIGHT_BACKGROUNDS, ACCENT_DARK_CONTAINER_BACKGROUNDS, ACCENT_LIGHT_CONTAINER_BACKGROUNDS, type AccentColor } from '../../lib/themeColors';
import { Caption, CategoryHeader, ItemGroup, NavigationRow, InformationRow, SwitchRow, ChoiceRow } from '../components/ui/Rows';
import ColorPickerPreference from '../components/ui/ColorPickerPreference';
import BlurPreference from '../components/BlurPreference';
import { SeekBar } from '../components/ui/SeekBar';
import SelectionPanel from '../components/ui/SelectionPanel';
import { Badge, LinearProgress, CircularProgress, ExpandableGroup, Subtabs, EditText } from '../components/ui/Controls';
import { ChipGroup } from '../components/ui/ChipGroup';
import { Button, LinkButton } from '../components/ui/Button';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ThemeChoices from '../components/ThemeChoices';
import EmptyState from '../components/ui/EmptyState';
import ColorSwatch from "./ColorSwatch";
import type { BlogSort } from "../../lib/blogSort";
import { BlogSearchControl } from "../blog/FloatingSearchBar";
import { NotificationOutline, MessageOutline } from '@thatjoshguy/oneui-icons';

const NowBarDemo = dynamic(() => import('./NowBarDemo').then(module => module.NowBarDemo));
const FontPlayground = dynamic(() => import('./FontPlayground'));
const ProfileDemo = dynamic(() => import('./AdditionalDemos').then(module => module.ProfileDemo));
const ActivityCardsDemo = dynamic(() => import('./AdditionalDemos').then(module => module.ActivityCardsDemo));
const ContentCardsDemo = dynamic(() => import('./AdditionalDemos').then(module => module.ContentCardsDemo));
const MenusDemo = dynamic(() => import('./AdditionalDemos').then(module => module.MenusDemo));
const PopoverDemo = dynamic(() => import('./AdditionalDemos').then(module => module.PopoverDemo));

// The continuous gallery supplies the heading and description for each example.
export const InGallery = createContext(false);

function Section({ title, description, bare, children }: { title: string; description?: string; bare?: boolean; children: React.ReactNode }) {
  const sesl = useSesl();
  if (useContext(InGallery)) return <>{children}</>;
  const body = bare ? children : <div className="panel" style={{ padding: 'var(--padding-xll)', gap: 16 }}>{children}</div>;
  if (sesl) return <div className="playground-section">
    <CategoryHeader>{title}</CategoryHeader>
    {body}
    {description && <Caption>{description}</Caption>}
  </div>;
  return (
    <div className="playground-section">
      <div className="section-header">
        <h2 className="title">{title}</h2>
        {description && (
          <div style={{ color: 'var(--secondary)', fontSize: 'var(--body-size)', fontFamily: 'var(--one-ui-sans)' }}>
            {description}
          </div>
        )}
      </div>
      {body}
    </div>
  );
}

function DemoChips() {
  const [selected, setSelected] = useState('All');
  return <ChipGroup label="Topics" value={selected} onChange={setSelected}
    options={['All', 'Design', 'Development', 'Photography', 'Music', 'Tutorials']} />;
}

function DemoButtons() {
  const [result, setResult] = useState('');

  return (
    <div className="playground-demo-centered" style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      <Button onClick={() => setResult("Primary selected")}>Primary</Button>
      <Button emphasis="medium" onClick={() => setResult("Secondary selected")}>Secondary</Button>
      <Button emphasis="low" onClick={() => setResult("Flat selected")}>Flat</Button>
      <Button disabled>Disabled</Button>
      <LinkButton href="/contact" emphasis="low">Contact</LinkButton>
      <IconButton aria-label="Reset selection" data-hint onClick={() => setResult('Selection reset')}>
        <Refresh data-icon-motion="refresh" size={24} color="currentColor" aria-hidden="true" />
      </IconButton>
      {result && <span className="ui-caption" role="status">{result}</span>}
    </div>
  );
}

function DemoRadioGroup() {
  const [value, setValue] = useState<'auto' | 'light' | 'dark'>('auto');
  const { accentColor } = useTheme();
  return <ThemeChoices value={value} onChange={setValue} accent={accentColor} />;
}

function DemoSearchInput() {
  const inGallery = useContext(InGallery);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<BlogSort>("newest");

  return (
    <BlogSearchControl
      inline shortcut={!inGallery}
      categories={[{ id: "design", slug: "design", name: "Design" }, { id: "development", slug: "development", name: "Development" }]}
      searchQuery={query}
      setSearchQuery={setQuery}
      activeCategory={category}
      sort={sort}
      applyFilters={(category, order) => { setCategory(category); setSort(order); }}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Typography showcase                                                */
/* ------------------------------------------------------------------ */
function LegacyTypography() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
      <span style={{ fontFamily: "var(--one-ui-sans)", fontWeight: 700, fontSize: "var(--title-size)", color: "var(--primary)" }}>Title (40px / 700)</span>
      <span style={{ fontFamily: "var(--one-ui-sans)", fontWeight: 600, fontSize: "var(--subtitle-size)", color: "var(--primary)" }}>Subtitle (20px / 600)</span>
      <span style={{ fontFamily: "var(--one-ui-sans)", fontWeight: 500, fontSize: "var(--subheading-size)", color: "var(--primary)" }}>Subheading (18px / 500)</span>
      <span style={{ fontFamily: "var(--one-ui-sans)", fontWeight: 400, fontSize: "var(--body-size)", color: "var(--primary)" }}>Body text (14px / 400) &mdash; The quick brown fox jumps over the lazy dog.</span>
      <span style={{ fontFamily: "var(--one-ui-sans)", fontWeight: 400, fontSize: "var(--font-size-2xs)", color: "var(--secondary)" }}>Caption (11px / 400) &mdash; Secondary information and metadata</span>
      <code style={{ fontWeight: 400, fontSize: 'var(--body-size)', color: 'var(--primary)', overflowWrap: 'anywhere' }}>Google Sans Code (14px / 400) &mdash; const accent = &quot;#387AFF&quot;;</code>
    </div>
  );
}

function DemoTypography() {
  const sesl = useSesl();
  if (!sesl) return <LegacyTypography />;
  return <div className="playground-demo-stack showcase-types">
    <span className="sesl-type-expanded-title sesl-text-primary">Page title</span>
    <span className="sesl-type-toolbar-title sesl-text-primary">Toolbar title</span>
    <span className="ui-row-title">List label</span>
    <span className="ui-row-summary">Supporting text</span>
    <span className="ui-caption">Caption</span>
    <span className="ui-dialog-title">Dialog title</span>
    <span className="sesl-type-menu sesl-text-primary">Menu item</span>
    <span className="sesl-type-button sesl-text-accent">Button label</span>
    <span className="ui-dialog-body">Dialog body</span>
    <span className="ui-subheader">Section heading</span>
  </div>;
}

const sampleOptions = ['Notifications', 'Dark mode sync', 'Experimental'].map(name => ({ key: name, name }));
function DemoSliders() {
  const [volume, setVolume] = useState(60);
  const [level, setLevel] = useState(3);
  return <>
    <SeekBar label="Volume" mode="normal" value={volume} min={0} max={100} warningAt={80}
      format={n => Math.round(n) + '%'} onChange={setVolume} />
    <SeekBar label="Intensity" mode="level" value={level} min={0} max={5} format={n => String(Math.round(n))} onChange={setLevel} />
    <SeekBar label="Preview level" mode="level" value={level} min={0} max={5} disabled onChange={setLevel} />
  </>;
}

function DemoSelection() {
  const [options, setOptions] = useState(sampleOptions);
  const [previous, setPrevious] = useState(sampleOptions);
  const [notice, setNotice] = useState(false);
  return <>
    <div className="playground-options-progress">
      <span>Options remaining</span>
      <span>{options.length} of {sampleOptions.length}</span>
      <LinearProgress label="Options remaining" max={sampleOptions.length} value={options.length} />
    </div>
    {options.length ? <SelectionPanel options={options} label="Select options" action="Remove selected"
      onApply={keys => {
        setPrevious(options);
        setOptions(options.filter(option => !keys.includes(option.key)));
        setNotice(true);
      }} /> : <Button onClick={() => setOptions(sampleOptions)}>Restore options</Button>}
    {notice && <Toast message="Options removed" action={{ label: 'Undo', run: () => setOptions(previous) }}
      onClose={() => setNotice(false)} />}
  </>;
}

function DemoBadges() {
  const sesl = useSesl();
  return <div className="playground-demo-actions"><StatusLabel>Beta</StatusLabel>{sesl && <><Badge dot /><Badge /><Badge count={12} /></>}</div>;
}

function DemoOverride() {
  const [state, setState] = useState<OverrideState>('cloud');
  const label = 'Show search while reading an article';
  return <ItemGroup data-row-accessories="reset">
    <InformationRow label={<span id="demo-override-label">{label}</span>}
      description={state === 'cloud' ? 'Using the cloud value · On' : 'Overridden on this device · ' + (state === 'on' ? 'On' : 'Off')}
      trailing={<OverrideControl flagKey="preview" labelledBy="demo-override-label"
        label={label} state={state} baseline onSelect={setState} />} />
  </ItemGroup>;
}

function DemoListItems() {
  const [enabled, setEnabled] = useState(true);
  const sesl = useSesl();
  return <div className="showcase-list-items">
    <div className="playground-demo-stack">
      <ItemGroup><InformationRow label="Site appearance" description="Follow system settings" /></ItemGroup>
      <ItemGroup>
        <NavigationRow href="/settings" label="Settings" leading={<Settings size={24} color="currentColor" />} />
        <NavigationRow href="/contact" label="Contact" trailing={<MessageOutline size={24} color="currentColor" aria-hidden="true" />} />
        <SwitchRow id="demo-list-switch" label="Notifications" description="Receive push notifications" checked={enabled} onChange={setEnabled} />
      </ItemGroup>
      {sesl && <DemoOverride />}
    </div>
    <div className="playground-demo-stack">
      {sesl && <Sample id="switch-screen-row" />}
      <Sample id="expandable" />
      <div className="playground-media"><Sample id="expandable-action-row" /></div>
    </div>
  </div>;
}

function DemoNavigation() {
  const [active, setActive] = useState('/');
  const navItems = navigationItems(active, true);
  const sesl = useSesl();
  return <div className="showcase-navigation">
    {(sesl ? [false, true] : [false]).map(compact =>
      <nav key={String(compact)} aria-label={compact ? 'Compact navigation' : 'Labelled navigation'} className="mobile-nav-row showcase-nav">
        <div className="mobile-nav-tabs" data-item-count={navItems.length} data-scroll-labels={compact ? 'hidden' : undefined}>
          {navItems.map(({ label, href, icon, matchesPath }) =>
            <MobileNavTab key={href} href={href} isSelected={matchesPath}
              onClick={event => { event.preventDefault(); setActive(href); }}>
              {icon(matchesPath)}
              <span className="mobile-nav-label">{label}</span>
            </MobileNavTab>)}
        </div>
      </nav>)}
  </div>;
}

function DemoColourPalette() {
  const [expanded, setExpanded] = useState(false);
  const { accentColor } = useTheme();
  const accentNames = Object.keys(ACCENT_COLORS) as AccentColor[];
  const tokenGroup = (title: string, tokens: string[]) => ({
    title,
    swatches: tokens.map(token => ({ label: token.replace(/^--/, '').replaceAll('-', ' '), color: `var(${token})`, detail: token })),
  });
  const groups = [
    tokenGroup('SESL9 text and surfaces', ['--sesl-text1', '--sesl-text2', '--sesl-text3', '--sesl-text4', '--sesl-text5', '--sesl-text6', '--sesl-sys-surface', '--sesl-sys-surface-bright', '--sesl-sys-outline-low', '--sesl-state-pressed-on-surface']),
    tokenGroup('Current theme', [
      '--background', '--container-background', '--foreground', '--primary', '--secondary',
      '--selected', '--accent', '--on-accent', '--accent-control', '--accent-link',
      '--divider', '--button-divider', '--press-highlight',
      '--container-background-hover', '--container-background-active', '--navigation-hover',
    ]),
    ...(['light', 'dark'] as const).map(theme => tokenGroup(`${theme} theme base`, [
      `--${theme}-primary`, `--${theme}-secondary`, `--${theme}-selected`,
      `--${theme}-foreground`, `--${theme}-divider`, `--${theme}-button-divider`, `--${theme}-press-highlight`,
    ])),
    { title: 'Accent palette · decoration and dark-theme links', swatches: accentNames.map(name => ({
      label: name, color: ACCENT_COLORS[name], detail: ACCENT_COLORS[name], active: name === accentColor,
    })) },
    { title: 'Accent controls · white labels', swatches: accentNames.map(name => ({
      label: name, color: `var(--accent-control-${name})`, detail: `--accent-control-${name}`, active: name === accentColor,
    })) },
    { title: 'Accent links · current theme', swatches: accentNames.map(name => ({
      label: name, color: `var(--accent-link-${name})`, detail: `--accent-link-${name}`, active: name === accentColor,
    })) },
    ...([
      ['Light backgrounds', ACCENT_LIGHT_BACKGROUNDS],
      ['Light containers', ACCENT_LIGHT_CONTAINER_BACKGROUNDS],
      ['Dark backgrounds', ACCENT_DARK_BACKGROUNDS],
      ['Dark containers', ACCENT_DARK_CONTAINER_BACKGROUNDS],
    ] as const).map(([title, colors]) => ({
      title, swatches: accentNames.map(name => ({ label: name, color: colors[name], detail: colors[name], active: name === accentColor })),
    })),
  ];

  return (
    <div className="palette-groups">
      {(expanded ? groups : groups.slice(0, 1)).map(group => (
        <section key={group.title} aria-label={group.title} className="panel palette-group-card">
          <h3 className="palette-group-title">{group.title}</h3>
          <div className="palette-grid">
            {group.swatches.map(swatch => <ColorSwatch key={swatch.detail + swatch.label} {...swatch} />)}
          </div>
        </section>
      ))}
      <Button emphasis="low" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Show fewer colours' : 'Show all colours'}
      </Button>
    </div>
  );
}

export default function Sample({ id }: { id: ExampleId }) {
  const [value, setValue] = useState('');
  const [volume, setVolume] = useState(60);
  const [tab, setTab] = useState('Sliders');
  const [photo, setPhoto] = useState(0);
  const [expandedContact, setExpandedContact] = useState<string | null>(null);
  const [view, setView] = useState("Home");
  const { customAccentAvailable } = useTheme();
  const [previewColor, setPreviewColor] = useState<string | null>(null);
  const [toggleA, setToggleA] = useState(true);
  const [toggleB, setToggleB] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [showDialog, setShowDialog] = useState(false);

  const fireToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
  }, []);

  const demoSlides = [
    { src: "/images/projects/oneui-bento.png", alt: "One UI design showcase", caption: "First slide caption" },
    { src: "/images/projects/oneui-design-kit-cover-light.png", alt: "One UI design kit", caption: "Second slide caption" },
    { src: "/images/projects/oneui-devmode.png", alt: "One UI developer mode", caption: "Third slide caption" },
  ];


  function renderSample() {
    switch (id) {
      case 'type-lab':
        return <Section title="One UI Sans Flex" description="Try the 6 and 9 specimen with Rounded Black, or turn on fractions under OpenType features.">
          <FontPlayground />
        </Section>;
      case 'colours':
        return <Section title="Colour Palette" description="Theme tokens and every accent, background, container, control and link variant" bare>
          <DemoColourPalette />
        </Section>;
      case 'typography':
        return <Section title="Typography" description="Text roles used by the site’s page titles, lists, menus, buttons and dialogs">
          <DemoTypography />
        </Section>;
      case 'animated-text':
        return <Section title="Animated text" description="Hover or drag across the letters to change their weight.">
          <div className="playground-demo-stack showcase-animated">
            <AnimatedText text="Interactive weight" />
            <AnimatedText text="Inverse mode" inverse />
            <div className="showcase-hero"><AnimatedText text="Hero title" className="hero-name-entrance" inverse condenseOnHover /></div>
          </div>
        </Section>;
      case 'switch':
        return <Section title="Switches" description="Drag the thumb or press Space to toggle." bare>
          <div className="playground-demo-actions showcase-controls">
            <Switch asLabel id="demo-toggle-a" ariaLabel="Notifications" checked={toggleA} onChange={setToggleA} />
            <Switch asLabel id="demo-toggle-b" ariaLabel="Dark mode sync" checked={toggleB} onChange={setToggleB} />
            <Switch asLabel id="demo-toggle-disabled" ariaLabel="Unavailable" disabled checked={false} onChange={() => {}} />
            <Switch asLabel id="demo-toggle-disabled-on" ariaLabel="Always enabled" disabled checked onChange={() => {}} />
          </div>
        </Section>;
      case 'switch-screen-row':
        return <Section title="Display controls" description="Open the row to try the slider and checkbox. Changes stay in this preview." bare>
          <ItemGroup>
            {customAccentAvailable && <ColorPickerPreference initial={ACCENT_COLORS.blue} value={previewColor} onChange={setPreviewColor} />}
            <BlurPreference preview />
          </ItemGroup>
        </Section>;
      case 'slider':
        return <Section title="Sliders" description="Volume turns orange at 80%. The disabled slider mirrors the intensity.">
          <DemoSliders />
        </Section>;
      case 'override':
        return <Section title="Local override" bare description="Change the switch, then clear the override to restore the cloud value. This sample stays on this page.">
          <DemoOverride />
        </Section>;
      case 'selection':
        return <Section title="Selection" description="Filter options, select several and undo a removal." bare>
          <DemoSelection />
        </Section>;
      case 'button':
        return <Section title="Buttons" description="Primary, secondary, and disabled states">
          <DemoButtons />
        </Section>;
      case 'badge':
        return <Section title="Badges" description="Status indicators and labels">
          <DemoBadges />
        </Section>;
      case 'suggestions':
        return <Section title="Suggestions" bare><DiscordSuggestion preview /></Section>;
      case 'cards':
        return <Section title="Content Cards" description="Shop products, blog posts and home carousel variants" bare>
          <ContentCardsDemo />
        </Section>;
      case 'activity-cards':
        return <Section title="Activity Cards" description="Preview sample sessions. Select a game platform and toggle Spotify to show music alongside it." bare>
          <ActivityCardsDemo />
        </Section>;
      case 'profile':
        return <ProfileDemo />;
      case 'chip-group':
        return <Section title="Chips" description="Expand the filters or tap a selected topic to clear it.">
          <DemoChips />
        </Section>;
      case 'radio-group':
        return <Section title="Radio Group" description="Single-selection radio buttons" bare>
          <DemoRadioGroup />
        </Section>;
      case 'search-field':
        return <Section title="Blog Search" description="The blog search control, including clear and category filter actions" bare>
          <DemoSearchInput />
        </Section>;
      case 'section':
        return <Section title="List items" bare>
          <InGallery.Provider value={true}><DemoListItems /></InGallery.Provider>
        </Section>;
      case 'tooltip':
        return <Section title="Popovers" description="Hover or focus the buttons to preview keyboard hints on desktop">
          <PopoverDemo />
        </Section>;
      case 'menu':
        return <Section title="Expanding Menus" description="Try the reader menu without changing your settings.">
          <MenusDemo />
        </Section>;
      case 'toast':
        return <Section title="Toast Notification" description="Tap the button to show a toast">
          <Button onClick={() => fireToast("This is a demo toast notification")} className="playground-action-button">
            <NotificationOutline data-icon-motion="bell" size={20} color="currentColor" aria-hidden="true" />
            Show Toast
          </Button>
        </Section>;
      case 'dialog':
        return <Section title="Dialog" description="Confirmation prompt with cancel and apply actions">
          <Button onClick={() => setShowDialog(true)} className="playground-action-button">
            <MessageOutline data-icon-motion="message" size={20} color="currentColor" aria-hidden="true" />
            Show Dialog
          </Button>
        </Section>;
      case 'spinner':
        return <Section title="Loading Animation" description="Samsung One UI four-dot spinner in different sizes">
          <div className="playground-demo-centered" style={{ display: "flex", gap: 32, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ textAlign: "center" }}>
              <LoadingDots size={32} />
              <div style={{ color: "var(--secondary)", fontSize: 12, fontFamily: "var(--one-ui-sans)", marginTop: 8 }}>Small</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <LoadingDots />
              <div style={{ color: "var(--secondary)", fontSize: 12, fontFamily: "var(--one-ui-sans)", marginTop: 8 }}>Default</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <LoadingDots size={80} />
              <div style={{ color: "var(--secondary)", fontSize: 12, fontFamily: "var(--one-ui-sans)", marginTop: 8 }}>Large</div>
            </div>
          </div>
        </Section>;
      case 'empty':
        return <Section title="Empty State" description="Shown when a list has nothing to display, as on the blog index" bare>
          <EmptyState label="No Posts Found" description="No articles found. Try different keywords or categories." />
        </Section>;
      case 'tabs':
      case 'icon-tabs':
        return <Section title={id === 'tabs' ? 'Tabs' : 'Icon-only tabs'}>
          <div className="showcase-tabs">
            {id === 'tabs' && <div>
              <Subtabs label="Colour input" options={['Sliders', 'Spectrum', 'Swatches'].map(label => ({ id: label, label }))}
                value={tab} onChange={setTab}>
                <p className="ui-caption">{tab === 'Sliders' ? 'Adjust each RGB channel.' : tab === 'Spectrum'
                  ? 'Choose a hue and saturation.' : 'Pick a saved colour.'}</p>
              </Subtabs>
            </div>}
            <div className="playground-media">
              <IconTabs label="Preview view" value={view} onChange={setView}
                items={[Home, Apps, Contact, Settings].map((Icon, index) => {
                  const label = ["Home", "Apps", "Contacts", "Settings"][index];
                  return { label, value: label, icon: <Icon size={24} color="currentColor" /> };
                })} />
              <div role="status" className="ui-caption">{view}</div>
            </div>
          </div>
        </Section>;
      case 'expandable-action-row':
        return <Section title="Expandable action rows" description="Open a contact to try its actions. Actions are simulated." bare>
          {["Alex Morgan", "Sam Lee"].map(name => (
            <ExpandableActionRow key={name} label={name} description="Mobile · Personal"
              avatar={<span className="playground-avatar">{name[0]}</span>}
              expanded={expandedContact === name} onChange={open => setExpandedContact(open ? name : null)}
              actions={[MessageOutline, NotificationOutline, Add, Open].map((Icon, index) => {
                const action = ["Message", "Notifications", "Add to group", "View profile"][index];
                return { label: action, icon: <Icon size={23} color="currentColor" />,
                  onClick: () => fireToast(`${action} · ${name} (demo)`) };
              })} />
          ))}
        </Section>;
      case 'filmstrip':
        return <Section title="Filmstrip" description="Swipe the thumbnail strip to skim through pictures, or tap one to select it">
          <Filmstrip label="Project images" value={photo} onChange={setPhoto} items={[
            ...demoSlides,
            { src: "/images/projects/oneuialt.png", alt: "One UI alternative design" },
            { src: "/images/projects/oneuicont.png", alt: "One UI components" },
            { src: "/images/projects/twitter-remake.png", alt: "Twitter redesign" },
            { src: "/images/projects/whatsapp.png", alt: "WhatsApp design" },
            { src: "/images/projects/youtube-music.png", alt: "YouTube Music design" },
          ]} />
        </Section>;
      case 'slideshow':
        return <Section title="Slideshow" description="Drag or use arrows to navigate between slides">
          <div style={{ width: "100%" }}>
            <NativeSlideshow slides={demoSlides} />
          </div>
        </Section>;

      case 'checkbox-row':
        return <Section title="Checkboxes" bare>
          <div className="playground-demo-actions showcase-controls">
            <CompoundInput type="checkbox" aria-label="Adaptive blur" checked={toggleA} onChange={e => setToggleA(e.target.checked)} />
            <CompoundInput type="checkbox" aria-label="High contrast" checked={toggleB} onChange={e => setToggleB(e.target.checked)} />
            <CompoundInput type="checkbox" aria-label="Unavailable" disabled />
            <CompoundInput type="checkbox" aria-label="Always enabled" disabled checked />
          </div>
        </Section>;
      case 'edit-text':
        return <Section title="Text input" description="Try more than 12 characters to see an error.">
          <EditText label="Name" value={value} onChange={e => setValue(e.target.value)}
            error={value.length > 12 ? 'Use up to 12 characters' : undefined} onClear={() => setValue('')} />
        </Section>;
      case 'dropdown':
        return <Section title="Single choice" bare><ItemGroup>
          <ChoiceRow label="Sort by" value={value || 'Newest'} onChange={setValue}
            options={['Newest', 'Oldest', 'Title'].map(label => ({ label, value: label }))} />
        </ItemGroup></Section>;
      case 'expandable':
        return <Section title="Contact actions" bare description="These actions are simulated.">
          <ExpandableGroup label="Email" description="hello@example.com">
            <div className="ui-action-strip" role="group" aria-label="Example actions">
              <Button emphasis="low" onClick={() => fireToast('Compose email (demo)')}>Compose</Button>
              <Button emphasis="low" onClick={() => fireToast('Address copied (demo)')}>Copy address</Button>
            </div>
          </ExpandableGroup>
        </Section>;
      case 'progress':
        return <Section title="Determinate and indeterminate">
          <SeekBar label="Progress" min={0} max={100} value={volume} onChange={setVolume} />
          <LinearProgress label="Transfer" value={volume} />
          <CircularProgress label="Completion" value={volume} />
          <LinearProgress label="Loading articles" />
        </Section>;
      case 'app-bar':
        return <Section title="Navigation bars" bare><DemoNavigation /></Section>;
      case 'geometry':
        return <Section title="Grouped surface" bare><ItemGroup>
          <InformationRow label="Appearance" description="Supporting text wraps within the content area." />
          <NavigationRow label="Settings" href="/settings" />
        </ItemGroup></Section>;
      case 'motion':
        return <Section title="Press feedback">
          <div className="playground-demo-actions">
            <Button emphasis="low" onClick={() => fireToast('Address copied (demo)')}>
              <Copy data-icon-motion="copy" size={20} color="currentColor" aria-hidden="true" />Copy address
            </Button>
            <Button emphasis="medium" onClick={() => fireToast('Refreshed (demo)')}>
              <Refresh data-icon-motion="refresh" size={20} color="currentColor" aria-hidden="true" />Refresh
            </Button>
          </div>
        </Section>;
      case 'now-bar':
        return <Section title="Simulated Home activity" bare>
          <NowBarDemo inline />
        </Section>;
    }
  }

  return <>
    {renderSample()}
    {showToast && <Toast message={toastMsg} onClose={() => setShowToast(false)} />}
    {showDialog && <ConfirmDialog title="Reset example?" text="This only resets the sample. Your site settings stay the same."
      onCancel={() => setShowDialog(false)} onConfirm={() => { setShowDialog(false); fireToast('Example reset'); }} />}
  </>;
}
