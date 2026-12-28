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
import { DiscordSuggestion } from "./components/DiscordPopup";
import HomeClient, { RecentPostsSection } from "./components/HomeClient";
import HomeActivity, { DiscordActivity, SpotifyMusic } from "./components/HomeActivity";
import { getSpotifyRankings } from "../lib/spotify-top";
import { getHomeActivityEnabled, getHomeDebugMenuEnabled, getHomeNowBarEnabled, getHomeWallpaperEnabled } from "../lib/getHomeActivityFlag";
import HomeMesh from "./components/HomeMesh";
import HomeHero from "./components/HomeHero";
import TopAppBar from "./components/TopAppBar";
import { Suspense } from "react";
import PageTransition from './components/ui/PageTransition';
import GoToTop from './components/ui/GoToTop';

// Ensure flags are evaluated per-request (needed for toolbar overrides)
export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ nowbar?: string | string[] }> }) {
  const [site, debug, wallpaper, nowBar] = await Promise.all([
    getSiteContext(), getHomeDebugMenuEnabled(), getHomeWallpaperEnabled(), getHomeNowBarEnabled(),
  ]);
  const demo = debug && nowBar && (await searchParams).nowbar === 'all';
  const DebugMenu = debug ? (await import('./playground/NowBarDemo')).default : null;
  const environmentLabel = site.environment === "development"
    ? "Dev"
    : site.environment === "preview" ? "Beta" : null;

  return (
    <PageTransition>
    <div className="page home-page">
      {wallpaper && <HomeMesh />}
      <div className="page-body">
        <div className="main-content">
          <TopAppBar floatOnScroll mobileSettingsHref="/settings?from=%2F"
            actions={DebugMenu && <DebugMenu demo={demo} enabled={nowBar} />} />
          <HomeHero wallpaper={wallpaper} environmentLabel={environmentLabel} isCollege={site.edition === "college"} />
          {!nowBar && site.edition !== "college" && <DiscordSuggestion />}
          <Suspense fallback={<div className="home-content-loading" role="status">Loading more about Josh…</div>}>
            <HomeSections allowInvite={site.edition !== 'college'} showNowBar={nowBar && !demo} />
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

async function HomeSections({ allowInvite, showNowBar }: { allowInvite: boolean; showNowBar: boolean }) {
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
    <>
      {showNowBar && !activity && <DiscordActivity allowInvite={allowInvite} showNowBar showGames={false} />}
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
          <HomeActivity allowInvite={allowInvite} showNowBar={showNowBar}>
            <Suspense fallback={null}><Music /></Suspense>
          </HomeActivity>
        )}
        profileFacts={profileFacts}
      />
    </>
  );
}

export async function generateMetadata() {
  const college = await getSiteEdition() === 'college';
  return routeMetadata('/', college ? 'College Portfolio' : 'That Josh Guy', college ? 'Josh Skinner’s college portfolio and development journals.' : 'Designer, tech journalist and Samsung/Android creator. Explore my articles and design projects.');
}
