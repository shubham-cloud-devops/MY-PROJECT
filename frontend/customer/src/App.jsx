import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = "/api/";
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

const departments = [
  { name: "All Products", icon: "✦" },
  { name: "Mobiles", icon: "📱" },
  { name: "Laptops", icon: "💻" },
  { name: "Electronics", icon: "🎧" },
  { name: "Fashion", icon: "👕" },
  { name: "Home & Kitchen", icon: "🏠" },
  { name: "Appliances", icon: "⚡" },
];

const fallbackImages = [
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30b?w=700",
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700",
  "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=700",
];

export default function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Products");
  const [sort, setSort] = useState("featured");
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [selected, setSelected] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [customer, setCustomer] = useState({ name: "", email: "" });
  const [ordering, setOrdering] = useState(false);
  const [notice, setNotice] = useState("");

  async function loadStore() {
    setLoading(true);
    setError("");
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        fetch(API + "products/"),
        fetch(API + "categories/"),
      ]);
      if (!productResponse.ok || !categoryResponse.ok) {
        throw new Error("Unable to load store data.");
      }
      const p = await productResponse.json();
      const c = await categoryResponse.json();
      setProducts(Array.isArray(p) ? p : p.results || []);
      setCategories(Array.isArray(c) ? c : c.results || []);
    } catch (e) {
      setError(e.message + " Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStore();
    try {
      setCart(JSON.parse(localStorage.getItem("cartnova-cart") || "[]"));
      setWishlist(JSON.parse(localStorage.getItem("cartnova-wishlist") || "[]"));
    } catch {
      setCart([]);
      setWishlist([]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("cartnova-cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("cartnova-wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  function toast(message) {
    setNotice(message);
    window.clearTimeout(window.cartNovaToast);
    window.cartNovaToast = window.setTimeout(() => setNotice(""), 2400);
  }

  const visibleProducts = useMemo(() => {
    let result = [...products];

    if (category !== "All Products") {
      result = result.filter(
        (p) => (p.category_name || "").toLowerCase() === category.toLowerCase()
      );
    }

    if (search.trim()) {
      const term = search.toLowerCase();
      result = result.filter(
        (p) =>
          (p.name || "").toLowerCase().includes(term) ||
          (p.description || "").toLowerCase().includes(term) ||
          (p.category_name || "").toLowerCase().includes(term)
      );
    }

    if (sort === "low") result.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "high") result.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "rating") result.sort((a, b) => Number(b.rating) - Number(a.rating));
    if (sort === "newest") result.sort((a, b) => b.id - a.id);

    return result;
  }, [products, category, search, sort]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  function addToCart(product) {
    setCart((old) => {
      const found = old.find((item) => item.id === product.id);
      if (found) {
        return old.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...old, { ...product, quantity: 1 }];
    });
    toast("Added to your cart");
  }

  function changeQuantity(id, amount) {
    setCart((old) =>
      old
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function toggleWishlist(id) {
    setWishlist((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
    );
  }

  async function placeOrder(e) {
    e.preventDefault();
    if (!customer.name.trim() || !customer.email.trim()) {
      toast("Please enter your name and email");
      return;
    }
    if (!cart.length) return;

    setOrdering(true);
    try {
      const response = await fetch(API + "orders/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customer.name,
          email: customer.email,
          total_amount: cartTotal,
          items: cart.map((item) => ({
            product: item.id,
            quantity: item.quantity,
            price: item.price,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.detail || data.error || "Order could not be placed."
        );
      }

      setCart([]);
      setCustomer({ name: "", email: "" });
      setCartOpen(false);
      toast("Your order has been placed successfully!");
      loadStore();
    } catch (err) {
      toast(err.message);
    } finally {
      setOrdering(false);
    }
  }

  function imageFor(product) {
    return product.image || fallbackImages[(Number(product.id) || 0) % fallbackImages.length];
  }

  const categoryNames = [
    ...new Set([
      ...categories.map((c) => c.name),
      ...products.map((p) => p.category_name).filter(Boolean),
    ]),
  ];

  return (
    <div className="cn-app">
      <div className="top-strip">
        <span>Welcome to CartNova</span>
        <span>Discover more. Shop smarter. Live better.</span>
        <span>Secure shopping · Easy ordering</span>
      </div>

      <header className="cn-header">
        <a className="brand" href="#" onClick={() => setCategory("All Products")}>
          <span className="brand-mark">
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M13 17h22l2.5 24h-27L13 17Z" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round"/>
    <path d="M18 19v-5a6 6 0 0 1 12 0v5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"/>
    <path d="M19 28h10" stroke="#8FB2FF" strokeWidth="3" strokeLinecap="round"/>
  </svg>
</span>
          <span>cart<span>nova</span><small>YOUR EVERYDAY MARKETPLACE</small></span>
        </a>

        <div className="search-box">
          <span>⌕</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for products, brands and more..."
          />
          {search && <button onClick={() => setSearch("")}>×</button>}
        </div>

        <div className="header-buttons">
          <button className="header-icon" onClick={() => {
            setCategory("All Products");
            setSearch("");
            toast(`${wishlist.length} saved items`);
          }}>
            ♡ <span>Wishlist</span>
            <b>{wishlist.length}</b>
          </button>
          <button className="cart-button" onClick={() => setCartOpen(true)}>
            🛒 <span>Cart</span><b>{cartCount}</b>
          </button>
        </div>
      </header>

      <nav className="cn-nav">
        {["All Products", ...categoryNames].map((name) => (
          <button
            key={name}
            className={category === name ? "active" : ""}
            onClick={() => setCategory(name)}
          >
            {name}
          </button>
        ))}
      </nav>

      <main className="cn-main">
        <section className="hero-section">
          <div className="hero-content">
            <span className="hero-tag">THE SMARTER WAY TO SHOP</span>
            <h1>Everything you love.<br /><em>All in one place.</em></h1>
            <p>Explore everyday essentials, the latest technology and products that make life better.</p>
            <button onClick={() => {
              setCategory("All Products");
              document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" });
            }}>
              Explore collection <span>→</span>
            </button>
            <div className="hero-benefits">
              <span>✓ Curated products</span>
              <span>✓ Easy ordering</span>
              <span>✓ One simple destination</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-circle circle-one"></div>
            <div className="hero-circle circle-two"></div>
            <div className="hero-product">
              <span>CN</span>
              <strong>GOOD<br />CHOICES.</strong>
              <small>BETTER EVERY DAY</small>
            </div>
            <div className="floating-label">YOUR NEXT<br />FAVOURITE FIND</div>
          </div>
        </section>

        <section className="benefit-grid">
          <div><span>✦</span><section><b>Curated collection</b><small>Explore products across categories</small></section></div>
          <div><span>⌕</span><section><b>Easy discovery</b><small>Find what you are looking for</small></section></div>
          <div><span>♡</span><section><b>Your favourites</b><small>Save products you love</small></section></div>
          <div><span>🛒</span><section><b>Simple checkout</b><small>Order from one convenient cart</small></section></div>
        </section>

        <section className="category-section">
          <div className="section-heading">
            <div><span className="eyebrow">EXPLORE THE STORE</span><h2>Shop by category</h2><p>Find something for every part of your day.</p></div>
          </div>
          <div className="category-cards">
            {departments.slice(1).map((item, index) => (
              <button
                key={item.name}
                className={`category-card category-${index}`}
                onClick={() => setCategory(item.name)}
              >
                <span>{item.icon}</span>
                <b>{item.name}</b>
                <small>Explore collection →</small>
              </button>
            ))}
          </div>
        </section>

        <section id="catalogue" className="catalogue-section">
          <div className="section-heading product-heading">
            <div><span className="eyebrow">THE CARTNOVA COLLECTION</span><h2>{category === "All Products" ? "Discover our products" : category}</h2><p>Thoughtful finds for your everyday needs.</p></div>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="featured">Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="newest">Newest First</option>
            </select>
          </div>

          <div className="filter-chips">
            <button className={category === "All Products" ? "selected" : ""} onClick={() => setCategory("All Products")}>All products</button>
            {categoryNames.map((name) => (
              <button key={name} className={category === name ? "selected" : ""} onClick={() => setCategory(name)}>{name}</button>
            ))}
          </div>

          {error && <div className="store-error">{error} <button onClick={loadStore}>Retry</button></div>}

          {loading ? (
            <div className="loading-state"><div className="spinner"></div><p>Preparing your shopping experience...</p></div>
          ) : visibleProducts.length === 0 ? (
            <div className="empty-store">
              <span>⌕</span><h3>No products found</h3>
              <p>Try another search or choose a different category.</p>
              <button onClick={() => { setSearch(""); setCategory("All Products"); }}>View all products</button>
            </div>
          ) : (
            <div className="product-grid">
              {visibleProducts.map((product) => {
                const discount = Number(product.old_price) > Number(product.price)
                  ? Math.round((1 - Number(product.price) / Number(product.old_price)) * 100)
                  : 0;
                return (
                  <article className="product-card" key={product.id}>
                    <div className="product-image" onClick={() => setSelected(product)}>
                      {discount > 0 && <span className="discount-tag">{discount}% OFF</span>}
                      <button
                        className={`wishlist-button ${wishlist.includes(product.id) ? "saved" : ""}`}
                        onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
                        aria-label="Toggle wishlist"
                      >{wishlist.includes(product.id) ? "♥" : "♡"}</button>
                      <img
                        src={imageFor(product)}
                        alt={product.name}
                        onError={(e) => { e.currentTarget.src = fallbackImages[0]; }}
                      />
                    </div>
                    <div className="product-info">
                      <span className="product-category">{product.category_name || "COLLECTION"}</span>
                      <h3 onClick={() => setSelected(product)}>{product.name}</h3>
                      <div className="product-rating">
                        <span>★ {Number(product.rating || 4.5).toFixed(1)}</span>
                        <small>{Number(product.stock) > 0 ? "Available" : "Out of stock"}</small>
                      </div>
                      <div className="product-price">
                        <strong>{money(product.price)}</strong>
                        {Number(product.old_price) > Number(product.price) && <del>{money(product.old_price)}</del>}
                      </div>
                      <div className="product-actions">
                        <button className="view-button" onClick={() => setSelected(product)}>Details</button>
                        <button className="add-button" disabled={Number(product.stock) <= 0} onClick={() => addToCart(product)}>
                          {Number(product.stock) <= 0 ? "Sold out" : "Add to cart +"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="closing-banner">
          <div><span className="eyebrow">A BETTER WAY TO DISCOVER</span><h2>Your next great find<br />is waiting here.</h2><p>Explore the CartNova collection today.</p></div>
          <button onClick={() => { setCategory("All Products"); setSearch(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Explore CartNova →</button>
        </section>
      </main>

      <footer className="cn-footer">
        <a className="brand footer-brand" href="#"><span className="brand-mark">
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M13 17h22l2.5 24h-27L13 17Z" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round"/>
    <path d="M18 19v-5a6 6 0 0 1 12 0v5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"/>
    <path d="M19 28h10" stroke="#8FB2FF" strokeWidth="3" strokeLinecap="round"/>
  </svg>
</span><span>cart<span>nova</span><small>YOUR EVERYDAY MARKETPLACE</small></span></a>
        <p>Discover more. Shop smarter. Live better.</p>
        <small>© {new Date().getFullYear()} CartNova. All rights reserved.</small>
      </footer>

      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}>
          <div className="detail-modal" onClick={(e) => e.stopPropagation()}>
            <button className="close-button" onClick={() => setSelected(null)}>×</button>
            <div className="detail-image"><img src={imageFor(selected)} alt={selected.name} onError={(e) => { e.currentTarget.src = fallbackImages[0]; }} /></div>
            <div className="detail-copy">
              <span className="eyebrow">{selected.category_name || "CARTNOVA COLLECTION"}</span>
              <h2>{selected.name}</h2>
              <div className="product-rating"><span>★ {Number(selected.rating || 4.5).toFixed(1)}</span></div>
              <div className="detail-price">{money(selected.price)} {Number(selected.old_price) > Number(selected.price) && <del>{money(selected.old_price)}</del>}</div>
              <p>{selected.description || "Discover this product from the CartNova collection."}</p>
              <p className="stock-text">{Number(selected.stock) > 0 ? `${selected.stock} available in stock` : "Currently unavailable"}</p>
              <button className="add-button detail-add" disabled={Number(selected.stock) <= 0} onClick={() => { addToCart(selected); setSelected(null); }}>Add to cart</button>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="overlay cart-overlay" onClick={() => setCartOpen(false)}>
          <aside className="cart-panel" onClick={(e) => e.stopPropagation()}>
            <div className="cart-header"><div><span className="eyebrow">YOUR SELECTION</span><h2>Shopping cart ({cartCount})</h2></div><button className="close-button" onClick={() => setCartOpen(false)}>×</button></div>
            {cart.length === 0 ? (
              <div className="empty-cart"><span>🛒</span><h3>Your cart is waiting</h3><p>Discover something you love and add it here.</p><button onClick={() => setCartOpen(false)}>Continue shopping</button></div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img src={imageFor(item)} alt={item.name} onError={(e) => { e.currentTarget.src = fallbackImages[0]; }} />
                      <div className="cart-item-info"><b>{item.name}</b><strong>{money(item.price)}</strong><div className="quantity-control"><button onClick={() => changeQuantity(item.id, -1)}>−</button><span>{item.quantity}</span><button onClick={() => changeQuantity(item.id, 1)}>+</button></div></div>
                      <button className="remove-item" onClick={() => setCart((old) => old.filter((x) => x.id !== item.id))}>Remove</button>
                    </div>
                  ))}
                </div>
                <form className="checkout-form" onSubmit={placeOrder}>
                  <div className="cart-total"><span>Order total</span><strong>{money(cartTotal)}</strong></div>
                  <p>Enter your details to place your order.</p>
                  <input required placeholder="Your full name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
                  <input required type="email" placeholder="Email address" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} />
                  <button className="checkout-button" type="submit" disabled={ordering}>{ordering ? "Placing order..." : "Place order · " + money(cartTotal)}</button>
                </form>
              </>
            )}
          </aside>
        </div>
      )}

      {notice && <div className="toast-message">{notice}</div>}
    </div>
  );
}
