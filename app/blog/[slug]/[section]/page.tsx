import { processedArticle } from "../../../../lib/processedArticle";
import { InlineWordCount } from '../../WordCounter';
import { FitTitle } from '../../../components/FlexTypography';
import PostOutline from '../../PostOutline';
import { routeMetadata } from '../../../../lib/routeMetadata';
import { getSiteContext, isPostVisibleOnEdition } from '../../../../lib/siteEdition';
import { isSelfCanonicalPost } from '../../../../lib/contentUrls';
import PortableTextContent from '../../PortableTextContent';
import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Image from "next/image";
import { fetchBlogPostBySlug, type BlogPost } from "../../../../lib/blog";
import { notFound, permanentRedirect } from "next/navigation";
import LightboxClient from "../../../components/LightboxClient";
import { LoadingDots } from "../../../components/LoadingAnim";
import BlogContent from "../../BlogContent";
import { extractPostSections } from "../../../../lib/fmpSections";
import { countWords } from "../../../../lib/blogContentProcessing";
import { portableTextToPlainText, stripHtmlAndDecode } from "../../../../lib/portableText";
import TopAppBar from "../../../components/TopAppBar";
import PostSearchBar from "../../PostSearchBar";
import PostActions from "../../PostActions";
import PageTransition from '../../../components/ui/PageTransition';

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string; section: string }>;
}

const getContentForSlug = cache(async (slug: string): Promise<BlogPost | null> => fetchBlogPostBySlug(slug));

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { slug, section } = await props.params;
  const content = await getContentForSlug(slug);
  if (!content) notFound();
  if (slug !== content.slug && /^[a-z0-9-]+$/i.test(content.slug)) permanentRedirect(`/blog/${content.slug}/${encodeURIComponent(section)}`);

  const matched = extractPostSections(content).find(s => s.slug === section);
  if (!matched) notFound();
  const postTitle = stripHtmlAndDecode(content.title?.rendered) || 'That Josh Guy';
  const site = await getSiteContext();
  const noIndex = Boolean(content.hidden || content.seo?.noIndex || !isPostVisibleOnEdition(content.tags, site.edition) ||
    !isSelfCanonicalPost(content.seo?.canonicalUrl, site.canonicalOrigin, content.slug));
  return routeMetadata(`/blog/${slug}/${section}`, `${matched.title} - ${postTitle}`, `${matched.title} section of ${postTitle}.`, noIndex);
}

export default async function SectionPage(props: PageProps) {
  const { slug, section } = await props.params;
  const content = await getContentForSlug(slug);
  if (!content) notFound();
  if (slug !== content.slug && /^[a-z0-9-]+$/i.test(content.slug)) permanentRedirect(`/blog/${content.slug}/${encodeURIComponent(section)}`);

  return (
    <PageTransition>
    <div className="page">
      <div className="page-body">
        <div className="main-content post-reader">
          <Suspense fallback={
            <div className="page-loading-spinner">
              <LoadingDots />
            </div>
          }>
            <SectionBody slug={slug} section={section} />
          </Suspense>
        </div>
      </div>
    </div>
    </PageTransition>
  );
}

async function SectionBody({ slug, section }: { slug: string; section: string }) {
  const content = await getContentForSlug(slug);
  if (!content) return notFound();

  const sections = extractPostSections(content);
  const matched = sections.find(s => s.slug === section);
  if (!matched) return notFound();

  const featuredImageUrl = content.featuredImageUrl;
  const sectionContent = processedArticle(
    matched.html.replace(/^<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '')
  );
  const postTitle = stripHtmlAndDecode(content.title?.rendered) || "Final Major Project";
  const sectionWordCount = countWords(matched.blocks ? portableTextToPlainText(matched.blocks) : matched.html);

  return (
    <>
      <TopAppBar
        title={matched.title}
        backHref={`/blog/${slug}`}
        collapseTarget=".post-hero-card"
        actions={
          <>
            <PostActions slug={slug} postId={content.id} />
          </>
        }
      />

      <div className="post-hero-card post-hero-card--section">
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
              <FitTitle as="h1" className="post-hero-title">{matched.title}</FitTitle>
              <div className="post-hero-meta">
                <span className="post-hero-chip post-hero-chip--context" title={postTitle}>
                  {postTitle}
                </span>
                <span className="post-hero-chip">
                  <InlineWordCount value={sectionWordCount.toLocaleString()} /> words
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="post-hero-fallback">
            <FitTitle as="h1" className="post-hero-title" style={{ color: 'var(--primary)' }}>
              {matched.title}
            </FitTitle>
            <div className="post-hero-meta">
              <span className="post-hero-chip post-hero-chip--context" title={postTitle}>
                {postTitle}
              </span>
              <span className="post-hero-chip">
                <InlineWordCount value={sectionWordCount.toLocaleString()} /> words
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="post-reading-layout">
      <div className="post-reading-content"><div className="panel settings" style={{ padding: '0', marginBottom: '0', maxWidth: '100%' }}>
        {matched.blocks ? <PortableTextContent blocks={matched.blocks} /> : <BlogContent content={sectionContent} />}
      </div></div>
      <PostOutline />
      </div>
      <LightboxClient />
      <PostSearchBar />
    </>
  );
}
