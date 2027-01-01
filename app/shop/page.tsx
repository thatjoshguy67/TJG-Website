import './shop.css';
import EmptyState from "../components/ui/EmptyState";
import { ItemColumns } from "../components/ui/ItemColumns";
import { LinkButton } from "../components/ui/Button";
import Footer from "../components/Footer";
import { ShopContentCard } from "../components/ContentCards";
import { fetchGumroadProducts } from "../../lib/gumroad-server";
import TopAppBar from "../components/TopAppBar";
import { Shopping } from "@thatjoshguy/oneui-icons";
import { connection } from 'next/server';
import PageTransition from '../components/ui/PageTransition';
import GoToTop from '../components/ui/GoToTop';

export default async function Shop() {
  await connection();
  const result = await fetchGumroadProducts().then(products => ({ products, unavailable: false })).catch(() => { console.error('Shop catalogue unavailable'); return { products: [], unavailable: true }; });
  const { products, unavailable } = result;

  return (
    <PageTransition>
    <div className="page">
      <div className="page-body">
        <div className="main-content">
          <TopAppBar
            title="Shop"
            hideBarTitleOnMobile
            mobileSettingsHref="/settings?from=%2Fshop"
          />

          <div className="section shop-products-section">
            <div className="theme-container">
              {products.length > 0 ? (
                <div className="shop-product-grid">
                  <ItemColumns>
                    {products.map((product) => (
                      <ShopContentCard key={product.id} product={product} />
                    ))}
                  </ItemColumns>
                  <LinkButton
                    href="https://thatjoshguy.gumroad.com/"
                    className="shop-gumroad-button"
                    aria-label="View all on Gumroad"
                  >
                    <Shopping data-icon-motion="cart" size={20} color="currentColor" />
                    <span>View all on Gumroad</span>
                  </LinkButton>
                </div>
              ) : (
                <EmptyState
                  label={unavailable ? 'The catalogue is temporarily unavailable.' : 'No products available at the moment.'}
                  description={unavailable ? 'You can still browse the shop on Gumroad.' : undefined}
                  action={<LinkButton href="https://thatjoshguy.gumroad.com/" target="_blank" rel="noopener noreferrer">Visit the Gumroad shop</LinkButton>}
                />
              )}
            </div>
          </div>
          <Footer />
        </div>
      </div>
    </div>
      <GoToTop />
    </PageTransition>
  );
}
