import { LoadingDots } from "../../components/LoadingAnim";
import TopAppBar from "../../components/TopAppBar";

export default function BlogPostLoading() {
  return (
    <div className="page">
      <div className="page-body">
        <div className="main-content">
          <TopAppBar backHref="/blog" />
          <div className="page-loading-spinner">
            <LoadingDots />
          </div>
        </div>
      </div>
    </div>
  );
}
