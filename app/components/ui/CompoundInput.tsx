import { useId, useLayoutEffect, useRef, type InputHTMLAttributes } from 'react';
import { useSesl } from '../ThemeProvider';

type Props = InputHTMLAttributes<HTMLInputElement> & { type: 'radio' | 'checkbox'; mixed?: boolean };

/** Native controls own focus, form submission and arrow-key navigation. */
export function CompoundInput({ mixed = false, ...props }: Props) {
  const sesl = useSesl();
  const input = useRef<HTMLInputElement>(null);
  const icon = useRef<SVGSVGElement>(null);
  const id = useId();
  const active = !!props.checked || mixed;
  const previous = useRef(active);
  const radio = props.type === 'radio';
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
    if (previous.current === active) return;
    previous.current = active;
    if (!icon.current?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const recoil = icon.current.animate([
      { transform: 'scale(1)', easing: 'cubic-bezier(.5,0,.82,1)' },
      { transform: 'scale(.8)', offset: 133 / 283, easing: 'cubic-bezier(.1,0,.12,1)' },
      { transform: 'scale(1)' },
    ], { duration: 283, direction: active ? 'normal' : 'reverse' });
    return () => recoil.cancel();
  }, [active, mixed]);
  if (!sesl) return <input {...props} ref={input} />;
  return <span className="ui-compound">
    <input {...props} ref={input} className={radio ? 'ui-radio' : 'ui-check'} />
    <svg ref={icon} width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <circle className="ui-compound-off" cx="16" cy="16" r="9" fill="none" strokeWidth="1.5" />
      {radio ? <>
        <circle className="ui-compound-on" cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle className="ui-compound-dot" cx="16" cy="16" r="5" fill="currentColor" />
      </> : <>
        <mask id={id}>
          <rect width="32" height="32" fill="white" />
          <path d={mixed ? 'M11 16h10' : 'M11.5 16l3.2 3.2 6-6.5'} pathLength="1" stroke="black"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </mask>
        <circle className="ui-compound-on" cx="16" cy="16" r="10" fill="currentColor" mask={`url(#${id})`} />
      </>}
    </svg>
  </span>;
}
