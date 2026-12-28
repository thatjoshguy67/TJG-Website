"use client";

import '../styles/settings.css';
import { useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AnimatedText from "../components/AnimatedText";
import { LoadingDots } from "../components/LoadingAnim";
import { DiscordSuggestion } from '../components/DiscordPopup';
import Toast from "../components/Toast";
import { Filmstrip, ExpandableActionRow, IconTabs } from '../components/ui/oneui/MediaControls';
import '../components/ui/oneui/media.css';
import { Home, Apps, Contact, Settings, Add, Open } from '@thatjoshguy/oneui-icons';
import NativeSlideshow from "../blog/NativeSlideshow";
import { useTheme, useSesl } from '../components/ThemeProvider';
import { ACCENT_COLORS, ACCENT_DARK_BACKGROUNDS, ACCENT_LIGHT_BACKGROUNDS, ACCENT_DARK_CONTAINER_BACKGROUNDS, ACCENT_LIGHT_CONTAINER_BACKGROUNDS, type AccentColor } from '../../lib/themeColors';
import TopAppBar from "../components/TopAppBar";
import { Caption, CategoryHeader, ItemGroup, NavigationRow, InformationRow, SwitchRow } from '../components/ui/Rows';
import ColorPickerPreference from '../components/ui/ColorPickerPreference';
import BlurPreference from '../components/BlurPreference';
import { SeekBar } from '../components/ui/SeekBar';
import SelectionPanel from '../components/ui/SelectionPanel';
import { Badge, LinearProgress } from '../components/ui/Controls';
import { ChipGroup } from '../components/ui/ChipGroup';
import { Button } from '../components/ui/Button';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ThemeChoices from '../components/ThemeChoices';
import PageTransition from '../components/ui/PageTransition';
import EmptyState from '../components/ui/EmptyState';
import GoToTop from '../components/ui/GoToTop';
import ColorSwatch from "./ColorSwatch";
import FontPlayground from './FontPlayground';
import { ProfileDemo, ActivityCardsDemo, ContentCardsDemo, MenusDemo, PopoverDemo, RichPresenceDemo } from "./AdditionalDemos";
import type { BlogSort } from "../../lib/blogSort";
import { BlogSearchControl } from "../blog/FloatingSearchBar";
import { NotificationOutline, MessageOutline } from '@thatjoshguy/oneui-icons';

/* ------------------------------------------------------------------ */
/*  Section wrapper – keeps each demo visually grouped                */
/* ------------------------------------------------------------------ */
function Section({ title, description, bare, children }: { title: string; description?: string; bare?: boolean; children: React.ReactNode }) {
  const sesl = useSesl();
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

/* ------------------------------------------------------------------ */
/*  Toggle row – reusable for all toggle demos                        */
/* ------------------------------------------------------------------ */
function ToggleRow({ badge, ...props }: { id: string; label: string; description?: string; checked: boolean; onChange: (value: boolean) => void; badge?: string }) {
  return <SwitchRow {...props} label={<>{badge && <span className="beta-chip">{badge}</span>} {props.label}</>} />;
}

/* ------------------------------------------------------------------ */
/*  Chips demo (standalone, no router dependency)                      */
/* ------------------------------------------------------------------ */
function DemoChips() {
  const [selected, setSelected] = useState('All');
  return <ChipGroup label="Topics" value={selected} onChange={setSelected}
    options={['All', 'Design', 'Development', 'Photography', 'Music', 'Tutorials']} />;
}

/* ------------------------------------------------------------------ */
/*  Button showcase                                                    */
/* ------------------------------------------------------------------ */
function DemoButtons() {
  return (
    <div className="playground-demo-centered" style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      <Button>Primary</Button>
      <Button emphasis="medium">Secondary</Button>
      <Button emphasis="low">Flat</Button>
      <Button disabled>Disabled</Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Radio group demo                                                   */
/* ------------------------------------------------------------------ */
function DemoRadioGroup() {
  const [value, setValue] = useState<'auto' | 'light' | 'dark'>('auto');
  const { accentColor } = useTheme();
  return <ThemeChoices value={value} onChange={setValue} accent={accentColor} />;
}

/* ------------------------------------------------------------------ */
/*  Search input demo                                                  */
/* ------------------------------------------------------------------ */
function DemoSearchInput() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<BlogSort>("newest");

  return (
    <BlogSearchControl
      inline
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
/*  Dialog                                                             */
/* ------------------------------------------------------------------ */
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
  const samples = [
    ['expanded-title', 'Expanded page title'], ['toolbar-title', 'Toolbar title'],
    ['list-label', 'List label'], ['list-summary', 'Supporting list text'],
    ['subheader', 'Section heading'], ['button', 'Button label'],
    ['caption', 'List caption'], ['menu', 'Menu item'], ['dialog-title', 'Dialog title'], ['dialog-body', 'Dialog body text'],
  ];
  return <div className="playground-demo-stack sesl-text-primary">{samples.map(([role, text]) => <span key={role} className={`sesl-type-${role}`}>{text}</span>)}</div>;
}

/* ------------------------------------------------------------------ */
/*  Badge / chip variants                                              */
/* ------------------------------------------------------------------ */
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
  return <div className="playground-demo-actions"><span className="beta-chip">Beta</span>{sesl && <><Badge dot /><Badge /><Badge count={12} /></>}</div>;
}

/* ------------------------------------------------------------------ */
/*  List items demo                                                    */
/* ------------------------------------------------------------------ */
function DemoListItems() {
  const [enabled, setEnabled] = useState(true);
  return <div className="playground-demo-stack">
    <ItemGroup>
      <InformationRow label="Site appearance" description="An information row has no activation or hover treatment" />
      <SwitchRow id="demo-list-switch" label="Blur effects" description="The same switch row used in Settings" checked={enabled} onChange={setEnabled} />
      <NavigationRow href="/settings" label="Settings" description="Open the site’s appearance and reading preferences" />
      <NavigationRow href="/contact" label="Contact" />
    </ItemGroup>
  </div>;
}

/* ------------------------------------------------------------------ */
/*  Colour Palette Previewer                                           */
/* ------------------------------------------------------------------ */
function DemoColourPalette() {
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
      {groups.map(group => (
        <section key={group.title} aria-label={group.title} className="panel palette-group-card">
          <h3 className="palette-group-title">{group.title}</h3>
          <div className="palette-grid">
            {group.swatches.map(swatch => <ColorSwatch key={swatch.detail + swatch.label} {...swatch} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main playground content                                            */
/* ------------------------------------------------------------------ */
function PlaygroundContent() {
  const [photo, setPhoto] = useState(0);
  const [expandedContact, setExpandedContact] = useState<string | null>(null);
  const [view, setView] = useState("Home");
  const { seslRedesign: sesl, customAccentAvailable, flexFont, flexEffects } = useTheme();
  const [previewColor, setPreviewColor] = useState<string | null>(null);
  const [toggleA, setToggleA] = useState(true);
  const [toggleB, setToggleB] = useState(false);
  const [toggleC, setToggleC] = useState(true);
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "/settings";

  const fireToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setShowToast(true);
  }, []);

  const demoSlides = [
    { src: "/images/projects/oneui-bento.png", alt: "One UI design showcase", caption: "First slide caption" },
    { src: "/images/projects/oneui-design-kit-cover-light.png", alt: "One UI design kit", caption: "Second slide caption" },
    { src: "/images/projects/oneui-devmode.png", alt: "One UI developer mode", caption: "Third slide caption" },
  ];

  return (
    <>
      <div className="main-content">
        <TopAppBar
          title="Component Playground"
          subtitle="One UI components"
          backHref={from}
        />

        <div className="card-columns-layout playground-columns">
          <div className="card-column">
            {flexFont && <Section title="One UI Sans Flex" description="Version 1.121 by Josh Skinner. Choose the 6 and 9 specimen and try Rounded Black to see the revised curves. Turn on Fractions under OpenType features to compare fraction lengths.">
              <FontPlayground />
            </Section>}

            {/* ---- Colour Palette ---- */}
            <Section title="Colour Palette" description="Theme tokens and every accent, background, container, control and link variant" bare>
              <DemoColourPalette />
            </Section>

            {/* ---- Typography ---- */}
            <Section title="Typography" description="Text roles used by the site’s page titles, lists, menus, buttons and dialogs">
              <DemoTypography />
            </Section>

            {/* ---- Animated Text ---- */}
            <Section title="Animated Text" description={flexEffects
              ? "Hover or drag across the letters. Both samples widen, while the inverse sample gets lighter."
              : "Hover or drag across the text to see the weight change."}>
              <AnimatedText
                text="Interactive weight"
                style={{ fontSize: "var(--title-size)", letterSpacing: "-0.5px" }}
              />
              <div style={{ marginTop: 8 }}>
                <AnimatedText
                  text="Inverse mode"
                  inverse
                  style={{ fontSize: "var(--subtitle-size)", letterSpacing: "-0.3px" }}
                />
              </div>
            </Section>
          </div>
          <div className="card-column">
            {/* ---- Toggle Switches ---- */}
            <Section title="Toggle Switches" description="Standard on/off controls" bare>
              <ItemGroup>
                <ToggleRow id="demo-toggle-a" label="Notifications" description="Receive push notifications" checked={toggleA} onChange={setToggleA} />
                <ToggleRow id="demo-toggle-b" label="Dark mode sync" description="Follow system appearance" checked={toggleB} onChange={setToggleB} />
                <ToggleRow id="demo-toggle-c" label="Experimental" description="Enable beta features" checked={toggleC} onChange={setToggleC} badge="Beta" />
              </ItemGroup>
            </Section>

            {sesl && <>
              <Section title="Display controls" description="Open the row to try the slider and checkbox. Changes stay in this preview." bare>
                <ItemGroup>
                  {customAccentAvailable && <ColorPickerPreference initial={ACCENT_COLORS.blue} value={previewColor} onChange={setPreviewColor} />}
                  <BlurPreference preview />
                </ItemGroup>
              </Section>
              <Section title="Sliders" description="Volume turns orange at 80%. The disabled slider mirrors the intensity.">
                <DemoSliders />
              </Section>
              <Section title="Selection" description="Filter options, select several and undo a removal." bare>
                <DemoSelection />
              </Section>
            </>}

            {/* ---- Buttons ---- */}
            <Section title="Buttons" description="Primary, secondary, and disabled states">
              <DemoButtons />
            </Section>

            {/* ---- Badges ---- */}
            <Section title="Badges" description="Status indicators and labels">
              <DemoBadges />
            </Section>

            {sesl && <Section title="Suggestions" bare><DiscordSuggestion preview /></Section>}
            <Section title="Content Cards" description="Shop products, blog posts and home carousel variants" bare>
              <ContentCardsDemo />
            </Section>

            <Section title="Activity Cards" description="Preview sample sessions. Select a game platform and toggle Spotify to show music alongside it." bare>
              <ActivityCardsDemo />
            </Section>

            <Section title="Discord Rich Presence" description="Switch between sample apps to see how activity details, artwork and timers appear." bare>
              <RichPresenceDemo />
            </Section>

            <Section title="Profile and Music" description="Try the UK clock, Discord availability and sample Spotify rankings." bare>
              <ProfileDemo />
            </Section>

            {/* ---- Chips ---- */}
            <Section title="Chips" description="Expand the filters or tap a selected topic to clear it.">
              <DemoChips />
            </Section>

            {/* ---- Radio Group ---- */}
            <Section title="Radio Group" description="Single-selection radio buttons" bare>
              <DemoRadioGroup />
            </Section>

            {/* ---- Search Input ---- */}
            <Section title="Blog Search" description="The blog search control, including clear and category filter actions" bare>
              <DemoSearchInput />
            </Section>

            {/* ---- List Items ---- */}
            <Section title="List Items" description={flexEffects
              ? "Press a row to lighten the heading and description together while keeping their line breaks."
              : "Grouped rows with toggles, subtext, and navigation"} bare>
              <DemoListItems />
            </Section>

            <Section title="Popovers" description="Hover or focus the buttons to preview keyboard hints on desktop">
              <PopoverDemo />
            </Section>

            <Section title="Expanding Menus" description="The article reading-preferences menu and Settings rows share one model; changes here stay in the preview">
              <MenusDemo />
            </Section>

            {/* ---- Toast Notification ---- */}
            <Section title="Toast Notification" description="Tap the button to show a toast">
              <Button onClick={() => fireToast("This is a demo toast notification")} className="playground-action-button">
                <NotificationOutline data-icon-motion="bell" size={20} color="currentColor" aria-hidden="true" />
                Show Toast
              </Button>
            </Section>

            {/* ---- Dialog ---- */}
            <Section title="Dialog" description="Confirmation prompt with cancel and apply actions">
              <Button onClick={() => setShowDialog(true)} className="playground-action-button">
                <MessageOutline data-icon-motion="message" size={20} color="currentColor" aria-hidden="true" />
                Show Dialog
              </Button>
            </Section>

            {/* ---- Loading Animation ---- */}
            <Section title="Loading Animation" description="Samsung One UI four-dot spinner in different sizes">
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
            </Section>

            <Section title="Empty State" description="Shown when a list has nothing to display, as on the blog index" bare>
              <EmptyState label="No Posts Found" description="No articles found. Try different keywords or categories." />
            </Section>

            <div className="playground-media">
              <Section title="Icon-only tabs" description="Choose a view or use the arrow keys">
                <IconTabs label="Preview view" value={view} onChange={setView}
                  items={[Home, Apps, Contact, Settings].map((Icon, index) => {
                    const label = ["Home", "Apps", "Contacts", "Settings"][index];
                    return { label, value: label, icon: <Icon size={24} color="currentColor" /> };
                  })} />
                <div role="status">{view}</div>
              </Section>
              <Section title="Expandable action rows" description="Open a contact to try its actions. Actions are simulated." bare>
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
              </Section>
              <Section title="Filmstrip" description="Swipe the thumbnail strip to skim through pictures, or tap one to select it">
                <Filmstrip label="Project images" value={photo} onChange={setPhoto} items={[
                  ...demoSlides,
                  { src: "/images/projects/oneuialt.png", alt: "One UI alternative design" },
                  { src: "/images/projects/oneuicont.png", alt: "One UI components" },
                  { src: "/images/projects/twitter-remake.png", alt: "Twitter redesign" },
                  { src: "/images/projects/whatsapp.png", alt: "WhatsApp design" },
                  { src: "/images/projects/youtube-music.png", alt: "YouTube Music design" },
                ]} />
              </Section>
            </div>

            {/* ---- Slideshow ---- */}
            <Section title="Slideshow" description="Drag or use arrows to navigate between slides">
              <div style={{ width: "100%" }}>
                <NativeSlideshow slides={demoSlides} />
              </div>
            </Section>

          </div>
        </div>

        {/* Bottom spacing */}
        <div style={{ height: 60 }} />
      </div>

      {/* Toast */}
      {showToast && <Toast message={toastMsg} onClose={() => setShowToast(false)} />}

      {showDialog && (
        <ConfirmDialog
          title="This is a title"
          text="This is placeholder text for the dialog."
          onCancel={() => setShowDialog(false)}
          onConfirm={() => {
            setShowDialog(false);
            fireToast("Action confirmed");
          }}
        />
      )}

      <GoToTop />

      {/* Progressive blur overlays */}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Page export                                                        */
/* ------------------------------------------------------------------ */
export default function Playground() {
  return (
    <PageTransition>
    <div className="page settings-page">
      <div className="page-body">
        <Suspense
          fallback={
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "400px" }}>
              <LoadingDots />
            </div>
          }
        >
          <PlaygroundContent />
        </Suspense>
      </div>
    </div>
    </PageTransition>
  );
}
