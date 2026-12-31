"use client";
import { localPreferences } from '../../../lib/browserStorage';

import { useSearchParams } from "next/navigation";
import { useState, useLayoutEffect, useEffect, useCallback, useRef, Suspense } from "react";
import { LoadingDots } from "../../components/LoadingAnim";
import TopAppBar, { TopAppBarTextAction } from "../../components/TopAppBar";
import { useSesl } from '../../components/ThemeProvider';
import { SelectionActions, SelectionToolbar, useSelection, useSelectionPress } from '../../components/ui/Selection';
import { useOverlayDismiss } from '../../components/ui/useOverlayDismiss';
import { ClearButton, EditText } from '../../components/ui/Controls';
import { MultiSelectPreference } from '../../components/ui/Preferences';
import { ChipGroup } from '../../components/ui/ChipGroup';
import { Button } from '../../components/ui/Button';
import { searchMatches } from '../../components/SearchMatches';
import EmptyState from '../../components/ui/EmptyState';
import { SettingsOutline, Text, Hashtag } from '@thatjoshguy/oneui-icons';
import { useSearchSuggestions } from '../../components/ui/useSearchSuggestions';
import SearchPlate from '../../components/ui/SearchPlate';
import { changeList, ListMotion, useListQuery } from '../../components/ui/ListMotion';
import Toast from '../../components/Toast';
import Switch from "../../components/Switch";
import { ActionRow, Caption, CheckboxRow, ChoiceRow, InformationRow, ItemSection } from "../../components/ui/Rows";
import PageTransition from "../../components/ui/PageTransition";
import GoToTop from "../../components/ui/GoToTop";
import type { FlagDef, FlagCatalog } from '../../../lib/flagCatalog';

const flagIcons = { boolean: SettingsOutline, string: Text, number: Hashtag };
const flagTypes = [
  { value: 'boolean', label: 'Switches' },
  { value: 'string', label: 'Text and choices' },
  { value: 'number', label: 'Numbers' },
] as const;

const FLAG_COOKIE_PREFIX = 'ff-';
const FLAG_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const CONTENT_PREVIEW: FlagDef = {
  key: 'blog-content-edition',
  name: 'Blog content',
  description: 'Preview normal or college posts on this browser. Auto follows the site hostname.',
  type: 'string',
  defaultValue: 'auto',
  options: [
    { value: 'auto', label: 'Auto (site default)' },
    { value: 'normal', label: 'Normal' },
    { value: 'college', label: 'College' },
  ],
};

type OverrideState = 'cloud' | 'on' | 'off';
const CLOUD_VALUE = '\u0000cloud';

function getCookieValue(key: string, cookieString: string): string | null {
  const cookieName = FLAG_COOKIE_PREFIX + key;
  const match = cookieString.split('; ').find(c => c.startsWith(cookieName + '='));
  if (!match) return null;
  try { return decodeURIComponent(match.split('=').slice(1).join('=')); } catch { return null; }
}

function getBooleanCookieOverride(key: string, cookieString: string): OverrideState {
  const value = getCookieValue(key, cookieString);
  if (value !== 'true' && value !== 'false') return 'cloud';
  return value === 'true' ? 'on' : 'off';
}

function subscribeToOverrides(onChange: () => void) {
  window.addEventListener('flag-overrides-changed', onChange);
  window.addEventListener('focus', onChange);
  return () => {
    window.removeEventListener('flag-overrides-changed', onChange);
    window.removeEventListener('focus', onChange);
  };
}
const filters = ['All', 'Overridden', 'Default'] as const;
const notifyOverridesChanged = () => window.dispatchEvent(new Event('flag-overrides-changed'));

function setCookieOverride(key: string, state: OverrideState) {
  const cookieName = FLAG_COOKIE_PREFIX + key;
  if (state === 'cloud') {
    document.cookie = `${cookieName}=; path=/; max-age=0`;
    if (key === 'blog-enabled') {
      localPreferences.removeItem('college-blogs-enabled');
      window.dispatchEvent(new Event('college-blogs-disabled'));
    }
  } else {
    const value = state === 'on' ? 'true' : 'false';
    document.cookie = `${cookieName}=${value}; path=/; max-age=${FLAG_COOKIE_MAX_AGE}`;
    if (key === 'blog-enabled') {
      if (state === 'on') {
        localPreferences.setItem('college-blogs-enabled', 'true');
        window.dispatchEvent(new Event('college-blogs-enabled'));
      } else {
        localPreferences.removeItem('college-blogs-enabled');
        window.dispatchEvent(new Event('college-blogs-disabled'));
      }
    }
  }
}

function setStringCookieOverride(key: string, value: string | null) {
  const cookieName = FLAG_COOKIE_PREFIX + key;
  if (value === null) {
    document.cookie = `${cookieName}=; path=/; max-age=0`;
  } else {
    document.cookie = `${cookieName}=${encodeURIComponent(value)}; path=/; max-age=${FLAG_COOKIE_MAX_AGE}`;
  }
}

function OverrideControl({
  flagKey,
  labelledBy,
  label,
  state,
  baseline,
  onSelect,
}: {
  flagKey: string;
  labelledBy: string;
  label: string;
  state: OverrideState;
  baseline: boolean;
  onSelect: (next: OverrideState) => void;
}) {
  const isOverriding = state !== 'cloud';
  const isOn = state === 'cloud' ? baseline : state === 'on';

  const handleToggleChange = () => {
    onSelect(isOn ? 'off' : 'on');
  };

  return (
    <div className="flag-controls">
      <ClearButton label={`Revert ${label} to cloud value`} hidden={!isOverriding} onClear={() => onSelect('cloud')} />
      <Switch
        id={`flag-toggle-${flagKey}`}
        checked={isOn}
        onChange={() => handleToggleChange()}
        ariaLabelledBy={labelledBy}
        asLabel
        style={{ opacity: state === 'cloud' ? 0.4 : 1, transition: 'opacity 0.15s ease-out', cursor: 'pointer' }}
      />
    </div>
  );
}

function StringOverrideControl({
  flagKey,
  labelledBy,
  label,
  value,
  defaultValue,
  valueType,
  onChange,
  onClear,
}: {
  flagKey: string;
  labelledBy: string;
  label: string;
  value: string | null;
  defaultValue: string;
  valueType: 'string' | 'number';
  onChange: (value: string) => void;
  onClear: () => void;
}) {
  const isOverriding = value !== null;
  const [inputValue, setInputValue] = useState(value ?? '');
  const [error, setError] = useState<string>();

  const commitValue = (input: HTMLInputElement) => {
    const trimmed = inputValue.trim();
    if (input.validity.badInput || (valueType === 'number' && trimmed && !Number.isFinite(Number(trimmed)))) {
      setError('Enter a valid number');
      return;
    }
    if (trimmed && trimmed !== value) {
      onChange(trimmed);
    } else if (!trimmed && isOverriding) {
      onClear();
    }
  };

  return (
    <div className="flag-controls">
      <ClearButton label={`Revert ${label} to cloud value`} hidden={!isOverriding}
        onClear={() => { setInputValue(''); setError(undefined); onClear(); }} />
      <EditText label={label} error={error} id={`flag-string-${flagKey}`} aria-labelledby={labelledBy}
        type={valueType === 'number' ? 'number' : 'text'} step={valueType === 'number' ? 'any' : undefined}
        value={inputValue} placeholder={defaultValue} onBlur={event => commitValue(event.currentTarget)}
        onChange={event => { setInputValue(event.target.value); setError(undefined); }}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }} />
    </div>
  );
}

function FeatureFlagsContent({ catalog }: { catalog: FlagCatalog }) {
  const flags = [...catalog.flags, CONTENT_PREVIEW];
  const searchParams = useSearchParams();
  const from = searchParams.get('from') || '/settings';
  const [cookieString, setCookieString] = useState('');
  const [showSelectionHint, setShowSelectionHint] = useState(false);
  useEffect(() => {
    const sync = () => {
      setCookieString(document.cookie);
      setShowSelectionHint(false);
    };
    sync();
    return subscribeToOverrides(sync);
  }, []);
  const booleanOverrides = Object.fromEntries(flags.filter(flag => flag.type === 'boolean')
    .map(flag => [flag.key, getBooleanCookieOverride(flag.key, cookieString)]));
  const stringOverrides = Object.fromEntries(flags.filter(flag => flag.type !== 'boolean')
    .map(flag => [flag.key, getCookieValue(flag.key, cookieString)]));

  const handleBooleanSelect = useCallback((key: string, next: OverrideState) => {
    setCookieOverride(key, next);
    notifyOverridesChanged();
  }, []);

  const handleStringChange = useCallback((key: string, value: string) => {
    setStringCookieOverride(key, value);
    notifyOverridesChanged();
  }, []);

  const handleStringClear = useCallback((key: string) => {
    setStringCookieOverride(key, null);
    notifyOverridesChanged();
  }, []);

  const sesl = useSesl();
  const [undo, setUndo] = useState<{ run: () => void } | null>(null);
  const overrides = flags.filter(flag => flag.type === 'boolean'
    ? booleanOverrides[flag.key] !== 'cloud' : stringOverrides[flag.key] !== null);

  const panel = useRef<HTMLDivElement>(null);
  const toolbarAction = useRef<HTMLButtonElement>(null);
  const [selecting, setSelecting] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<typeof filters[number] | 'Selected'>('All');
  const selection = useSelection(overrides.map(flag => flag.key));
  const { selected } = selection;
  const types = flagTypes.filter(option => flags.some(flag => flag.type === option.value));
  const [typeFilter, setTypeFilter] = useState<FlagDef['type'][] | null>(null);
  const term = useListQuery(query);
  const visible = flags.filter(flag => {
    if (sesl && typeFilter && !typeFilter.includes(flag.type)) return false;
    if (term && !flag.name.toLowerCase().includes(term) && !flag.description.toLowerCase().includes(term)) return false;
    if (filter === 'Selected') return selected.includes(flag.key);
    if (filter === 'All') return true;
    return overrides.includes(flag) === (filter === 'Overridden');
  });
  const suggestions = useSearchSuggestions(query, !selecting && query.trim().toLowerCase() === term ? visible : [], setQuery, 'flags',
    types.map(({ label, value }) => ({
      id: value, label, icon: flagIcons[value], selected: !!typeFilter?.includes(value),
      select() {
        const next = typeFilter?.includes(value) ? typeFilter.filter(type => type !== value) : [...(typeFilter ?? []), value];
        setTypeFilter(next.length && next.length < types.length ? next : null);
      },
    })));
  const filtered = !!term || !!typeFilter || filter !== 'All';
  // WebKit can clamp scrollY to zero while the old controls are detached.
  // Restore in the same commit and only for mode changes, never for filtering.
  const modeScroll = useRef<number | null>(null);
  const focusToolbar = useRef(false);
  function start(key?: string) {
    if (!overrides.length) {
      setShowSelectionHint(true);
      return;
    }
    modeScroll.current = window.scrollY;
    focusToolbar.current = !key;
    if (key) selection.toggle([key], true);
    if (filter === 'Default') setFilter('Overridden');
    if (!key && typeFilter && !overrides.some(flag => typeFilter.includes(flag.type))) setTypeFilter(null);
    setSelecting(true);
  }
  const press = useSelectionPress(start, selection, selecting, { label: 'Reset', run: key => reset([key]) });
  const selectable = visible.filter(flag => overrides.includes(flag)).map(flag => flag.key);
  useEffect(() => {
    if (!selecting) return;
    function selectVisible(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'a') return;
      if (document.querySelector('dialog[open]') || (event.target instanceof Element &&
        event.target.closest('textarea, input:not([type=checkbox]), [contenteditable]'))) return;
      event.preventDefault();
      selection.toggle(selectable, true);
    }
    window.addEventListener('keydown', selectVisible);
    return () => window.removeEventListener('keydown', selectVisible);
  }, [selectable, selecting, selection]);
  function finish() {
    modeScroll.current = window.scrollY;
    setSelecting(false);
    selection.clear();
    if (filter === 'Selected') setFilter('Overridden');
  }
  useOverlayDismiss(selecting, panel, finish);
  useLayoutEffect(() => {
    const top = modeScroll.current;
    if (top === null) return;
    modeScroll.current = null;
    if (!selecting || focusToolbar.current) toolbarAction.current?.focus({ preventScroll: true });
    if (window.scrollY !== top) window.scrollTo({ top, behavior: 'instant' });
    const group = panel.current?.querySelector('.feature-flags');
    if (group && !selecting) {
      group.setAttribute('data-restored', '');
      const timer = setTimeout(() => group.removeAttribute('data-restored'), 280);
      return () => { clearTimeout(timer); group.removeAttribute('data-restored'); };
    }
  }, [selecting]);

  function reset(keys: string[]) {
    changeList(() => resetOverrides(keys));
  }
  function resetOverrides(keys: string[]) {
    const changed = overrides.filter(flag => keys.includes(flag.key));
    for (const flag of changed) {
      if (flag.type === 'boolean') setCookieOverride(flag.key, 'cloud');
      else setStringCookieOverride(flag.key, null);
    }
    notifyOverridesChanged();
    if (selecting) finish();
    if (sesl) setUndo({ run() {
      for (const flag of changed) {
        // A later manual edit takes precedence over Undo.
        if (getCookieValue(flag.key, document.cookie) !== null) continue;
        if (flag.type === 'boolean') setCookieOverride(flag.key, booleanOverrides[flag.key]);
        else setStringCookieOverride(flag.key, stringOverrides[flag.key]);
      }
      notifyOverridesChanged();
    } });
  }

  return (
    <>
      <div ref={panel} className={selecting ? "main-content ui-selection ui-flag-selection" : "main-content"}>
        <TopAppBar
          title="Feature Flags"
          subtitle={`${overrides.length} local override${overrides.length === 1 ? '' : 's'}`}
          backHref={from}
          actions={sesl && <TopAppBarTextAction ref={toolbarAction} id="select-overrides"
            aria-label="Select overrides" onClick={() => start()}>Select</TopAppBarTextAction>}
          contextualControls={selecting ? <>
            <SelectionToolbar appBar selection={selection} visible={selectable} />
            <TopAppBarTextAction ref={toolbarAction} onClick={finish}>Cancel</TopAppBarTextAction>
          </> : null}
        />
        <Caption>Override this site’s Vercel feature flags locally. Changes take effect on the next page load. Overrides are stored as cookies and do not affect other users.</Caption>
        {sesl && <div className="ui-flag-filters">
          <ChipGroup label="Filter flags" value={filter} options={selecting ? [...filters, 'Selected'] : filters}
            onChange={next => changeList(() => setFilter(next))} />
        </div>}
        {sesl && types.length > 1 && <MultiSelectPreference label="Flag types" allLabel="All types" options={types}
          value={typeFilter ?? types.map(option => option.value)}
          onChange={next => changeList(() => setTypeFilter(next.length === types.length ? null : next))} />}
        <ItemSection {...(sesl ? press : {})} className="feature-flags" title="Flags"
          summary={sesl && filtered ? <span role="status">{visible.length} of {flags.length} flags</span> : undefined}
          headerAction={sesl && filtered && <Button emphasis="low" onClick={() => {
            setQuery('');
            setTypeFilter(null);
            setFilter('All');
          }}>Clear filters</Button>}
          caption={<span role="status">{catalog.source === 'vercel'
          ? 'Values loaded from Vercel for this environment.'
          : catalog.source === 'unavailable'
            ? 'Vercel is temporarily unavailable. Showing application defaults.'
            : 'Vercel is not configured. Showing application defaults.'}</span>}>
          {!visible.length && <EmptyState compact label={filter === 'Selected' && !selected.length ? 'Nothing selected' : 'No matching flags'} />}
          {visible.map(flag => <ListMotion key={flag.key} id={`flag-${flag.key}`}>{renderFlag(flag)}</ListMotion>)}
        </ItemSection>
        {selecting && !!selected.length && <SelectionActions count={selected.length} total={overrides.length} action="Reset selected" clear={() => {
          selection.clear();
          if (filter === 'Selected') setFilter('Overridden');
        }} apply={() => reset(selected)} />}
        {showSelectionHint && <Toast message="Change a flag first to select overrides." onClose={() => setShowSelectionHint(false)} />}
        {undo && <Toast message="Overrides reset" action={{ label: 'Undo', run: () => changeList(undo.run) }} onClose={() => setUndo(null)} />}
        {!selecting && overrides.length > 0 && (
          <ItemSection>
            <ActionRow onClick={() => reset(overrides.map(flag => flag.key))} data-tone="destructive" label="Reset all overrides" description="Restore all flags to their cloud values" />
          </ItemSection>
        )}
        <div className="section-header" />
      </div>
      {!selecting && <GoToTop />}
      {sesl && <SearchPlate layout="screen" {...suggestions} semanticHint label="Search flags" placeholder="Search flags" value={query} onChange={setQuery} />}
    </>
  );

  function renderFlag(flag: FlagDef) {
    const labelId = `flag-label-${flag.key}`;
    const overridden = overrides.includes(flag);
    const label = <span id={labelId} data-select-key={sesl && overridden ? flag.key : undefined}>{searchMatches(flag.name, term)}</span>;
    const baseline = `${flag.key === CONTENT_PREVIEW.key ? 'Site default' : flag.source === 'vercel' ? 'Cloud value' : 'Application default'}: ${String(flag.defaultValue)}`;
    const description = <>{searchMatches(flag.description, term)}<br />{baseline}</>;
    if (selecting) {
      const option = flag.type !== 'boolean' && flag.options;
      return <CheckboxRow label={label} description={description} disabled={!overridden}
        placement={option ? 'start' : 'end'}
        value={option ? option.find(item => item.value === stringOverrides[flag.key])?.label ?? 'Default' : undefined}
        checked={selected.includes(flag.key)} onChange={checked => selection.toggle([flag.key], checked)} />;
    }
    if (flag.type !== 'boolean') {
      const value = stringOverrides[flag.key] ?? null;
      if (flag.options) {
        return <ChoiceRow menuLabel={flag.name} label={label} description={description}
          options={[{ value: CLOUD_VALUE, label: 'Default' }, ...flag.options]} value={value ?? CLOUD_VALUE}
          onChange={next => next === CLOUD_VALUE ? handleStringClear(flag.key) : handleStringChange(flag.key, next)} />;
      }
      return (
        <InformationRow label={label} description={description}
          trailing={<StringOverrideControl
              key={`${flag.key}:${JSON.stringify(value)}`}
              flagKey={flag.key}
              labelledBy={labelId}
              label={flag.name}
              value={value}
              defaultValue={flag.defaultValue}
              valueType={flag.type}
              onChange={(v) => handleStringChange(flag.key, v)}
              onClear={() => handleStringClear(flag.key)}
          />} />
      );
    }

    const state = booleanOverrides[flag.key] ?? 'cloud';
    return (
      <InformationRow label={label} description={description}
        trailing={<OverrideControl
            flagKey={flag.key}
            labelledBy={labelId}
            label={flag.name}
            state={state}
            baseline={flag.defaultValue}
            onSelect={(next) => handleBooleanSelect(flag.key, next)}
        />} />
    );
  }
}

export default function FeatureFlagsClient({ catalog }: { catalog: FlagCatalog }) {
  return (
    <PageTransition>
      <div className="page settings-page">
        <div className="page-body settings-flags-detail">
          <Suspense fallback={
            <div className="page-loading-spinner">
              <LoadingDots />
            </div>
          }>
            <FeatureFlagsContent catalog={catalog} />
          </Suspense>
        </div>
      </div>
    </PageTransition>
  );
}
