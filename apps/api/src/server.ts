import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Role, SellerStatus, Prisma } from "@prisma/client";
import { prisma } from "./db";
import { requireAuth, requireRole, signAccess, issueRefresh, revokeRefresh, rotateRefresh } from "./auth";
import extendedRoutes from "./extended";

const app = express();
app.use(helmet());
app.use(cors({ origin: [process.env.WEB_ORIGIN || "http://localhost:3000", "http://localhost:3001"], credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "marketsphere-api" }));
app.get("/api/docs", (_req, res) => res.json({openapi:"3.1.0",info:{title:"MarketSphere Commerce API",version:"1.0.0"},servers:[{url:"http://localhost:4000/api"}],components:{securitySchemes:{bearerAuth:{type:"http",scheme:"bearer",bearerFormat:"JWT"}}},paths:{"/auth/register":{post:{summary:"Create customer account",responses:{201:{description:"Created"},400:{description:"Invalid input"},409:{description:"Email already exists"}}}},"/auth/login":{post:{summary:"Login",responses:{200:{description:"Tokens"},401:{description:"Invalid credentials"}}}},"/products":{get:{summary:"Search and paginate active products",responses:{200:{description:"Product page"}}}},"/cart":{get:{security:[{bearerAuth:[]}],summary:"Get own cart",responses:{200:{description:"Cart"}}}},"/checkout":{post:{security:[{bearerAuth:[]}],summary:"Idempotent transactional checkout; mock payment only",responses:{201:{description:"Order created"},409:{description:"Stock conflict"}}}},"/orders/{id}":{get:{security:[{bearerAuth:[]}],summary:"Get own order (admin/support exception)",responses:{200:{description:"Order"},403:{description:"Forbidden"}}}},"/inventory/reservations":{post:{security:[{bearerAuth:[]}],summary:"Reserve stock with idempotency key",responses:{201:{description:"Reservation"},409:{description:"Insufficient stock"}}}},"/ai/assistant":{post:{security:[{bearerAuth:[]}],summary:"Grounded deterministic assistant",responses:{200:{description:"Answer with source metadata"}}}}}}));
app.get("/api/ready", async (_req, res) => { try { await prisma.$queryRaw`SELECT 1`; res.json({status:"ready",database:"ok"}); } catch { res.status(503).json({status:"not_ready"}); } });

const registerSchema = z.object({
  name: z.string().min(2).max(80), email: z.string().email().max(160),
  password: z.string().min(10).max(72), phone: z.string().max(25).optional()
});
app.post("/api/auth/register", async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const email = input.email.toLowerCase();
    if (await prisma.user.findUnique({ where: { email } })) return res.status(409).json({ error: "Email already registered" });
    const user = await prisma.user.create({
      data: { name: input.name, email, phone: input.phone, passwordHash: await bcrypt.hash(input.password, 12), role: Role.CUSTOMER }
    });
    const authUser = { id: user.id, role: user.role, email: user.email };
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, accessToken: signAccess(authUser), refreshToken: await issueRefresh(user.id) });
  } catch (e) { next(e); }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const input = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || !user.active || !(await bcrypt.compare(input.password, user.passwordHash))) return res.status(401).json({ error: "Email or password is incorrect" });
    const authUser = { id: user.id, role: user.role, email: user.email };
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, accessToken: signAccess(authUser), refreshToken: await issueRefresh(user.id) });
  } catch (e) { next(e); }
});

app.post("/api/auth/refresh", async (req, res, next) => {
  try {
    const token = z.string().min(20).parse(req.body.refreshToken);
    res.json(await rotateRefresh(token));
  } catch { res.status(401).json({ error: "Refresh session is invalid or expired; please log in again" }); }
});

app.post("/api/auth/logout", async (req, res) => {
  const token = z.string().optional().parse(req.body?.refreshToken);
  if (token) await revokeRefresh(token);
  res.json({ message: "Logged out" });
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, name: true, email: true, role: true } });
  res.json({ user });
});

app.get("/api/products", async (req, res, next) => {
  try {
    const q = String(req.query.q || "").slice(0, 100);
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(40, Math.max(1, Number(req.query.limit || 12)));
    const where = { active: true, ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }] } : {}) };
    const [items, total] = await Promise.all([
      prisma.product.findMany({ where, include: { seller: { select: { storeName: true } } }, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: "desc" } }),
      prisma.product.count({ where })
    ]);
    res.json({ items, page, limit, total });
  } catch (e) { next(e); }
});

app.get("/api/products/:id", async (req, res, next) => {
  try {
    const item = await prisma.product.findFirst({ where: { id: req.params.id, active: true }, include: { seller: { select: { storeName: true } } } });
    if (!item) return res.status(404).json({ error: "Product not found" });
    res.json(item);
  } catch (e) { next(e); }
});

app.post("/api/seller/apply", requireAuth, async (req, res, next) => {
  try {
    if (req.user!.role !== Role.CUSTOMER) return res.status(409).json({ error: "Only customer accounts can submit seller applications" });
    const { storeName } = z.object({ storeName: z.string().min(2).max(100) }).parse(req.body);
    const existing = await prisma.seller.findUnique({ where: { userId: req.user!.id } });
    if (existing) return res.status(409).json({ error: "Seller application already exists" });
    const seller = await prisma.seller.create({ data: { userId: req.user!.id, storeName } });
    res.status(201).json({ message: "Application submitted for admin approval", seller });
  } catch (e) { next(e); }
});

app.post("/api/admin/sellers/:id/approve", requireAuth, requireRole(Role.ADMIN), async (req, res, next) => {
  try {
    const seller = await prisma.seller.update({ where: { id: req.params.id }, data: { status: SellerStatus.APPROVED, user: { update: { role: Role.SELLER } } } });
    res.json(seller);
  } catch (e) { next(e); }
});

app.get("/api/seller/products", requireAuth, requireRole(Role.SELLER), async (req, res, next) => {
  try {
    const seller = await prisma.seller.findUnique({ where: { userId: req.user!.id } });
    if (!seller || seller.status !== SellerStatus.APPROVED) return res.status(403).json({ error: "Seller account is not approved" });
    res.json(await prisma.product.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: "desc" } }));
  } catch (e) { next(e); }
});

app.post("/api/seller/products", requireAuth, requireRole(Role.SELLER), async (req, res, next) => {
  try {
    const data = z.object({ name: z.string().min(2).max(150), description: z.string().min(5).max(3000), sku: z.string().min(3).max(60), price: z.number().positive(), stock: z.number().int().min(0), imageUrl: z.string().url().optional() }).parse(req.body);
    const seller = await prisma.seller.findUnique({ where: { userId: req.user!.id } });
    if (!seller || seller.status !== SellerStatus.APPROVED) return res.status(403).json({ error: "Seller account is not approved" });
    const product = await prisma.product.create({ data: { ...data, sellerId: seller.id } });
    res.status(201).json(product);
  } catch (e) { next(e); }
});

app.get("/api/cart", requireAuth, async (req, res, next) => {
  try {
    const cart = await prisma.cart.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id }, update: {}, include: { items: { include: { product: true } } } });
    res.json(cart);
  } catch (e) { next(e); }
});

app.post("/api/cart/items", requireAuth, async (req, res, next) => {
  try {
    const { productId, quantity } = z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(20) }).parse(req.body);
    const product = await prisma.product.findFirst({ where: { id: productId, active: true } });
    if (!product) return res.status(404).json({ error: "Product not found" });
    const cart = await prisma.cart.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id }, update: {} });
    const existing = await prisma.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } } });
    const nextQty = (existing?.quantity || 0) + quantity;
    if (nextQty > 20) return res.status(400).json({ error: "Maximum quantity per product is 20" });
    await prisma.cartItem.upsert({ where: { cartId_productId: { cartId: cart.id, productId } }, create: { cartId: cart.id, productId, quantity }, update: { quantity: nextQty } });
    res.json(await prisma.cart.findUnique({ where: { id: cart.id }, include: { items: { include: { product: true } } } }));
  } catch (e) { next(e); }
});

app.delete("/api/cart/items/:id", requireAuth, async (req, res, next) => {
  try {
    await prisma.cartItem.deleteMany({ where: { id: req.params.id, cart: { userId: req.user!.id } } });
    res.json({ message: "Cart item removed" });
  } catch (e) { next(e); }
});

app.post("/api/checkout", requireAuth, async (req, res, next) => {
  try {
    const { idempotencyKey } = z.object({ idempotencyKey: z.string().min(8).max(100) }).parse(req.body);
    const prior = await prisma.order.findUnique({ where: { idempotencyKey }, include: { items: true } });
    if (prior) {
      if (prior.customerId !== req.user!.id) return res.status(409).json({ error: "Idempotency key already used" });
      return res.json(prior);
    }
    const cart = await prisma.cart.findUnique({ where: { userId: req.user!.id }, include: { items: { include: { product: true } } } });
    if (!cart || cart.items.length === 0) return res.status(400).json({ error: "Your cart is empty" });
    const result = await prisma.$transaction(async tx => {
      let subtotal = new Prisma.Decimal(0);
      for (const item of cart.items) {
        const changed = await tx.product.updateMany({
          where: { id: item.productId, active: true, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } }
        });
        if (changed.count !== 1) throw new Error(`INSUFFICIENT_STOCK:${item.product.name}`);
        subtotal = subtotal.plus(item.product.price.mul(item.quantity));
      }
      const order = await tx.order.create({
        data: {
          orderNumber: `MS-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          customerId: req.user!.id, subtotal, shipping: 0, total: subtotal,
          idempotencyKey,
          items: { create: cart.items.map(i => ({ productId: i.productId, name: i.product.name, unitPrice: i.product.price, quantity: i.quantity })) },
          payment: { create: { providerRef: `MOCK-${idempotencyKey}`, amount: subtotal, status: "SUCCEEDED" } },
          paymentStatus: "SUCCEEDED", status: "PAID"
        },
        include: { items: true, payment: true }
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    res.status(201).json({ ...result, paymentNote: "Mock sandbox payment only; no real money was charged." });
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("INSUFFICIENT_STOCK:")) return res.status(409).json({ error: "Insufficient stock; refresh your cart and try again" });
    next(e);
  }
});

app.get("/api/orders", requireAuth, async (req, res, next) => {
  try {
    const where = req.user!.role === Role.ADMIN ? {} : { customerId: req.user!.id };
    res.json(await prisma.order.findMany({ where, include: { items: true, payment: true }, orderBy: { createdAt: "desc" } }));
  } catch (e) { next(e); }
});

app.get("/api/admin/sellers", requireAuth, requireRole(Role.ADMIN), async (_req, res, next) => {
  try { res.json(await prisma.seller.findMany({ include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" } })); }
  catch (e) { next(e); }
});

app.use("/api", extendedRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: "Invalid request", details: err.issues.map(i => ({ path: i.path.join("."), message: i.message })) });
  if (err?.code === "P2002") return res.status(409).json({ error: "A record with this value already exists" });
  if (err?.code === "P2025") return res.status(404).json({ error: "Record not found" });
  console.error("request_error", { message: err?.message || "unknown" });
  res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(4000, () => console.log("MarketSphere API listening on :4000"));
process.on("SIGTERM", async () => { server.close(); await prisma.$disconnect(); });
export default app;

