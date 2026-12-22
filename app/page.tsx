import { routeMetadata } from '../lib/routeMetadata';
import './styles/home.css';
import { getFeaturedStories } from "../lib/featured-stories";
import { getProjects } from "../lib/projects";
import { getPopularStoriesEnabled } from "../lib/getPopularStoriesFlag";
import { getProjectsEnabled } from "../lib/getProjectsEnabledFlag";
import { getTwidgetStoreButtonsEnabled } from "../lib/getTwidgetStoreButtonsFlag";
import { getMiscSectionEnabled } from "../lib/getMiscSectionFlag";
import { getRecentBlogPostsEnabled } from "../lib/getRecentBlogPostsFlag";
import { getRecentBlogPosts } from "../lib/recent-blog-posts";
import { createClient } from '@vercel/edge-config';
import { getHomeProfileFacts } from "../lib/home-profile";
import { getSiteEdition, getSiteContext } from "../lib/siteEdition";
import HomeClient, { RecentPostsSection } from "./components/HomeClient";
import { DiscordSuggestion } from './components/DiscordPopup';
import HomeActivity, { SpotifyMusic } from "./components/HomeActivity";
import { getSpotifyRankings } from "../lib/spotify-top";
import { getHomeActivityEnabled } from "../lib/getHomeActivityFlag";
import HomeHero from "./components/HomeHero";
import TopAppBar from "./components/TopAppBar";
import { Suspense } from "react";
import PageTransition from './components/ui/PageTransition';
import GoToTop from './components/ui/GoToTop';

// Ensure flags are evaluated per-request (needed for toolbar overrides)
export const dynamic = "force-dynamic";

export default async function Home() {
  const site = await getSiteContext();
  const environmentLabel = site.environment === "development"
    ? "Dev"
    : site.environment === "preview" ? "Beta" : null;

  return (
    <PageTransition>
    <div className="page home-page">
      <div className="page-body">
        <div className="main-content">
          <TopAppBar mobileSettingsHref="/settings?from=%2F" />
          <HomeHero environmentLabel={environmentLabel} isCollege={site.edition === "college"} />
          {site.edition !== 'college' && <DiscordSuggestion />}
          <Suspense fallback={<div className="home-content-loading" role="status">Loading more about Josh…</div>}>
            <HomeSections />
          </Suspense>
        </div>
      </div>
    </div>
    <GoToTop />
    </PageTransition>
  );
}

async function RecentPosts() {
  return <RecentPostsSection posts={await getRecentBlogPosts(6)} />;
}

async function homeConfig() {
  if (!process.env.EDGE_CONFIG) return {};
  try {
    return await createClient(process.env.EDGE_CONFIG, { cache: 'no-store' })
      .getAll(['featured-stories', 'projects', 'home-profile-facts']);
  } catch {
    // Preserve independent fallbacks if only the batch request failed.
    return undefined;
  }
}

async function Music() {
  const rankings = await getSpotifyRankings();
  return rankings.length ? <SpotifyMusic rankings={rankings} /> : null;
}

async function HomeSections() {
  const [popularStoriesEnabled, projectsEnabled, miscSectionEnabled, recentBlogPostsEnabled, twidgetStoreButtonsEnabled, activity, config] = await Promise.all([
    getPopularStoriesEnabled(), getProjectsEnabled(), getMiscSectionEnabled(), getRecentBlogPostsEnabled(),
    getTwidgetStoreButtonsEnabled(), getHomeActivityEnabled(), homeConfig(),
  ]);
  const [featuredStories, projects, profileFacts] = await Promise.all([
    popularStoriesEnabled ? getFeaturedStories(config) : [],
    projectsEnabled ? getProjects(config) : [],
    getHomeProfileFacts(config),
  ]);
  return (
    <HomeClient
      featuredStories={featuredStories}
      projects={projects}
      popularStoriesEnabled={popularStoriesEnabled}
      projectsEnabled={projectsEnabled}
      twidgetStoreButtonsEnabled={twidgetStoreButtonsEnabled}
      miscSectionEnabled={miscSectionEnabled}
      recentPosts={recentBlogPostsEnabled && (
        <Suspense fallback={null}><RecentPosts /></Suspense>
      )}
      activity={activity && (
        <HomeActivity>
          <Suspense fallback={null}><Music /></Suspense>
        </HomeActivity>
      )}
      profileFacts={profileFacts}
    />
  );
}

export async function generateMetadata() {
  const college = await getSiteEdition() === 'college';
  return routeMetadata('/', college ? 'College Portfolio' : 'That Josh Guy', college ? 'Josh Skinner’s college portfolio and development journals.' : 'Designer, tech journalist and Samsung/Android creator. Explore my articles and design projects.');
}
