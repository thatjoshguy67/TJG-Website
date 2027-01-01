import { notFound, redirect } from 'next/navigation';
import Playground from '../page';
import { examples } from '../catalogue';

export default async function ExamplePage({ params, searchParams }: {
  params: Promise<{ example: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { example } = await params;
  if (example === 'presence') {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(await searchParams)) {
      if (typeof value === 'string') query.set(key, value);
    }
    query.set('view', 'presence');
    redirect('/playground/profile?' + query);
  }
  if (example !== 'all' && !examples.some(item => item.slug === example)) notFound();
  return <Playground />;
}
