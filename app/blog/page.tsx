import { Suspense } from "react";
import BlogDynamicHeader from "./BlogDynamicHeader";
import BlogIndexContent from "./BlogIndexContent";
import { LoadingDots } from "../components/LoadingAnim";
import PageTransition from '../components/ui/PageTransition';
export const revalidate = 300;

export default function BlogIndex() {
  return (
    <PageTransition>
      <div className="page blog-page">
        <div className="page-body">
          <div className="main-content">
            <Suspense fallback={
              <>
                <BlogDynamicHeader />
                <div className="page-loading-spinner">
                  <LoadingDots />
                </div>
              </>
            }>
              <BlogIndexContent />
            </Suspense>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
