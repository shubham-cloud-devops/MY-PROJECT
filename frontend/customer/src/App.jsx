
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = "/api/";

const fallbackImages = {
  Mobiles: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=700",
  Electronics: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700",
  Fashion: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700",
  Home: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=700",
};

const money = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [customer, setCustomer] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [sort, setSort] = useState("featured");
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [wishlistOnly, setWishlistOnly] = useState(false);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API}products/`);
      if (!response.ok) throw new Error("Unable to load products");
      const data = await response.json();
      setProducts(data);
    } catch (error) {
      setMessage("Could not load products. Please check the backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const categories = [
    "All",
    "Mobiles",
    "Electronics",
    "Fashion",
    "Home",
  ];

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const searchText = `${product.name || ""} ${product.description || ""} ${product.category_name || ""}`.toLowerCase();
      const matchesSearch = searchText.includes(search.toLowerCase());
      const matchesWishlist = !wishlistOnly || wishlist.includes(product.id);

      const matchesCategory =
        category === "All" || product.category_name === category;

      return matchesSearch && matchesCategory && matchesWishlist;
    });

    if (sort === "low") {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "high") {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sort === "rating") {
      result.sort((a, b) => Number(b.rating) - Number(a.rating));
    }

    return result;
  }, [products, search, category, sort, wishlist, wishlistOnly]);

  const toggleWishlist = (productId) => {
    setWishlist((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId]
    );
  };

  const addToCart = (product) => {
    if (Number(product.stock) <= 0) {
      setMessage("This product is currently out of stock.");
      return;
    }

    setCart((old) => {
      const found = old.find((item) => item.id === product.id);

      if (found) {
        return old.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: Math.min(item.quantity + 1, Number(product.stock)),
              }
            : item
        );
      }

      return [...old, { ...product, quantity: 1 }];
    });

    setMessage("");
    setCartOpen(true);
  };

  const changeQuantity = (id, amount) => {
    setCart((old) =>
      old
        .map((item) => {
          if (item.id !== id) return item;

          return {
            ...item,
            quantity: Math.min(
              Math.max(item.quantity + amount, 0),
              Number(item.stock)
            ),
          };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  const checkout = async () => {
    if (!customer.trim() || !email.trim() || cart.length === 0) {
      setMessage("Please enter your name, email and add products.");
      return;
    }

    setOrdering(true);
    setMessage("");

    try {
      const response = await fetch(`${API}orders/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customer,
          email,
          items: cart.map((item) => ({
            product_id: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Order could not be placed.");
      }

      setMessage(`Order #${data.id} placed successfully!`);
      setCart([]);
      setCustomer("");
      setEmail("");
      setCartOpen(false);
      await loadProducts();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setOrdering(false);
    }
  };

  const imageFor = (product) => {
    const name = (product.name || "").toLowerCase();

    // Clean catalogue photographs without embedded product labels
    if (name.includes("camera")) {
      return "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&q=85";
    }

    if (name.includes("flowerpot") || name.includes("flower pot")) {
      return "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800&q=85";
    }

    if (/\b(women|womens|woman|female|ladies)\b/.test(name)) {
      return product.image ||
        fallbackImages[product.category_name] ||
        fallbackImages.Electronics;
    }

    if (/\b(men|mens|male)\b/.test(name) || name.includes("white shirt")) {
      return "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&q=85";
    }

    return product.image ||
      fallbackImages[product.category_name] ||
      fallbackImages.Electronics;
  };

  return (
    <div className="store">
      <div className="top-strip">
        Free delivery on selected products | Secure shopping demo
      </div>

      <header className="main-header">
        <a className="brand" href="#">
          <span className="brand-mark">C</span>
          <span>
            Cart<span>Nova</span>
            <small>SMART SHOPPING</small>
          </span>
        </a>

        <div className="search-box">
          <span>⌕</span>
          <input
            type="search"
            placeholder="Search for products, brands and more"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="cart-button" onClick={() => setCartOpen(!cartOpen)}>
          <span>🛒</span>
          Cart
          <b>{cartCount}</b>
        </button>
      </header>

      <nav className="category-nav">
        {categories.map((item) => (
          <button
            key={item}
            className={category === item ? "active" : ""}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <main>
        <section className="hero-banner">
          <div className="hero-content">
            <span className="hero-label">THE CARTNOVA SALE</span>
            <h1>Upgrade your everyday.</h1>
            <p>
              Discover great products, exciting deals and everyday essentials
              at prices you'll love.
            </p>
            <button
              onClick={() => {
                setCategory("All");
                document.getElementById("products")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
            >
              Explore products →
            </button>
          </div>

          <div className="hero-art">
            <div className="hero-circle"></div>
            <img
              src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700"
              alt="Premium headphones"
            />
            <div className="sale-sticker">GREAT<br />DEALS</div>
          </div>
        </section>

        <section className="benefits">
          <div><strong>✓</strong><span>Quality products</span></div>
          <div><strong>↗</strong><span>Great value</span></div>
          <div><strong>▣</strong><span>Easy ordering</span></div>
          <div><strong>♡</strong><span>Customer focused</span></div>
        </section>

        <section className="products-section" id="products">
          <div className="section-heading">
            <div>
              <span className="eyebrow">HANDPICKED FOR YOU</span>
              <h2>Explore our products</h2>
              <p>Find something you'll love.</p>
            </div>

            <div className="catalogue-controls">
              <button
                className={`wishlist-filter ${wishlistOnly ? "active" : ""}`}
                onClick={() => setWishlistOnly((value) => !value)}
                aria-pressed={wishlistOnly}
              >
                ♥ Wishlist ({wishlist.length})
              </button>
              <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
            >
              <option value="featured">Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading">Loading your products...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="empty-products">
              <div>⌕</div>
              <h3>No products found</h3>
              <p>Try another search or choose a different category.</p>
              <button
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                  setWishlistOnly(false);
                }}
              >
                Show all products
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {filteredProducts.map((product) => {
                const oldPrice = Number(product.old_price);
                const price = Number(product.price);
                const discount =
                  oldPrice > price
                    ? Math.round(((oldPrice - price) / oldPrice) * 100)
                    : 0;

                return (
                  <article className="product-card" key={product.id}>
                    <div className="product-image-wrap">
                      <button
                        className={`wishlist-button ${wishlist.includes(product.id) ? "selected" : ""}`}
                        onClick={() => toggleWishlist(product.id)}
                        aria-label={wishlist.includes(product.id) ? "Remove from wishlist" : "Add to wishlist"}
                        aria-pressed={wishlist.includes(product.id)}
                      >
                        {wishlist.includes(product.id) ? "♥" : "♡"}
                      </button>
                      {discount > 0 && (
                        <span className="discount-badge">
                          {discount}% OFF
                        </span>
                      )}

                      <img
                        className="product-image"
                        src={imageFor(product)}
                        alt={product.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = fallbackImages.Electronics;
                        }}
                      />
                    </div>

                    <div className="product-info">
                      <span className="product-category">
                        {product.category_name || "Shopping"}
                      </span>

                      <h3>{product.name}</h3>

                      <div className="rating">
                        <span>★ {Number(product.rating || 0).toFixed(1)}</span>
                        <small>Customer rating</small>
                      </div>

                      <div className="price-row">
                        <strong>₹{money(price)}</strong>
                        {oldPrice > price && (
                          <del>₹{money(oldPrice)}</del>
                        )}
                      </div>

                      <p className="delivery">
                        {Number(product.stock) > 0
                          ? "✓ In stock"
                          : "Currently unavailable"}
                      </p>

                      <button
                        className="add-button"
                        disabled={Number(product.stock) <= 0}
                        onClick={() => addToCart(product)}
                      >
                        Add to Cart
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="newsletter">
          <div>
            <span>THE CARTNOVA EXPERIENCE</span>
            <h2>Shopping made simple.</h2>
            <p>Explore products and place your order in just a few clicks.</p>
          </div>
          <div className="newsletter-icon">CN</div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-brand">
          Cart<span>Nova</span>
          <p>Your everyday shopping destination.</p>
        </div>
        <p>© 2026 CartNova. Online shopping demonstration.</p>
      </footer>

      {cartOpen && (
        <div className="drawer-overlay" onClick={() => setCartOpen(false)}>
          <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-heading">
              <h2>Your Shopping Cart</h2>
              <button onClick={() => setCartOpen(false)}>✕</button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <div>🛒</div>
                <h3>Your cart is empty</h3>
                <p>Add products to start shopping.</p>
              </div>
            ) : (
              <>
                <div className="cart-products">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img src={imageFor(item)} alt={item.name} />
                      <div className="cart-item-info">
                        <h4>{item.name}</h4>
                        <strong>₹{money(item.price)}</strong>
                        <div className="quantity-control">
                          <button onClick={() => changeQuantity(item.id, -1)}>
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button onClick={() => changeQuantity(item.id, 1)}>
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div className="subtotal">
                    <span>Subtotal</span>
                    <strong>₹{money(subtotal)}</strong>
                  </div>

                  <p>Delivery charges calculated separately if applicable.</p>

                  <input
                    placeholder="Your full name"
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                  />

                  <input
                    type="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  <button
                    className="checkout-button"
                    disabled={ordering}
                    onClick={checkout}
                  >
                    {ordering ? "Placing order..." : "Place Order"}
                  </button>

                  {message && <p className="status-message">{message}</p>}
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {message && !cartOpen && (
        <div className="toast-message">{message}</div>
      )}
    </div>
  );
}

export default App;

