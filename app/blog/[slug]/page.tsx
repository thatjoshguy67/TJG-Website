import { InlineWordCount } from '../WordCounter';
import { FitTitle } from '../../components/FlexTypography';
import { articleWords } from '../../../lib/richBlog/article';
import PostOutline from '../PostOutline';
import { resolvePostCanonical } from '../../../lib/contentUrls';
import { extractPostSections } from '../../../lib/fmpSections';
import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Image from "next/image";
import { fetchBlogPostBySlug, type BlogPost } from "../../../lib/blog";
import ReadingLinks from '../ReadingLinks';
import { allowsReadingTools } from '../../../lib/sanity';
import { notFound, permanentRedirect } from "next/navigation";
import LightboxClient from "../../components/LightboxClient";
import BlogContent from "../BlogContent";
import PortableTextContent from "../PortableTextContent";
import PostSearchBar from "../PostSearchBar";
import { FMP_SLUG } from "../../../lib/fmpSections";
import FmpViewWrapper from "./FmpViewWrapper";
import { getInPostSearchBarEnabled } from "../../../lib/getInPostSearchBarFlag";
import { getInPostSearchBarFmpEnabled } from "../../../lib/getInPostSearchBarFmpFlag";
import TopAppBar from "../../components/TopAppBar";
import PostActions from "../PostActions";
import { processedArticle } from "../../../lib/processedArticle";
import { portableTextToPlainText, stripHtmlAndDecode } from "../../../lib/portableText";
import { getSiteContext, isPostVisibleOnEdition } from "../../../lib/siteEdition";
import PageTransition from '../../components/ui/PageTransition';

// Access is hostname-dependent, so direct post requests must never reuse static
// output generated for a different site edition.
export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ slug: string }>;
}

const getContentForSlug = cache(async (slug: string): Promise<BlogPost | null> => fetchBlogPostBySlug(slug));

function truncate(value: string, maxLength = 160): string {
  if (value.length <= maxLength) return value;
  const sliceLength = Math.max(0, maxLength - 3);
  return `${value.slice(0, sliceLength).trimEnd()}...`;
}

function getFeaturedImageAltText(post: BlogPost): string | undefined {
  return post.featuredImageAlt;
}

function getRenderableText(post: BlogPost): string {
  return post.contentSource === 'portableText'
    ? portableTextToPlainText(post.portableBody)
    : stripHtmlAndDecode(post.content?.rendered);
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const content = await getContentForSlug(slug);
  if (!content) notFound();
  if (slug !== content.slug && /^[a-z0-9-]+$/i.test(content.slug)) permanentRedirect('/blog/'+content.slug);

  try {
    const titleText = stripHtmlAndDecode(content.title?.rendered) || "That Josh Guy";
    const seoTitle = stripHtmlAndDecode(content.seo?.title) || titleText;
    const excerptText = stripHtmlAndDecode(content.excerpt?.rendered);
    const fallbackDescription = getRenderableText(content);
    const description = truncate(
      stripHtmlAndDecode(content.seo?.description) || excerptText || fallbackDescription || "Explore the latest stories from That Josh Guy.",
    );

    const featuredImageUrl = content.seo?.openGraphImageUrl || content.featuredImageUrl;
    const previewImageUrl = featuredImageUrl || '/images/preview.png';
    const imageAlt = featuredImageUrl ? content.seo?.openGraphImageAlt || getFeaturedImageAltText(content) || seoTitle : 'That Josh Guy Portfolio Preview';
    const site = await getSiteContext();
    const canonical = resolvePostCanonical(content.seo?.canonicalUrl, site.canonicalOrigin, content.slug);

    return {
      title: `${seoTitle} | That Josh Guy`,
      description,
      robots: content.hidden || content.seo?.noIndex || !site.indexable || !isPostVisibleOnEdition(content.tags, site.edition) ? { index: false, follow: false } : undefined,
      openGraph: {
        title: `${seoTitle} | That Josh Guy`,
        description,
        type: "article",
        url: canonical,
        siteName: 'That Josh Guy',
        images: [{ url: previewImageUrl, alt: imageAlt }],
      },
      twitter: {
        card: "summary_large_image",
        title: `${seoTitle} | That Josh Guy`,
        description,
        images: [previewImageUrl],
      },
      alternates: {
        canonical,
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: "Blog Post | That Josh Guy",
      description: "Explore the latest stories from That Josh Guy.",
      robots: { index: false, follow: false },
    };
  }
}

export default async function BlogPost(props: PageProps) {
  const { slug } = await props.params;
  const content = await getContentForSlug(slug);
  if (!content) notFound();
  if (slug !== content.slug && /^[a-z0-9-]+$/i.test(content.slug)) permanentRedirect('/blog/'+content.slug);

  return (
    <PageTransition>
    <div className="page">
      <div className="page-body">
        <div className="main-content post-reader">
          <BlogPostBody content={content} slug={slug} />
          <Suspense fallback={null}><ReaderSearch slug={slug} /></Suspense>
        </div>
      </div>
      {/* LightboxClient is a client component — renders immediately */}
      <LightboxClient />
    </div>
    </PageTransition>
  );
}

async function ReaderSearch({ slug }: { slug: string }) {
  const [enabled, fmpEnabled] = await Promise.all([
    getInPostSearchBarEnabled(),
    slug === FMP_SLUG && getInPostSearchBarFmpEnabled(),
  ]);
  return <PostSearchBar enabledByDefault={enabled || fmpEnabled} />;
}

function BlogPostBody({ content, slug }: { content: BlogPost; slug: string }) {
  const { featuredImageUrl } = content;
  const legacyHtml = content.content?.rendered || '';
  const displayedWordCount = articleWords({contentSource:content.contentSource, body:content.portableBody, legacyHtml});
  const titleText = stripHtmlAndDecode(content.title?.rendered) || "Blog Post";

  return (
    <>
      <TopAppBar
        title={titleText}
        backHref="/blog"
        collapseTarget=".post-hero-card"
        actions={
          <>
            <PostActions slug={slug} postId={content.id} readingEnabled={allowsReadingTools(content)} />
          </>
        }
      />

      {/* Featured Image with Title Overlay */}
      <div className="post-hero-card">
        {featuredImageUrl ? (
          <>
            <Image
              src={featuredImageUrl}
              alt={content.featuredImageAlt || ""}
              fill
              priority
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw"
              style={{ objectFit: 'cover' }}
            />
            <div className="post-hero-gradient" />
            <div className="post-hero-text">
              <FitTitle as="h1"
                className="post-hero-title">{titleText}</FitTitle>
              <div className="post-hero-meta">
                <span className="post-hero-chip">
                  {new Date(content.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                </span>
                <span className="post-hero-chip">
                  <InlineWordCount value={displayedWordCount.toLocaleString()} /> words · {Math.max(1,Math.ceil(displayedWordCount/220))} min read
                </span>
                {content.categories
                  .filter(c => c !== 'uncategorized')
                  .map(cat => (
                    <span key={cat} className="post-hero-chip post-hero-chip--category">
                      {cat.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </span>
                  ))}
              </div>
            </div>
          </>
        ) : (
          <div className="post-hero-fallback">
            <FitTitle as="h1"
              className="post-hero-title"
              style={{ color: 'var(--primary)' }}>{titleText}</FitTitle>
            <div className="post-hero-meta">
              <span className="post-hero-chip" style={{ background: 'var(--background)' }}>
                {new Date(content.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
              </span>
              <span className="post-hero-chip" style={{ background: 'var(--background)' }}>
                <InlineWordCount value={displayedWordCount.toLocaleString()} /> words · {Math.max(1,Math.ceil(displayedWordCount/220))} min read
              </span>
              {content.categories
                .filter(c => c !== 'uncategorized')
                .map(cat => (
                  <span key={cat} className="post-hero-chip post-hero-chip--category">
                    {cat.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>

      <div className="post-reading-layout">
      <div className="post-reading-content">
      {slug === FMP_SLUG ? (
        <FmpViewWrapper
          sections={extractPostSections(content).map(({ title, slug }) => ({ title, slug }))}
          slug={slug}
        >
          {content.contentSource === 'portableText'
            ? <PortableTextContent blocks={content.portableBody || []} />
            : <BlogContent content={processedArticle(legacyHtml)} />}
        </FmpViewWrapper>
      ) : content.contentSource === 'portableText' ? (
        <div className="panel settings" style={{ padding: '0', marginBottom: '0', maxWidth: '100%' }}>
          <PortableTextContent blocks={content.portableBody || []} />
        </div>
      ) : (
        <div className="panel settings" style={{ padding: '0', marginBottom: '0', maxWidth: '100%' }}>
          <BlogContent content={processedArticle(legacyHtml)} />
        </div>
      )}
      <Suspense fallback={null}><ReadingLinks post={content}/></Suspense>
      </div>
      <PostOutline />
      </div>
    </>
  );
}
