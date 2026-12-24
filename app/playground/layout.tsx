import { routeMetadata } from '../../lib/routeMetadata';

export function generateMetadata() {
  return routeMetadata('/playground', 'Component Playground', 'Internal component and typography testing.', true);
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
