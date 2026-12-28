import Image from 'next/image';

const layers = [
  { theme: 'light', position: 'left', width: 1637, height: 1603, rx: 318.5, ry: 301.5, color: '#C6E0FF', blur: 250 },
  { theme: 'light', position: 'center', width: 1637, height: 1603, rx: 318.5, ry: 301.5, color: '#C6F4FF', blur: 250 },
  { theme: 'light', position: 'right', width: 1624, height: 1716, rx: 312, ry: 358, color: '#9EE1F8', blur: 250 },
  { theme: 'dark', position: 'left', width: 1777, height: 1743, rx: 318.5, ry: 301.5, color: '#184172', blur: 285 },
  { theme: 'dark', position: 'center', width: 1777, height: 1743, rx: 318.5, ry: 301.5, color: '#095060', blur: 285 },
  { theme: 'dark', position: 'right', width: 1764, height: 1856, rx: 312, ry: 358, color: '#1E4958', blur: 285 },
];

/** Each image owns its SVG filter resource. Inline SVG filters can stop painting
 * in high-DPI WebKit; the image decoder paints the same geometry reliably.
 * Data URLs retain the server-rendered reveal without extra image requests. */
const images = layers.map(layer => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${layer.width}" height="${layer.height}" viewBox="0 0 ${layer.width} ${layer.height}" preserveAspectRatio="none" fill="none"><defs><filter id="blur" x="0" y="0" width="${layer.width}" height="${layer.height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${layer.blur}"/></filter></defs><ellipse cx="${layer.width / 2}" cy="${layer.height / 2}" rx="${layer.rx}" ry="${layer.ry}" fill="${layer.color}" filter="url(#blur)"/></svg>`;
  return { ...layer, src: `data:image/svg+xml,${encodeURIComponent(svg)}` };
});

export default function LegacyHomeMesh() {
  return <div className="hero-mesh" aria-hidden="true">
    {images.map(layer => <Image key={`${layer.theme}-${layer.position}`}
      className={`hero-mesh-layer hero-mesh-${layer.theme} hero-mesh-${layer.theme}-${layer.position}`}
      src={layer.src} width={layer.width} height={layer.height} alt="" loading="eager" unoptimized draggable={false} />)}
  </div>;
}
