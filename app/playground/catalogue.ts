import nativeIndex from '@thatjoshguy/oneui/index.json';

export const destinations = {
  Settings: '/settings', 'Feature Flags': '/settings/feature-flags', About: '/settings/about',
  Home: '/', Blog: '/blog', Reader: '/blog/oneui-design-kit', Contact: '/contact', Shop: '/shop',
} as const;

type Host = keyof typeof destinations;
type Entry = {
  title: string;
  summary: string;
  hosts: Host[];
  code: string;
  aliases?: string;
  related?: string[];
  guidance?: string;
  tokens?: string[];
  requires?: 'sesl' | 'flex' | 'nowBar';
};

export const catalogue = {
  Controls: {
    button: {
      title: 'Buttons', summary: 'Actions, links and disabled states.',
      hosts: ['Contact', 'Blog', 'Settings'], aliases: 'Button LinkButton IconButton action toolbar primary secondary',
      guidance: 'Reserve high emphasis for the main action. Use medium or low for alternatives. Icon-only actions need an accessible label.',
      code: '<Button emphasis="low" onClick={copyEmail}>Copy address</Button>\n<LinkButton href="/contact">Contact</LinkButton>',
      tokens: ['--sesl-type-button', '--sesl-recoil-button', '--sesl-disabled-alpha'], related: ['dialog', 'chip-group', 'app-bar'],
    },
    switch: {
      title: 'Switches', summary: 'On, off and disabled states.',
      hosts: ['Settings', 'Feature Flags'], aliases: 'SwitchRow toggle SwitchPreference SwitchScreenRow SwitchCompat',
      guidance: 'Give each switch a unique id and an accessible name. Pass checked and update it in onChange. Space toggles the focused switch.',
      code: '<Switch asLabel id="shapes" ariaLabel="Show button shapes"\n  checked={enabled} onChange={setEnabled} />',
      tokens: ['--sesl-sys-primary', '--sesl-state-pressed-on-surface'],
      related: ['switch-screen-row', 'section', 'checkbox-row', 'override'],
    },
    'checkbox-row': {
      title: 'Checkboxes', summary: 'Choose several options independently before applying a change.',
      hosts: ['Settings', 'Feature Flags'], requires: 'sesl', aliases: 'CompoundInput CheckboxRow MultiSelectPreference',
      code: '<CompoundInput type="checkbox" aria-label="Adaptive blur"\n  checked={adaptive} onChange={e => setAdaptive(e.target.checked)} />', related: ['selection', 'radio-group'],
    },
    'radio-group': {
      title: 'Radio groups', summary: 'Select one appearance at a time. The preview keeps your site theme unchanged.',
      hosts: ['Settings'], aliases: 'ThemeChoices HorizontalRadioGroup light dark system',
      code: '<ThemeChoices value={theme} onChange={setTheme} accent={accentColor} />', related: ['checkbox-row', 'colours'],
    },
    slider: {
      title: 'Sliders', summary: 'Drag to preview a value. Release to commit it to the selected step.',
      hosts: ['Settings'], requires: 'sesl', aliases: 'SeekBar strength range level volume',
      guidance: 'Set min, max and step to match the available values. Use onPreview for temporary feedback and onChange for the committed value.',
      code: '<SeekBar label="Strength" min={25} max={100} step={5}\n  value={strength} onChange={setStrength} />', related: ['switch-screen-row', 'progress'],
    },
    'chip-group': {
      title: 'Chips', summary: 'Filter a list, expand hidden choices or clear an active filter.',
      hosts: ['Feature Flags', 'Blog'], aliases: 'ChipGroup topics filters',
      code: '<ChipGroup label="Topics" options={topics} value={topic} onChange={setTopic} />', related: ['search-field', 'badge'],
    },
    'edit-text': {
      title: 'Text fields', summary: 'Label a value, explain invalid input and offer a clear action.',
      hosts: ['Feature Flags'], aliases: 'EditText ClearButton input error',
      code: '<EditText label="Name" value={name} onChange={e => setName(e.target.value)}\n  onClear={() => setName(\'\')} />', related: ['search-field', 'section'],
    },
    badge: {
      title: 'Badges', summary: 'Use a dot for new activity, a number for a count or a short label for status.',
      hosts: ['Home', 'Feature Flags'], aliases: 'StatusLabel Beta Badge dot',
      code: '<StatusLabel>Beta</StatusLabel>\n<Badge count={12} />', tokens: ['--sesl-type-badge'], related: ['chip-group'],
    },
  },
  Lists: {
    section: {
      title: 'List items', summary: 'Single, grouped, split and expandable items. Contact actions are simulated.',
      hosts: ['Settings', 'Contact', 'About'], aliases: 'Preference rows leading trailing icons ItemGroup ItemSection List items NavigationRow InformationRow ActionRow',
      code: '<ItemSection title="General">\n  <NavigationRow label="Settings" href="/settings" />\n</ItemSection>',
      tokens: ['--sesl-list-padding-start', '--sesl-list-divider-inset', '--ui-radius-group'], related: ['switch-screen-row', 'override', 'expandable', 'expandable-action-row', 'switch', 'dropdown'],
    },
    dropdown: {
      title: 'Dropdowns', summary: 'Show the current value and open a short menu of mutually exclusive choices.',
      hosts: ['Home', 'Feature Flags'], aliases: 'ChoiceRow Spinner DropDownPreference preset',
      code: '<ChoiceRow label="Sort by" options={options} value={sort} onChange={setSort} />', related: ['menu', 'radio-group'],
    },
    expandable: {
      title: 'Expandable groups', summary: 'Reveal secondary actions without leaving the list. Each action has its own focus target.',
      hosts: ['Contact', 'Settings'], aliases: 'ExpandableGroup email disclosure',
      code: '<ExpandableGroup label="Email">\n  <Button onClick={copyEmail}>Copy address</Button>\n</ExpandableGroup>', related: ['section', 'button'],
    },
  },
  Feedback: {
    dialog: {
      title: 'Dialogs', summary: 'Ask for confirmation before applying a decision. Cancel returns to the original control.',
      hosts: ['About', 'Blog'], aliases: 'ConfirmDialog AlertDialog modal',
      code: '<ConfirmDialog title="Reset example?" onCancel={close} onConfirm={reset} />', related: ['switch-screen-row', 'toast'],
    },
    menu: {
      title: 'Menus', summary: 'Try the reader menu without changing your settings.',
      hosts: ['Reader', 'Blog'], aliases: 'Menu popup expanding options PostActions',
      code: '<Menu label="Options" items={items} trigger={props => (\n  <IconButton {...props} aria-label="Options"><More /></IconButton>\n)} />', related: ['dropdown', 'tooltip'],
    },
    tooltip: {
      title: 'Hints and popovers', summary: 'Reveal keyboard shortcuts on focus or hover while keeping controls independently labelled.',
      hosts: ['Home', 'Blog'], aliases: 'ShortcutPopover HoverHints tooltip',
      code: '<ShortcutPopover title="Search" content="Focus the search field">\n  {id => <Button aria-describedby={id}>Search hint</Button>}\n</ShortcutPopover>', related: ['app-bar'],
    },
    toast: {
      title: 'Toasts', summary: 'Confirm a completed action briefly. Offer Undo when the action is reversible.',
      hosts: ['Contact', 'Feature Flags'], aliases: 'Toast Snackbar notification undo',
      code: '<Toast message="Address copied" onClose={dismiss} />', related: ['selection', 'dialog'],
    },
    spinner: {
      title: 'Loading indicator', summary: 'Show the four-dot indicator while the duration is unknown.',
      hosts: ['Blog', 'Settings', 'Shop'], aliases: 'LoadingDots spinner animation',
      code: '<LoadingDots size={32} />', related: ['progress', 'empty'],
    },
    progress: {
      title: 'Progress', summary: 'Communicate a known amount with a line or ring. Omit the value for an ongoing request.',
      hosts: ['Blog', 'Feature Flags'], aliases: 'CircularProgress LinearProgress selection',
      code: '<LinearProgress label="Loading articles" />\n<CircularProgress label="Selected items" value={count} max={total} />', related: ['spinner', 'selection'],
    },
    empty: {
      title: 'Empty states', summary: 'Explain the missing result and offer a relevant next step.',
      hosts: ['Blog', 'Shop', 'Feature Flags'], aliases: 'EmptyState no results error retry',
      code: '<EmptyState label="No posts found" action={<Button onClick={clear}>Clear filters</Button>} />', related: ['search-field'],
    },
    suggestions: {
      title: 'Suggestions', summary: 'Offer a contextual action that can be dismissed. Dismissing this sample leaves your preferences alone.',
      hosts: ['Home', 'Settings'], requires: 'sesl', aliases: 'SuggestionCard DiscordSuggestion',
      code: '<DiscordSuggestion preview />', related: ['button', 'toast'],
    },
  },
  Navigation: {
    'app-bar': {
      title: 'Navigation bars', summary: 'Select a tab to compare the labelled and compact styles.',
      hosts: ['Settings', 'Blog', 'Contact'], aliases: 'App bar TopAppBar MobileNavTab bottom navigation compact tabs',
      code: '<MobileNavTab href="/" isSelected={active === "/"}>\n  <HomeIcon selected={active === "/"} />\n  <span className="mobile-nav-label">Home</span>\n</MobileNavTab>', related: ['button', 'menu', 'motion'],
    },
    tabs: {
      title: 'Tabs', summary: 'Use the arrow keys to try labelled and icon-only tabs.',
      hosts: ['Settings'], requires: 'sesl', aliases: 'Subtabs colour editor TabLayout IconTabs icon only',
      code: '<Subtabs label="Colour input" options={options} value={tab} onChange={setTab}>\n  {panel}\n</Subtabs>\n<IconTabs label="View" items={views} value={view} onChange={setView} />', related: ['radio-group'],
    },
    'search-field': {
      title: 'Search', summary: 'The blog, reader and flags share the input and clear action. Each page supplies its own filters or results.',
      hosts: ['Blog', 'Reader', 'Feature Flags'], aliases: 'SearchPlate SearchField BlogSearchControl SearchView find',
      code: '<SearchPlate label="Search flags" placeholder="Search flags" value={query} onChange={setQuery} />', related: ['chip-group', 'edit-text'],
    },
  },
  Patterns: {
    'switch-screen-row': {
      title: 'Split rows', summary: 'Open the row to adjust strength in a sheet. The trailing switch works independently.',
      hosts: ['Settings'], requires: 'sesl', aliases: 'Blur effects BlurPreference display controls SwitchScreenRow SwitchScreenPreference sheet BottomSheetDialog',
      guidance: 'SwitchScreenRow has separate targets for the label and switch. The label opens ConfirmDialog as a sheet. SeekBarPreference and CheckboxRow edit a draft until you choose Apply.',
      code: '<BlurPreference preview />', related: ['switch', 'slider', 'checkbox-row', 'dialog'],
    },
    override: {
      title: 'Feature flag overrides', summary: 'Keep reset and toggle actions separate. A dimmed switch inherits the cloud setting.',
      hosts: ['Feature Flags'], requires: 'sesl', aliases: 'OverrideControl ClearButton Switch reset inherited',
      code: '<OverrideControl flagKey="preview" label={label} labelledBy={labelId}\n  state={state} baseline onSelect={setState} />', related: ['switch', 'section', 'selection'],
    },
    selection: {
      title: 'Multiple selection', summary: 'Select, filter, remove and undo. The preview uses the same selection toolbar and actions as Feature Flags.',
      hosts: ['Feature Flags'], requires: 'sesl', aliases: 'SelectionPanel SelectionToolbar multi select',
      code: '<SelectionPanel options={options} label="Select options" action="Remove selected" onApply={remove} />', related: ['checkbox-row', 'toast', 'progress'],
    },
    filmstrip: {
      title: 'Filmstrip', summary: 'Drag across thumbnails to preview images. The article lightbox uses the rail on its own.',
      hosts: ['Reader'], aliases: 'Filmstrip Gallery image viewer lightbox',
      code: '<Filmstrip railOnly label="Article images" items={items} value={index} onChange={setIndex} />', related: ['slideshow'],
    },
    slideshow: {
      title: 'Slideshow', summary: 'Move between inline slides by dragging or using the previous and next actions.',
      hosts: ['Reader'], aliases: 'NativeSlideshow carousel',
      code: '<NativeSlideshow slides={slides} />', related: ['filmstrip'],
    },
  },
  Foundations: {
    colours: {
      title: 'Colour tokens', summary: 'Inspect semantic roles in the active theme. Select a swatch to copy its resolved colour.',
      hosts: ['Settings'], aliases: 'color colour tokens palette accent surface theme',
      code: 'color: var(--sesl-text1);\nbackground: var(--sesl-content-surface);', tokens: ['--sesl-text1', '--sesl-content-surface', '--sesl-sys-primary'], related: ['typography', 'geometry'],
    },
    typography: {
      title: 'Typography', summary: 'Text styles for pages, lists, controls and dialogs.',
      hosts: ['Settings', 'Contact', 'Reader'], aliases: 'font heading text caption list label',
      guidance: 'These roles apply to interface text. Article headings and body copy follow a separate editorial type scale.',
      code: '<span className="sesl-type-list-label">List label</span>', tokens: ['--sesl-type-list-label', '--sesl-type-caption'], related: ['type-lab', 'animated-text'],
    },
    geometry: {
      title: 'Spacing and shape', summary: 'Inspect the list insets, divider and corner radius on a real preference group.',
      hosts: ['Settings', 'Contact'], aliases: 'radii radius corners spacing surface padding',
      code: '<ItemGroup>\n  <InformationRow label="Appearance" />\n  <NavigationRow label="Settings" href="/settings" />\n</ItemGroup>',
      tokens: ['--sesl-list-padding-start', '--sesl-list-padding-end', '--sesl-list-divider-inset', '--ui-radius-group'], related: ['section', 'colours'],
    },
    motion: {
      title: 'Motion and icons', summary: 'Press an action to see its recoil and icon feedback. Motion follows your system preference.',
      hosts: ['Contact', 'Blog'], aliases: 'PressFeedback IconMotion One UI Icons animation',
      code: '<Button emphasis="low" onClick={copyEmail}>\n  <Copy data-icon-motion="copy" aria-hidden="true" />Copy address\n</Button>',
      tokens: ['--sesl-duration-recoil-press', '--sesl-duration-recoil-release', '--sesl-ease-standard'], related: ['button', 'app-bar'],
    },
    'animated-text': {
      title: 'Animated text', summary: 'Hover or drag across regular, inverse and Home hero text.',
      hosts: ['Home', 'Reader'], aliases: 'AnimatedText variable font weight hero title condense',
      code: '<AnimatedText text="Hero title" inverse condenseOnHover />', related: ['type-lab', 'motion'],
    },
  },
  'Site examples': {
    cards: {
      title: 'Content cards', summary: 'Compare the product, article and carousel layouts with sample content.',
      hosts: ['Shop', 'Blog', 'Home'], aliases: 'ShopContentCard BlogContentCard CarouselContentCard',
      code: '<ShopContentCard product={product} />\n<BlogContentCard post={post} />', related: ['geometry', 'motion'],
    },
    'activity-cards': {
      title: 'Activity cards', summary: 'Simulated game and music sessions use the same artwork and playback controls as Home.',
      hosts: ['Home'], aliases: 'ActivityCards games Spotify Steam Xbox',
      code: '<ActivityCards activities={activities} now={now} />', related: ['profile'],
    },
    profile: {
      title: 'Profile and music', summary: 'Switch between Discord status and Rich Presence alongside the clock and Spotify rankings. Activity is simulated.',
      hosts: ['Home'], aliases: 'LocalTime DiscordStatus SpotifyMusic ActivityCards Discord Rich Presence availability artwork privacy timers',
      code: '<LocalTime />\n<ActivityCards activities={activities.map(publicActivity)} now={now} idle={<DiscordStatus profile={profile} />} />\n<SpotifyMusic rankings={rankings} />',
      related: ['activity-cards'],
    },
    'now-bar': {
      title: 'Now Bar', summary: 'Swipe up or down to switch simulated activities. Tap a card to expand it.',
      hosts: ['Home'], requires: 'nowBar', aliases: 'HomeNowBar live activity',
      code: '<NowBarDemo inline />', related: ['activity-cards'],
    },
  },
  'Type Lab': {
    'type-lab': {
      title: 'One UI Sans Flex', summary: 'Edit a specimen, adjust the axes and copy the resulting CSS. Changes are local to this tool.',
      hosts: ['Home', 'Settings'], requires: 'flex', aliases: 'font playground variable type specimen OpenType',
      code: 'font-family: var(--one-ui-sans), sans-serif;', related: ['typography', 'animated-text'],
    },
  },
  Experimental: {
    'icon-tabs': {
      title: 'Icon-only tabs', summary: 'Try the icon choices with arrow keys. This example uses radio group semantics.',
      hosts: [], aliases: 'IconTabs radio', code: '<IconTabs label="View" items={views} value={view} onChange={setView} />', related: ['tabs'],
    },
    'expandable-action-row': {
      title: 'Expandable action rows', summary: 'Open a sample contact. All actions are simulated.',
      hosts: [], aliases: 'ExpandableActionRow contacts',
      code: '<ExpandableActionRow label="Alex" actions={actions} expanded={open} onChange={setOpen} />', related: ['expandable'],
    },
  },
} satisfies Record<string, Record<string, Entry>>;

export type ExampleId = { [K in keyof typeof catalogue]: keyof typeof catalogue[K] }[keyof typeof catalogue];
export type Example = Entry & { slug: ExampleId; group: string; native?: string };
export const examples: Example[] = Object.entries(catalogue).flatMap(([group, items]) =>
  Object.entries(items).map(([slug, item]) => ({
    ...item, slug: slug as ExampleId, group, native: nativeIndex.find(entry => entry.slug === slug)?.native,
  })));
