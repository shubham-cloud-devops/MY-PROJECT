import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = "/api/";
const money = (value) => Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const imageFallback = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='420' viewBox='0 0 600 420'%3E%3Crect width='600' height='420' fill='%23f1f5f9'/%3E%3Cpath d='M235 275h130l-15-105h-100z' fill='%23dbeafe'/%3E%3Ccircle cx='300' cy='130' r='28' fill='%2393c5fd'/%3E%3Ctext x='300' y='335' text-anchor='middle' font-family='Arial' font-size='20' fill='%2364748b'%3ECartNova%3C/text%3E%3C/svg%3E";

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem("cartnova-cart") || "[]"));
  const [wishlist, setWishlist] = useState(() => JSON.parse(localStorage.getItem("cartnova-wishlist") || "[]"));
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStock, setInStock] = useState(false);
  const [rating, setRating] = useState("0");
  const [view, setView] = useState("all");
  const [selected, setSelected] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [customer, setCustomer] = useState("");
  const [email, setEmail] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    localStorage.setItem("cartnova-cart", JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem("cartnova-wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  async function loadCatalogue() {
    setLoading(true);
    setError("");
    try {
      const [p, c] = await Promise.all([fetch(API + "products/"), fetch(API + "categories/")]);
      if (!p.ok || !c.ok) throw new Error("The catalogue service is unavailable.");
      setProducts(await p.json());
      setCategories(await c.json());
    } catch (e) {
      setError(e.message || "Unable to load the catalogue.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { loadCatalogue(); }, []);

  const visibleProducts = useMemo(() => {
    let rows = products.filter((p) => {
      const q = search.trim().toLowerCase();
      const haystack = [p.name, p.description, p.category_name].join(" ").toLowerCase();
      return (!q || haystack.includes(q)) &&
        (category === "All" || p.category_name === category) &&
        (!minPrice || Number(p.price) >= Number(minPrice)) &&
        (!maxPrice || Number(p.price) <= Number(maxPrice)) &&
        (!inStock || Number(p.stock) > 0) &&
        Number(p.rating || 0) >= Number(rating) &&
        (view !== "wishlist" || wishlist.includes(p.id));
    });
    if (sort === "price-low") rows.sort((a,b) => Number(a.price)-Number(b.price));
    if (sort === "price-high") rows.sort((a,b) => Number(b.price)-Number(a.price));
    if (sort === "rating") rows.sort((a,b) => Number(b.rating)-Number(a.rating));
    if (sort === "newest") rows.sort((a,b) => new Date(b.created_at)-new Date(a.created_at));
    return rows;
  }, [products, search, category, minPrice, maxPrice, inStock, rating, sort, view, wishlist]);

  const cartCount = cart.reduce((n, item) => n + item.quantity, 0);
  const total = cart.reduce((n, item) => n + Number(item.price) * item.quantity, 0);
  const toggleWishlist = (id) => setWishlist((old) => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);

  function addToCart(product) {
    if (Number(product.stock) < 1) return setNotice("This item is currently out of stock.");
    setCart((old) => {
      const found = old.find(x => x.id === product.id);
      if (found) return old.map(x => x.id === product.id ? { ...x, quantity: Math.min(x.quantity + 1, Number(product.stock)) } : x);
      return [...old, { ...product, quantity: 1 }];
    });
    setNotice("Added to your cart.");
    setCartOpen(true);
  }
  function changeQty(id, delta) {
    setCart(old => old.map(x => x.id === id ? { ...x, quantity: Math.min(Number(x.stock), x.quantity + delta) } : x).filter(x => x.quantity > 0));
  }
  async function checkout() {
    if (!customer.trim() || !email.trim() || !cart.length) return setNotice("Enter your name and email before placing an order.");
    setPlacingOrder(true); setNotice("");
    try {
      const response = await fetch(API + "orders/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        customer_name: customer.trim(), email: email.trim(), items: cart.map(x => ({ product_id: x.id, quantity: x.quantity }))
      })});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Order could not be placed.");
      setCart([]); setCustomer(""); setEmail(""); setCartOpen(false);
      setNotice("Order #" + data.id + " placed successfully.");
      await loadCatalogue();
    } catch (e) { setNotice(e.message); }
    finally { setPlacingOrder(false); }
  }

  return <div className="cn-app">
    <div className="announcement">CartNova • A smarter way to shop <span>Secure checkout · Live stock from catalogue</span></div>
    <header className="header">
      <a className="logo" href="#"><span className="logo-icon">C</span><span>Cart<span>Nova</span><small>SHOP SMARTER</small></span></a>
      <label className="search"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products, descriptions and categories" /><kbd>SEARCH</kbd></label>
      <div className="header-actions">
        <button className={view === "wishlist" ? "text-action active" : "text-action"} onClick={() => setView(view === "wishlist" ? "all" : "wishlist")}>♡ <span>Wishlist</span><b>{wishlist.length}</b></button>
        <button className="cart-action" onClick={() => setCartOpen(true)}>🛒 <span>Cart</span><b>{cartCount}</b></button>
      </div>
    </header>
    <nav className="category-bar">
      <button className={category === "All" ? "chosen" : ""} onClick={() => {setCategory("All");setView("all");}}>All products</button>
      {categories.map(c => <button key={c.id} className={category === c.name ? "chosen" : ""} onClick={() => {setCategory(c.name);setView("all");}}>{c.name}</button>)}
    </nav>

    <main>
      <section className="hero">
        <div className="hero-copy"><span className="kicker">WELCOME TO CARTNOVA</span><h1>Find your next<br/><em>favourite thing.</em></h1><p>Explore the catalogue, compare prices and place your order with a simple, secure checkout.</p><button onClick={() => document.getElementById("catalogue")?.scrollIntoView({behavior:"smooth"})}>Explore catalogue <span>→</span></button></div>
        <div className="hero-visual"><div className="orb orb-one"></div><div className="orb orb-two"></div><div className="hero-card"><span>CN</span><strong>Everyday<br/>discoveries.</strong><small>THE CARTNOVA EXPERIENCE</small></div><div className="hero-note">DISCOVER · COMPARE · SHOP</div></div>
      </section>

      <section className="trust-row"><div><b>01</b><span><strong>Live catalogue</strong><small>Products from the database</small></span></div><div><b>02</b><span><strong>Transparent pricing</strong><small>Price and discount details</small></span></div><div><b>03</b><span><strong>Stock-aware cart</strong><small>Availability checked at checkout</small></span></div><div><b>04</b><span><strong>Order tracking</strong><small>Order reference on placement</small></span></div></section>

      <section className="catalogue" id="catalogue">
        <div className="catalogue-heading"><div><span className="kicker">{view === "wishlist" ? "YOUR COLLECTION" : "THE CATALOGUE"}</span><h2>{view === "wishlist" ? "Saved for later" : "Explore products"}</h2><p>{loading ? "Loading catalogue…" : visibleProducts.length + " products available in this view"}</p></div><select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort products"><option value="featured">Sort: Featured</option><option value="newest">Newest first</option><option value="price-low">Price: Low to high</option><option value="price-high">Price: High to low</option><option value="rating">Highest rated</option></select></div>
        <div className="catalogue-layout">
          <aside className="filters"><div className="filter-title">FILTERS <button onClick={() => {setSearch("");setCategory("All");setMinPrice("");setMaxPrice("");setInStock(false);setRating("0");setView("all");}}>Reset</button></div>
            <div className="filter-group"><strong>Price range</strong><div className="price-inputs"><input type="number" min="0" placeholder="Min ₹" value={minPrice} onChange={e=>setMinPrice(e.target.value)}/><input type="number" min="0" placeholder="Max ₹" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></div></div>
            <div className="filter-group"><strong>Customer rating</strong><select value={rating} onChange={e=>setRating(e.target.value)}><option value="0">All ratings</option><option value="3">3★ and above</option><option value="4">4★ and above</option><option value="4.5">4.5★ and above</option></select></div>
            <label className="stock-filter"><input type="checkbox" checked={inStock} onChange={e=>setInStock(e.target.checked)}/> In-stock products only</label>
            <div className="filter-foot">Filters use current catalogue data. Add products through the store admin.</div>
          </aside>
          <div className="results">
            {error && <div className="error-panel">{error} <button onClick={loadCatalogue}>Retry</button></div>}
            {loading ? <div className="empty-state"><div className="loader"></div><h3>Loading catalogue</h3><p>Connecting to CartNova inventory…</p></div> :
              visibleProducts.length === 0 ? <div className="empty-state"><div className="empty-symbol">⌕</div><h3>{products.length === 0 ? "Your catalogue is ready for products" : view === "wishlist" ? "No saved products yet" : "No matching products"}</h3><p>{products.length === 0 ? "No products are stored in the database yet. Sign in to the store admin and add your real catalogue." : "Try changing your search or filters."}</p>{products.length === 0 ? <a className="admin-link" href="/admin/">Open product administration →</a> : <button className="outline-button" onClick={()=>{setSearch("");setCategory("All");setMinPrice("");setMaxPrice("");setInStock(false);setRating("0");setView("all");}}>Clear filters</button>}</div> :
              <div className="product-grid">{visibleProducts.map(p => {const old=Number(p.old_price);const price=Number(p.price);const discount=old>price?Math.round((old-price)*100/old):0;return <article className="product-card" key={p.id}>
                <div className="product-photo" onClick={()=>setSelected(p)} role="button" tabIndex="0"><img src={p.image || imageFallback} alt={p.name} onError={e=>{e.currentTarget.src=imageFallback;}}/>{discount>0&&<span className="discount">{discount}% OFF</span>}<button className={wishlist.includes(p.id)?"heart saved":"heart"} onClick={e=>{e.stopPropagation();toggleWishlist(p.id);}} aria-label="Toggle wishlist">{wishlist.includes(p.id)?"♥":"♡"}</button></div>
                <div className="product-details"><span className="product-category">{p.category_name || "GENERAL"}</span><h3 onClick={()=>setSelected(p)}>{p.name}</h3><div className="rating-line"><span>★ {Number(p.rating||0).toFixed(1)}</span><small>{Number(p.stock)>0?"In stock":"Out of stock"}</small></div><div className="price-line"><strong>₹{money(price)}</strong>{old>price&&<del>₹{money(old)}</del>}</div><div className="card-actions"><button className="details-button" onClick={()=>setSelected(p)}>Details</button><button className="add-button" disabled={Number(p.stock)<1} onClick={()=>addToCart(p)}>Add to cart</button></div></div>
              </article>;})}</div>}
          </div>
        </div>
      </section>
      <section className="bottom-banner"><div><span className="kicker">CARTNOVA FOR MERCHANTS</span><h2>Manage your catalogue.<br/>Grow your store.</h2><p>Add products, update prices and track customer orders from the admin panel.</p></div><a href="/admin/">Open store admin <span>↗</span></a></section>
    </main>
    <footer><a className="logo footer-logo" href="#"><span className="logo-icon">C</span><span>Cart<span>Nova</span><small>SHOP SMARTER</small></span></a><p>CartNova · E-commerce application</p><a href="/admin/">Merchant admin</a></footer>

    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><section className="product-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)}>×</button><div className="modal-image"><img src={selected.image||imageFallback} alt={selected.name}/></div><div className="modal-info"><span className="kicker">{selected.category_name||"PRODUCT"}</span><h2>{selected.name}</h2><div className="rating-line"><span>★ {Number(selected.rating||0).toFixed(1)}</span><small>{Number(selected.stock)>0?selected.stock+" units available":"Currently unavailable"}</small></div><div className="modal-price">₹{money(selected.price)} {Number(selected.old_price)>Number(selected.price)&&<del>₹{money(selected.old_price)}</del>}</div><p>{selected.description||"No product description has been added yet."}</p><button className="add-button modal-add" disabled={Number(selected.stock)<1} onClick={()=>addToCart(selected)}>Add to cart</button></div></section></div>}

    {cartOpen&&<div className="drawer-backdrop" onClick={()=>setCartOpen(false)}><aside className="cart-drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><div><span className="kicker">YOUR SELECTION</span><h2>Shopping cart <small>({cartCount})</small></h2></div><button onClick={()=>setCartOpen(false)}>×</button></div>{!cart.length?<div className="cart-empty"><div>🛒</div><h3>Your cart is empty</h3><p>Explore the catalogue and add something you like.</p></div>:<><div className="drawer-items">{cart.map(item=><div className="drawer-item" key={item.id}><img src={item.image||imageFallback} alt={item.name}/><div className="drawer-item-info"><strong>{item.name}</strong><b>₹{money(item.price)}</b><div className="qty"><button onClick={()=>changeQty(item.id,-1)}>−</button><span>{item.quantity}</span><button disabled={item.quantity>=Number(item.stock)} onClick={()=>changeQty(item.id,1)}>+</button></div></div><button className="remove" onClick={()=>setCart(old=>old.filter(x=>x.id!==item.id))}>Remove</button></div>)}</div><div className="checkout"><div className="total-line"><span>Subtotal</span><strong>₹{money(total)}</strong></div><p>Final stock and price are validated by the server when you place the order.</p><input placeholder="Full name" value={customer} onChange={e=>setCustomer(e.target.value)}/><input type="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)}/><button className="place-order" disabled={placingOrder} onClick={checkout}>{placingOrder?"Placing order…":"Place order"}</button></div></>}</aside></div>}
    {notice&&<button className="toast" onClick={()=>setNotice("")}>{notice}　×</button>}
  </div>;
}
export default App;
