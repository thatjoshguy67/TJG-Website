'use client';

import { ClearButton } from '../../components/ui/Controls';
import Switch from '../../components/Switch';

export type OverrideState = 'cloud' | 'on' | 'off';

export default function OverrideControl({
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
