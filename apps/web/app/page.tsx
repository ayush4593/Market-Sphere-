
"use client";

import { useEffect, useMemo, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Product = {
  id: string;
  name: string;
  description: string;
  price: string;
  stock: number;
  sku: string;
  seller?: { storeName: string };
};

type Cart = {
  id: string;
  items: {
    id: string;
    quantity: number;
    product: Product;
  }[];
};

// Product images selected according to product names.
function getProductImage(name: string) {
  const n = name.toLowerCase();

  if (n.includes("lamp") || n.includes("light"))
    return "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&q=85";

  if (n.includes("mouse"))
    return "https://images.unsplash.com/photo-1527814050087-3793815479db?w=900&q=85";

  if (n.includes("backpack") || n.includes("bag"))
    return "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&q=85";

  if (n.includes("earbud") || n.includes("headphone"))
    return "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=900&q=85";

  if (n.includes("watch"))
    return "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=85";

  if (n.includes("speaker"))
    return "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900&q=85";

  if (n.includes("keyboard"))
    return "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=900&q=85";

  if (n.includes("phone") || n.includes("mobile"))
    return "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=900&q=85";

  if (n.includes("laptop"))
    return "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=900&q=85";

  if (n.includes("shirt") || n.includes("fashion"))
    return "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=85";

  return "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?w=900&q=85";
}

export default function Home() {
  const [mode, setMode] = useState<"store" | "login" | "register">("store");
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState("");
  const [refresh, setRefresh] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });

  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [storeName, setStoreName] = useState("");
  const [sellerRows, setSellerRows] = useState<any[]>([]);
  const [orderRows, setOrderRows] = useState<any[]>([]);
  const [returnRows, setReturnRows] = useState<any[]>([]);
  const [movementRows, setMovementRows] = useState<any[]>([]);

  const [sellerProduct, setSellerProduct] = useState({
    name: "",
    description: "",
    sku: "",
    price: "",
    stock: "",
  });

  async function request(path: string, options: RequestInit = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(access ? { Authorization: `Bearer ${access}` } : {}),
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }

    return data;
  }

  async function loadProducts(q = "") {
    try {
      const data = await request(`/products?q=${encodeURIComponent(q)}`);
      setProducts(data.items || []);
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function loadCart() {
    if (!access) return;

    setCartLoading(true);

    try {
      const data: Cart = await request("/cart");
      setCart(data);
      return data;
    } catch (e) {
      setNotice((e as Error).message);
      throw e;
    } finally {
      setCartLoading(false);
    }
  }

  async function openCart() {
    if (!user || !access) {
      setMode("login");
      setNotice("Please login to view your cart.");
      return;
    }

    setMode("store");
    setCartOpen(true);

    try {
      await loadCart();
      setTimeout(() => {
        document.getElementById("cart-panel")?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 100);
    } catch {
      // Error is already displayed.
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (user && access) {
      loadCart().catch(() => {});
    }
  }, [user, access]);

  useEffect(() => {
    if (cartOpen && cart) {
      document.getElementById("cart-panel")?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [cartOpen, cart]);

  async function authenticate(kind: "login" | "register") {
    setBusy(true);
    setNotice("");

    try {
      const data = await request(`/auth/${kind}`, {
        method: "POST",
        body: JSON.stringify(form),
      });

      setUser(data.user);
      setAccess(data.accessToken);
      setRefresh(data.refreshToken);
      setMode("store");
      setCartOpen(false);
      setNotice(`Welcome, ${data.user.name}!`);
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await fetch(`${API}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: refresh }),
      });
    } finally {
      setUser(null);
      setAccess("");
      setRefresh("");
      setCart(null);
      setCartOpen(false);
      setNotice("You have been logged out.");
    }
  }

  async function addToCart(productId: string) {
    if (!user || !access) {
      setMode("login");
      setNotice("Please log in to add products to your cart.");
      return;
    }

    setBusy(true);

    try {
      await request("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      await loadCart();
      setNotice("Product added to cart successfully.");
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function askAssistant() {
    try {
      const data = await request("/ai/assistant", {
        method: "POST",
        body: JSON.stringify({ question: aiQuestion }),
      });

      setAiAnswer(
        `${data.answer}\n\nSources: ${
          data.sources
            ?.map((x: any) => `${x.orderNumber} (${x.status})`)
            .join(", ") || "No record sources"
        }\nReference: ${data.correlationId}`
      );
    } catch (e) {
      setAiAnswer((e as Error).message);
    }
  }

  async function applySeller() {
    try {
      const data = await request("/seller/apply", {
        method: "POST",
        body: JSON.stringify({ storeName }),
      });
      setNotice(data.message);
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function loadSellerApplications() {
    try {
      setSellerRows(await request("/admin/sellers"));
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function approveSeller(id: string) {
    try {
      await request(`/admin/sellers/${id}/approve`, {
        method: "POST",
      });
      await loadSellerApplications();
      setNotice("Seller approved.");
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function loadOrders() {
    try {
      setOrderRows(await request("/orders"));
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function loadReturns() {
    try {
      setReturnRows(await request("/returns"));
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function requestReturn(orderId: string) {
    const reason = window.prompt("Why do you want to return this order?");
    if (!reason) return;

    try {
      await request(`/orders/${orderId}/returns`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      setNotice("Return request submitted.");
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function updateReturn(
    id: string,
    status: "APPROVED" | "REJECTED" | "REFUNDED"
  ) {
    try {
      await request(`/returns/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          resolution: `Reviewed by ${user?.role}`,
        }),
      });

      await loadReturns();
      setNotice(`Return marked ${status}.`);
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function loadMovements() {
    try {
      setMovementRows(await request("/inventory/movements"));
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function createSellerProduct() {
    try {
      await request("/seller/products", {
        method: "POST",
        body: JSON.stringify({
          ...sellerProduct,
          price: Number(sellerProduct.price),
          stock: Number(sellerProduct.stock),
        }),
      });

      setNotice("Product created.");
      setSellerProduct({
        name: "",
        description: "",
        sku: "",
        price: "",
        stock: "",
      });

      await loadProducts(query);
    } catch (e) {
      setNotice((e as Error).message);
    }
  }

  async function checkout() {
    if (!cart || cart.items.length === 0) {
      setNotice("Your cart is empty. Add a product before checkout.");
      return;
    }

    if (busy) return;

    const confirmed = window.confirm(
      `Place order for ₹${total.toLocaleString("en-IN")}?`
    );

    if (!confirmed) return;

    setBusy(true);

    try {
      const result = await request("/checkout", {
        method: "POST",
        body: JSON.stringify({
          idempotencyKey: crypto.randomUUID(),
        }),
      });

      setNotice(
        `Order ${result.orderNumber} placed. ${result.paymentNote || ""}`
      );

      await loadCart();
      await loadProducts(query);
      await loadOrders();
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const total = useMemo(() => {
    return (
      cart?.items.reduce(
        (sum, item) =>
          sum + Number(item.product.price) * item.quantity,
        0
      ) || 0
    );
  }, [cart]);

  return (
    <main>
      <header className="topbar">
        <a className="brand" onClick={() => setMode("store")}>
          ✦ MarketSphere
        </a>

        <nav>
          <a onClick={() => setMode("store")}>Marketplace</a>

          {user && (
            <a onClick={openCart}>
              My Cart ({cart?.items?.length || 0})
            </a>
          )}

          {user && (
            <span className="user">
              {user.name} · {user.role}
            </span>
          )}

          {user ? (
            <button className="outline" onClick={logout}>
              Logout
            </button>
          ) : (
            <>
              <button className="outline" onClick={() => setMode("login")}>
                Login
              </button>
              <button onClick={() => setMode("register")}>
                Create account
              </button>
            </>
          )}
        </nav>
      </header>

      {notice && (
        <div className="notice" role="status">
          {notice}
          <button className="close" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}

      {mode !== "store" ? (
        <section className="auth-wrap">
          <div className="auth-card">
            <div className="eyebrow">MARKETPLACE ACCOUNT</div>

            <h1>
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>

            <p className="muted">
              {mode === "login"
                ? "Sign in to continue shopping."
                : "Join MarketSphere as a customer."}
            </p>

            {mode === "register" && (
              <>
                <label>
                  Full name
                  <input
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    placeholder="Your name"
                  />
                </label>

                <label>
                  Phone (optional)
                  <input
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="+91"
                  />
                </label>
              </>
            )}

            <label>
              Email address
              <input
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
                placeholder="you@example.com"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                placeholder={
                  mode === "register"
                    ? "At least 10 characters"
                    : "Your password"
                }
              />
            </label>

            <button
              className="wide"
              disabled={busy}
              onClick={() => authenticate(mode)}
            >
              {busy
                ? "Please wait…"
                : mode === "login"
                  ? "Login"
                  : "Create account"}
            </button>

            <p className="switch">
              {mode === "login"
                ? "New to MarketSphere?"
                : "Already have an account?"}{" "}
              <a
                onClick={() =>
                  setMode(mode === "login" ? "register" : "login")
                }
              >
                {mode === "login" ? "Create account" : "Login"}
              </a>
            </p>

            <small>
              For safety, public sign-up creates customer accounts only.
              Seller access requires approval.
            </small>
          </div>
        </section>
      ) : (
        <>
          <section className="hero">
            <div>
              <div className="eyebrow">DISCOVER · SHOP · SELL</div>
              <h1>
                Everything you need,
                <br />
                <em>all in one marketplace.</em>
              </h1>

              <p>
                Discover products from independent sellers and enjoy a
                simpler way to shop.
              </p>

              <button
                onClick={() =>
                  document
                    .getElementById("catalog")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Explore products ↓
              </button>
            </div>

            <div
              className="hero-art"
              style={{
                position: "relative",
                overflow: "hidden",
                minHeight: "280px",
                borderRadius: "24px",
                background: "#e8eadc",
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1200&q=90"
                alt="Electronics and shopping collection"
                style={{
                  width: "100%",
                  height: "100%",
                  minHeight: "280px",
                  objectFit: "cover",
                  display: "block",
                  borderRadius: "24px",
                }}
              />
              <div
                className="floating-card"
                style={{
                  position: "absolute",
                  bottom: "18px",
                  left: "18px",
                  background: "rgba(255,255,255,0.94)",
                  padding: "16px 20px",
                  borderRadius: "14px",
                  color: "#263b2b",
                  boxShadow: "0 8px 25px rgba(0,0,0,0.12)",
                }}
              >
                ✦ Curated finds
                <br />
                <b>Made for everyday</b>
              </div>
            </div>
          </section>

          <section className="catalog" id="catalog">
            <div className="section-head">
              <div>
                <div className="eyebrow">THE MARKETPLACE</div>
                <h2>Popular products</h2>
              </div>

              <div className="search">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && loadProducts(query)
                  }
                  placeholder="Search products…"
                />
                <button onClick={() => loadProducts(query)}>
                  Search
                </button>
              </div>
            </div>

            <div className="products">
              {products.map((p) => (
                <article className="product" key={p.id}>
                  <div
                    className="product-art"
                    style={{
                      height: "220px",
                      overflow: "hidden",
                      background: "#f1f0e8",
                      borderRadius: "16px 16px 0 0",
                    }}
                  >
                    <img
                      src={getProductImage(p.name)}
                      alt={p.name}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                        transition: "transform 0.35s ease",
                      }}
                    />
                  </div>

                  <div className="product-info">
                    <small>
                      {p.seller?.storeName || "Marketplace seller"}
                    </small>

                    <h3>{p.name}</h3>
                    <p>{p.description}</p>

                    <div className="product-bottom">
                      <b>
                        ₹{Number(p.price).toLocaleString("en-IN")}
                      </b>

                      <button
                        disabled={busy || p.stock < 1}
                        onClick={() => addToCart(p.id)}
                      >
                        {p.stock < 1 ? "Out of stock" : "Add to cart"}
                      </button>
                    </div>

                    <small>{p.stock} in stock</small>
                  </div>
                </article>
              ))}
            </div>

            {products.length === 0 && (
              <div className="empty">
                No products found. Try another search.
              </div>
            )}
          </section>

          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "18px",
              margin: "30px auto",
              maxWidth: "1200px",
              padding: "0 20px",
            }}
          >
            <div
              style={{
                background: "#e8eddf",
                padding: "24px",
                borderRadius: "18px",
                color: "#294832",
              }}
            >
              <h3>🚚 Fast & Free Delivery</h3>
              <p>Convenient delivery for your orders.</p>
            </div>

            <div
              style={{
                background: "#e9eee6",
                padding: "24px",
                borderRadius: "18px",
                color: "#294832",
              }}
            >
              <h3>✓ Secure Shopping</h3>
              <p>A simple and trusted shopping experience.</p>
            </div>

            <div
              style={{
                background: "#f0eee3",
                padding: "24px",
                borderRadius: "18px",
                color: "#294832",
              }}
            >
              <h3>↻ Easy Returns</h3>
              <p>Manage eligible return requests with ease.</p>
            </div>
          </section>

          {user && (
            <section className="account-panel">
              <div>
                <div className="eyebrow">YOUR ACCOUNT</div>
                <h2>Hello, {user.name}</h2>
                <p className="muted">
                  Signed in as {user.email} · {user.role}
                </p>

                {user.role === "CUSTOMER" && (
                  <div className="cart-box">
                    <h3>Become a seller</h3>
                    <input
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Your store name"
                    />
                    <button
                      onClick={applySeller}
                      disabled={storeName.trim().length < 2}
                    >
                      Submit seller application
                    </button>
                  </div>
                )}

                {user.role === "SELLER" && (
                  <div className="cart-box">
                    <h3>Add a product</h3>
                    {(
                      ["name", "description", "sku", "price", "stock"] as const
                    ).map((k) => (
                      <label key={k}>
                        {k}
                        <input
                          value={sellerProduct[k]}
                          onChange={(e) =>
                            setSellerProduct({
                              ...sellerProduct,
                              [k]: e.target.value,
                            })
                          }
                        />
                      </label>
                    ))}
                    <button onClick={createSellerProduct}>
                      Create product
                    </button>
                  </div>
                )}

                {user.role === "ADMIN" && (
                  <div className="cart-box">
                    <h3>Marketplace administration</h3>
                    <button onClick={loadSellerApplications}>
                      Load seller applications
                    </button>

                    {sellerRows.map((s) => (
                      <p key={s.id}>
                        {s.storeName} · {s.status} · {s.user?.email}{" "}
                        {s.status === "PENDING" && (
                          <button onClick={() => approveSeller(s.id)}>
                            Approve
                          </button>
                        )}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {["CUSTOMER", "SELLER", "ADMIN", "SUPPORT"].includes(
                user.role
              ) && (
                <div className="cart-box">
                  <h3>Order tracking</h3>
                  <button onClick={loadOrders}>Load my orders</button>

                  {orderRows.map((o) => (
                    <p key={o.id}>
                      {o.orderNumber} · {o.status} · ₹
                      {Number(o.total).toLocaleString("en-IN")}{" "}
                      {user.role === "CUSTOMER" &&
                        ["PAID", "DELIVERED"].includes(o.status) && (
                          <button onClick={() => requestReturn(o.id)}>
                            Request return
                          </button>
                        )}
                    </p>
                  ))}
                </div>
              )}

              {["ADMIN", "SUPPORT"].includes(user.role) && (
                <div className="cart-box">
                  <h3>Returns & support</h3>
                  <button onClick={loadReturns}>
                    Load return requests
                  </button>

                  {returnRows.map((r) => (
                    <p key={r.id}>
                      {r.id.slice(0, 8)} · {r.status} · {r.reason}{" "}
                      {r.status !== "REFUNDED" && (
                        <>
                          <button
                            onClick={() => updateReturn(r.id, "APPROVED")}
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => updateReturn(r.id, "REFUNDED")}
                          >
                            Refund state
                          </button>
                          <button
                            onClick={() => updateReturn(r.id, "REJECTED")}
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </p>
                  ))}
                </div>
              )}

              {["ADMIN", "WAREHOUSE"].includes(user.role) && (
                <div className="cart-box">
                  <h3>Warehouse inventory ledger</h3>
                  <button onClick={loadMovements}>
                    Load stock movements
                  </button>

                  {movementRows.map((m) => (
                    <p key={m.id}>
                      {m.movement} · {m.quantity} · {m.productId.slice(0, 8)}
                    </p>
                  ))}
                </div>
              )}

              <div className="cart-box">
                <h3>MarketSphere AI assistant</h3>
                <p className="muted">
                  Ask about your own orders or marketplace workflows. Demo
                  uses a deterministic assistant and does not execute actions.
                </p>

                <input
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Ask about my orders…"
                />

                <button
                  onClick={askAssistant}
                  disabled={aiQuestion.trim().length < 3}
                >
                  Ask assistant
                </button>

                {aiAnswer && <pre className="ai-answer">{aiAnswer}</pre>}
              </div>

              <div
                className="cart-box"
                id="cart-panel"
                style={{
                  display: cartOpen ? "block" : "none",
                  width: "100%",
                  scrollMarginTop: "100px",
                }}
              >
                <h3>Your cart</h3>

                {cartLoading ? (
                  <p>Loading your cart...</p>
                ) : !cart || cart.items.length === 0 ? (
                  <p>Your cart is empty. Add products from the marketplace.</p>
                ) : (
                  <>
                    {cart.items.map((item) => (
                      <p key={item.id}>
                        {item.product.name} × {item.quantity}{" "}
                        <b>
                          ₹
                          {(
                            Number(item.product.price) * item.quantity
                          ).toLocaleString("en-IN")}
                        </b>
                      </p>
                    ))}

                    <hr />

                    <p className="cart-total">
                      Total <b>₹{total.toLocaleString("en-IN")}</b>
                    </p>

                    <button onClick={checkout} disabled={busy}>
                      {busy ? "Processing..." : "Checkout · Mock payment"}
                    </button>
                  </>
                )}

                <button
                  className="outline"
                  onClick={() => setCartOpen(false)}
                >
                  Close cart
                </button>
              </div>
            </section>
          )}
        </>
      )}

      <footer>
        <b>✦ MarketSphere</b>
        <span>Educational marketplace demo · Synthetic data only</span>
      </footer>
    </main>
  );
}
