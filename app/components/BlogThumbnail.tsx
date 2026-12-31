'use client';

import { thumbnailLoader } from '../../lib/thumbnailLoader';
import Image from 'next/image';
import { useState } from 'react';
import { Document } from '@thatjoshguy/oneui-icons';

export default function BlogThumbnail({ src, sizes, preload = false, loading }: {
  src: string | null;
  sizes: string;
  preload?: boolean;
  loading?: 'eager' | 'lazy';
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return <Document data-icon-motion="document" size={28} color="currentColor" />;

  return (
    <Image src={src} loader={thumbnailLoader(src)} alt="" fill sizes={sizes} preload={preload} loading={loading}
      style={{ objectFit: 'cover' }} onError={() => setFailedSrc(src)} />
  );
}
