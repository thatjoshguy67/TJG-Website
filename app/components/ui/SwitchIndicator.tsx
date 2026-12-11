/** Drawing only. The host control owns focus, checked state and activation. */
export default function SwitchIndicator({ checked }: { checked: boolean }) {
  return <span className="ui-switch-indicator" data-checked={checked} aria-hidden="true"><span className="ui-switch-thumb" /></span>;
}
