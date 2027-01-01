'use client';

import type { ComponentProps } from 'react';
import { Slider } from '@thatjoshguy/oneui';

/** The surrounding preference, editor or demo owns the inset. */
export function SeekBar(props: ComponentProps<typeof Slider>) {
  return <Slider inset={false} className="ui-seek" format={String} {...props} />;
}
