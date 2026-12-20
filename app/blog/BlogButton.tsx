import { opensExternally } from '../../lib/contentUrls';
import {
  Add,
  Apps,
  ArrowRight,
  Document,
  Download,
  Figma,
  Github,
  Link,
  Open,
  Refresh,
  Shopping,
  Youtube,
} from '@thatjoshguy/oneui-icons';
import { LinkButton } from '../components/ui/Button';
import { sanitizeBlogButtonHref } from '../../lib/sanitizeBlogButtonHref';

type BlogButtonIcon = React.ComponentType<{ size?: string | number; color?: string }>;

const BLOG_BUTTON_ICONS: Record<string, BlogButtonIcon> = {
  Add,
  Apps,
  ArrowRight,
  Document,
  Download,
  Figma,
  Github,
  GitHub: Github,
  Link,
  Open,
  Refresh,
  Shopping,
  Youtube,
  YouTube: Youtube,
};

interface BlogButtonProps {
  label: string;
  href: string;
  iconName?: string;
}

export default function BlogButton({ label, href, iconName }: BlogButtonProps) {
  const IconComponent = iconName ? BLOG_BUTTON_ICONS[iconName] : null;
  const resolvedHref = sanitizeBlogButtonHref(href);

  return (
    <div className="blog-button-wrapper">
      <LinkButton href={resolvedHref} target={opensExternally(resolvedHref) ? '_blank' : undefined} rel="noopener noreferrer">
        {IconComponent && <IconComponent data-icon-motion={iconName?.toLowerCase()} size={20} color="currentColor" />}
        <span>{label}</span>
      </LinkButton>
    </div>
  );
}
