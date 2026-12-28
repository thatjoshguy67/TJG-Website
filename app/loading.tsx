import { LoadingDots } from "./components/LoadingAnim";
import TopAppBar from "./components/TopAppBar";

export default function HomeLoading() {
  return (
    <div className="page">
      <div className="page-body">
        <div className="main-content">
          <TopAppBar floatOnScroll mobileSettingsHref="/settings?from=%2F" />
          <div className="page-loading-spinner">
            <LoadingDots />
          </div>
        </div>
      </div>
    </div>
  );
}
