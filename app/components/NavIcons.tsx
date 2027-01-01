import { Home, Apps, Shopping, Contact } from '@thatjoshguy/oneui-icons';

// Blog icon doesn't have a direct match in the package, keeping custom SVG
export function BlogIcon({ selected }: { selected: boolean }) {
  return (
    <svg data-icon-motion="book" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <g><path transform="translate(.25 -.25)" fill={selected ? "var(--primary)" : "var(--secondary)"} d="M16 4C17.3807 4 18.5 5.1193 18.5 6.5V18C18.5 19.3805 17.3807 20.5 16 20.5H7.5C6.1193 20.5 5 19.3805 5 18V16.6758C5.04072 16.6826 5.08233 16.6875 5.125 16.6875H7.56738L7.64453 16.6836C8.02265 16.6451 8.31738 16.3258 8.31738 15.9375C8.31738 15.5492 8.02265 15.2299 7.64453 15.1914L7.56738 15.1875H5.125C5.08239 15.1875 5.04067 15.1914 5 15.1982V12.9883C5.04072 12.9951 5.08233 13 5.125 13H7.56738L7.64453 12.9961C8.02265 12.9576 8.31738 12.6383 8.31738 12.25C8.31738 11.8617 8.02265 11.5424 7.64453 11.5039L7.56738 11.5H5.125C5.08239 11.5 5.04067 11.5039 5 11.5107V9.30078C5.04072 9.30763 5.08233 9.3125 5.125 9.3125H7.56738L7.64453 9.30859C8.02265 9.27012 8.31738 8.95077 8.31738 8.5625C8.31738 8.17423 8.02265 7.85488 7.64453 7.81641L7.56738 7.8125H5.125C5.08239 7.8125 5.04067 7.81642 5 7.82324V6.5C5 5.1193 6.1193 4 7.5 4H16Z" /></g>
    </svg>
  );
}

export function HomeIcon({ selected }: { selected: boolean }) {
  return <Home data-icon-motion="home" size={24} color={selected ? "var(--primary)" : "var(--secondary)"} />;
}

export function WorkIcon({ selected }: { selected: boolean }) {
  return <Apps data-icon-motion="apps" size={24} color={selected ? "var(--primary)" : "var(--secondary)"} />;
}

export function ShopIcon({ selected }: { selected: boolean }) {
  return <Shopping data-icon-motion="cart" size={24} color={selected ? "var(--primary)" : "var(--secondary)"} />;
}

export function ContactIcon({ selected }: { selected: boolean }) {
  return <Contact data-icon-motion="contact" size={24} color={selected ? "var(--primary)" : "var(--secondary)"} />;
}

const destinations = [
  { href: '/', label: 'Home', Icon: HomeIcon },
  { href: '/shop', label: 'Shop', Icon: ShopIcon },
  { href: '/blog', label: 'Blog', Icon: BlogIcon },
  { href: '/contact', label: 'Contact', Icon: ContactIcon },
];

export function navigationItems(pathname: string | null, showBlog: boolean) {
  return destinations.filter(({ href }) => showBlog || href !== '/blog').map(({ href, label, Icon }) => ({
    href, label,
    matchesPath: pathname === href || (href === '/blog' && !!pathname?.startsWith('/blog/')),
    icon: (selected: boolean) => <Icon selected={selected} />,
  }));
}
