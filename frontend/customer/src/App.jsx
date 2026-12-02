
import { useEffect, useState } from "react";
import "./App.css";
const API = "/api/";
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

  const loadProducts = () => {
    fetch(`${API}products/`)
      .then((r) => {
        if (!r.ok) throw new Error("API request failed");
        return r.json();
      })
      .then(setProducts)
      .catch(() => setMessage("Could not load products. Check backend connection."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const addToCart = (product) => {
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
  };

  const changeQuantity = (id, amount) => {
    setCart((old) =>
      old
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) &&
    (category === "All" || p.category_name === category)
  );

  const checkout = async () => {
    if (!customer.trim() || !email.trim() || cart.length === 0) {
      setMessage("Enter your name, email and add products to your cart.");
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
            quantity: item.quantity
          }))
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Order could not be placed.");
      }

      setMessage(`Order #${data.id} placed successfully!`);
      setCart([]);
      setCustomer("");
      setEmail("");
      loadProducts();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setOrdering(false);
    }
  };

  return (
    <div>
      <header className="header">
        <h1>CartNova</h1>
        <input
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <h3>🛒 Cart: {cart.reduce((n, p) => n + p.quantity, 0)}</h3>
      </header>

      <nav>
        {["All", "Mobiles", "Electronics", "Fashion", "Home"].map((c) => (
          <button key={c} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </nav>

      <section className="hero">
        <h1>Big Shopping Days</h1>
        <h2>Great Deals. Amazing Prices.</h2>
        <p>Welcome to CartNova online shopping.</p>
      </section>

      <main>
        <h2>Best Deals For You</h2>

        {loading ? <p>Loading products...</p> : (
          <div className="products">
            {filtered.map((p) => (
              <div className="product" key={p.id}>
                {p.image ? (
                  <img className="product-image" src={p.image} alt={p.name} />
                ) : (
                  <div className="emoji">🛍️</div>
                )}
                <h3>{p.name}</h3>
                <p>{p.category_name}</p>
                <h2>₹{Number(p.price).toLocaleString("en-IN")}</h2>
                <p>⭐ {p.rating}</p>
                <button onClick={() => addToCart(p)}>Add to Cart</button>
              </div>
            ))}
          </div>
        )}
        {!loading && filtered.length === 0 && <p>No products found.</p>}
      </main>

      <section className="checkout">
        <h2>Your Shopping Cart</h2>

        {cart.map((item) => (
          <div className="cart-item" key={item.id}>
            <span>{item.name}</span>
            <button onClick={() => changeQuantity(item.id, -1)}>−</button>
            <span>{item.quantity}</span>
            <button onClick={() => changeQuantity(item.id, 1)}>+</button>
            <span>₹{(Number(item.price) * item.quantity).toLocaleString("en-IN")}</span>
          </div>
        ))}

        <h2>Total: ₹{total.toLocaleString("en-IN")}</h2>

        <input
          placeholder="Customer name"
          value={customer}
          onChange={(e) => setCustomer(e.target.value)}
        />
        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button onClick={checkout} disabled={ordering}>
          {ordering ? "Placing Order..." : "Place Order"}
        </button>

        {message && <p>{message}</p>}
      </section>

      <footer>© 2026 CartNova | Online Shopping Demo</footer>
    </div>
  );
}

export default App;

