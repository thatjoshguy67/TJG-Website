import type { Metadata } from 'next';
import EmptyState from './components/ui/EmptyState';
import { LinkButton } from './components/ui/Button';
import { Error as ErrorIcon, Home } from '@thatjoshguy/oneui-icons';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found | That Josh Guy',
  description: 'The page you were looking for could not be found.',
};

export default function NotFound() {
  return (
    <div className={styles.page}>
      <section className={styles.stage} aria-labelledby="not-found-title">
        <div className={styles.hero}>
          <div className={styles.errorIcon} aria-hidden="true">
            <ErrorIcon size={100} color="currentColor" />
          </div>

          <EmptyState heading="h1" id="not-found-title" label="Error 404"
            description="This page probably doesn’t exist, or there’s a typo in the URL. Double-check it, or go back home."
            action={<LinkButton href="/"><Home data-icon-motion="home" size={24} color="currentColor" />Go home</LinkButton>}
          />
        </div>
      </section>
    </div>
  );
}
