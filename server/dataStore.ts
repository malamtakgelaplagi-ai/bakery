import fs from 'fs';
import path from 'path';
import { Product, BusinessProfile, Order, Customer, WhatsAppSession, Article } from '../src/types';
import {
  isMySQLConfigured,
  checkMySQLConnection,
  initMySQLSchema,
  mysqlGetProfile,
  mysqlSaveProfile,
  mysqlGetProducts,
  mysqlSaveProduct,
  mysqlGetOrders,
  mysqlSaveOrder,
  mysqlGetCustomers,
  mysqlSaveCustomer,
  mysqlGetWhatsAppSessions,
  mysqlSaveWhatsAppSession,
} from './mysqlDb';

export interface ServerDatabase {
  businessProfile: BusinessProfile;
  products: Product[];
  orders: Order[];
  customers: Customer[];
  whatsappSessions: WhatsAppSession[];
  articles: Article[];
  auditLogs: Array<{
    id: string;
    timestamp: string;
    action: string;
    details: string;
  }>;
}

const DB_FILE_PATH = path.join(process.cwd(), 'data', 'pusaka-db.json');

const INITIAL_PROFILE: BusinessProfile = {
  name: 'PUSAKA Bakery & Bolu',
  tagline: 'Artisan Bolu Pisang Premium & Cake Nusantara',
  ownerName: 'Muhammad Ridla',
  phone: '082115181105',
  email: 'pusaka.bakery@gmail.com',
  address: 'Jl. Rancabolang Indah II no 15',
  city: 'Bandung, Jawa Barat',
  operatingHours: '07.00 - 20.00 WIB',
  googleMapsUrl: 'https://maps.google.com/?q=Jl.+Rancabolang+Indah+II+no+15+Bandung',
  latitude: -6.9538,
  longitude: 107.6698,
  adminWhatsapp: '081297767814',
  adminWhatsAppPhone: '081297767814',
  currency: 'IDR',
  invoicePrefix: 'INV-PSK',
  productionBatchPrefix: 'BATCH-PSK',
  purchasePrefix: 'PO-PSK',
  bankAccountInfo: 'BCA: 1234567890 a.n PUSAKA BOLU\nMandiri: 9876543210 a.n PUSAKA BOLU',
  invoiceFooterNotes: 'Terima kasih atas pesanan Anda! Simpan di suhu ruang, habiskan dalam 4 hari.',
  whatsappGreetingTemplate: 'Halo Kak! Selamat datang di PUSAKA Bakery.',
  whatsappInvoiceTemplate: '',
  whatsappFollowUpTemplate: '',
  whatsappBotEnabled: true,
  whatsappGatewayProvider: 'FONNTE',
};

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    sku: 'BP-ORIG',
    name: 'Bolu Pisang Original',
    recipeId: 'rec-1',
    recipeVersionId: 'ver-1-1',
    category: 'Bolu Pisang',
    sellingPrice: 55000,
    baseHpp: 28378.5,
    grossMarginPercent: 48.4,
    stockFinishedGoods: 14,
    minStockFinishedGoods: 5,
    shelfLifeDays: 4,
    bakedWeightGram: 650,
    status: 'active',
    sizeSpec: 'Loyang 22x10 cm (±650 gr)',
    description: 'Bolu pisang klasik lembut khas PUSAKA dengan aroma rempah kayu manis dan pisang raja matang pohon alami.',
    image: '/products/bolu-pisang-original.jpg',
  },
  {
    id: 'prod-2',
    sku: 'BP-COK',
    name: 'Bolu Pisang Coklat',
    recipeId: 'rec-3',
    recipeVersionId: 'ver-3-0',
    category: 'Bolu Pisang',
    sellingPrice: 60000,
    baseHpp: 32356.5,
    grossMarginPercent: 46.1,
    stockFinishedGoods: 10,
    minStockFinishedGoods: 4,
    shelfLifeDays: 4,
    bakedWeightGram: 700,
    status: 'active',
    sizeSpec: 'Loyang 22x10 cm (±700 gr)',
    description: 'Sensasi lelehan cokelat dark compound premium berpadu lembutnya bolu pisang manis legit khas PUSAKA.',
    image: '/products/bolu-pisang-coklat.jpg',
  },
  {
    id: 'prod-3',
    sku: 'BJ-ORIG',
    name: 'Bolu Jadul Original',
    recipeId: 'rec-4',
    recipeVersionId: 'ver-4-0',
    category: 'Bolu Tradisional',
    sellingPrice: 50000,
    baseHpp: 27500.0,
    grossMarginPercent: 45.0,
    stockFinishedGoods: 12,
    minStockFinishedGoods: 4,
    shelfLifeDays: 4,
    bakedWeightGram: 650,
    status: 'active',
    sizeSpec: 'Loyang Tulban Ø20 cm (±650 gr)',
    description: 'Bolu jadoel klasik super lembut dan empuk dengan aroma butter margarin harum tempo dulu yang manis pas.',
    image: '/products/bolu-jadul-original.jpg',
  },
  {
    id: 'prod-4',
    sku: 'BJ-MARM',
    name: 'Bolu Jadul Marmer',
    recipeId: 'rec-4',
    recipeVersionId: 'ver-4-0',
    category: 'Bolu Tradisional',
    sellingPrice: 55000,
    baseHpp: 28805.55,
    grossMarginPercent: 47.6,
    stockFinishedGoods: 15,
    minStockFinishedGoods: 4,
    shelfLifeDays: 4,
    bakedWeightGram: 650,
    status: 'active',
    sizeSpec: 'Loyang Tulban Ø20 cm (±650 gr)',
    description: 'Bolu jadoel marmer legendaris super lembut & moist dengan corak spiral cokelat otentik yang harum semerbak.',
    image: '/products/bolu-jadul-marmer.jpg',
  },
  {
    id: 'prod-5',
    sku: 'BJ-COK',
    name: 'Bolu Jadul Coklat',
    recipeId: 'rec-4',
    recipeVersionId: 'ver-4-0',
    category: 'Bolu Tradisional',
    sellingPrice: 55000,
    baseHpp: 29200.0,
    grossMarginPercent: 46.9,
    stockFinishedGoods: 8,
    minStockFinishedGoods: 4,
    shelfLifeDays: 4,
    bakedWeightGram: 650,
    status: 'active',
    sizeSpec: 'Loyang Tulban Ø20 cm (±650 gr)',
    description: 'Bolu jadoel coklat istimewa berpadu cokelat nikmat dan lembut di lidah, aroma harum semerbak teman minum teh & kopi.',
    image: '/products/bolu-jadul-coklat.jpg',
  },
];

const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'cust-1',
    name: 'Ibu Ratna Juwita',
    phone: '081298765432',
    email: 'ratna.juwita@gmail.com',
    address: 'Jl. Dago Asri No. 12, Coblong, Bandung',
    tier: 'LOYAL',
    totalOrders: 6,
    totalSpend: 540000,
    lastOrderDate: '2026-08-30',
    tags: ['VIP', 'Pecinta Keju'],
  },
];

class DataStore {
  private db: ServerDatabase;
  private isMySQLEnabled: boolean = false;

  constructor() {
    this.db = this.loadDatabase();
    // Fire background initialization
    this.initDatabase().catch((err) => {
      console.warn('[DataStore] Database init background notice:', err?.message || err);
    });
  }

  public async initDatabase(): Promise<void> {
    if (!isMySQLConfigured()) {
      console.log('[DataStore] MySQL credentials not detected. Running on local JSON storage mode.');
      return;
    }

    try {
      const conn = await checkMySQLConnection();
      if (!conn.connected) {
        console.warn('[DataStore] MySQL not reachable:', conn.message);
        return;
      }

      console.log(`[DataStore] Successfully connected to MySQL at ${conn.host}/${conn.database}`);
      await initMySQLSchema();
      this.isMySQLEnabled = true;

      // Check if products exist in MySQL
      const mysqlProducts = await mysqlGetProducts();
      if (mysqlProducts && mysqlProducts.length > 0) {
        console.log(`[DataStore] Loaded ${mysqlProducts.length} products from MySQL.`);
        this.db.products = mysqlProducts;

        // Load profile
        const profile = await mysqlGetProfile();
        if (profile) this.db.businessProfile = profile;

        // Load orders
        const orders = await mysqlGetOrders();
        if (orders) this.db.orders = orders;

        // Load customers
        const customers = await mysqlGetCustomers();
        if (customers) this.db.customers = customers;

        // Load WhatsApp sessions
        const sessions = await mysqlGetWhatsAppSessions();
        if (sessions) this.db.whatsappSessions = sessions;
      } else {
        // First-time migration: Push current JSON initial data to MySQL
        console.log('[DataStore] MySQL is empty. Seeding initial data from JSON to MySQL...');
        await this.syncAllToMySQL();
      }
    } catch (err) {
      console.error('[DataStore] Error during MySQL initialization:', err);
    }
  }

  public async syncAllToMySQL(): Promise<{ success: boolean; message: string; counts?: any }> {
    try {
      await initMySQLSchema();
      await mysqlSaveProfile(this.db.businessProfile);

      for (const prod of this.db.products) {
        await mysqlSaveProduct(prod);
      }
      for (const cust of this.db.customers) {
        await mysqlSaveCustomer(cust);
      }
      for (const ord of this.db.orders) {
        await mysqlSaveOrder(ord);
      }
      for (const sess of this.db.whatsappSessions) {
        await mysqlSaveWhatsAppSession(sess);
      }

      this.isMySQLEnabled = true;
      return {
        success: true,
        message: 'Berhasil menyinkronkan seluruh data PUSAKA Bakery ke MySQL!',
        counts: {
          products: this.db.products.length,
          customers: this.db.customers.length,
          orders: this.db.orders.length,
        },
      };
    } catch (err: any) {
      return {
        success: false,
        message: `Gagal migrasi ke MySQL: ${err?.message || err}`,
      };
    }
  }

  public async getDatabaseStatus(): Promise<{
    mode: 'MYSQL' | 'LOCAL_JSON';
    isMySQLConfigured: boolean;
    connection: any;
    config?: { host: string; port: number; database: string; user: string; hasPassword: boolean };
    counts: { products: number; orders: number; customers: number; sessions: number };
  }> {
    const conn = await checkMySQLConnection();
    return {
      mode: conn.connected ? 'MYSQL' : 'LOCAL_JSON',
      isMySQLConfigured: isMySQLConfigured(),
      connection: conn,
      config: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306,
        database: process.env.DB_NAME || '',
        user: process.env.DB_USER || '',
        hasPassword: !!process.env.DB_PASSWORD,
      },
      counts: {
        products: this.db.products.length,
        orders: this.db.orders.length,
        customers: this.db.customers.length,
        sessions: this.db.whatsappSessions.length,
      },
    };
  }

  private loadDatabase(): ServerDatabase {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          businessProfile: {
            ...INITIAL_PROFILE,
            ...(parsed.businessProfile || {}),
            ownerName: 'Muhammad Ridla',
            address: 'Jl. Rancabolang Indah II no 15',
            googleMapsUrl: 'https://maps.google.com/?q=Jl.+Rancabolang+Indah+II+no+15+Bandung',
            phone: '082115181105',
            adminWhatsapp: '081297767814',
            adminWhatsAppPhone: '081297767814',
          },
          products: INITIAL_PRODUCTS,
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          customers: Array.isArray(parsed.customers) && parsed.customers.length > 0 ? parsed.customers : INITIAL_CUSTOMERS,
          whatsappSessions: Array.isArray(parsed.whatsappSessions) ? parsed.whatsappSessions : [],
          articles: Array.isArray(parsed.articles) ? parsed.articles : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        };
      }
    } catch (e) {
      console.warn('Could not read existing database file, initializing fresh:', e);
    }

    const freshDb: ServerDatabase = {
      businessProfile: INITIAL_PROFILE,
      products: INITIAL_PRODUCTS,
      orders: [],
      customers: INITIAL_CUSTOMERS,
      whatsappSessions: [],
      articles: [],
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          action: 'INIT_SERVER_DATABASE',
          details: 'Database server PUSAKA Bakery diinisialisasi otomatis.',
        },
      ],
    };
    this.saveDatabase(freshDb);
    return freshDb;
  }

  private saveDatabase(data: ServerDatabase): void {
    try {
      const dir = path.dirname(DB_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save database file:', e);
    }
  }

  public getBusinessProfile(): BusinessProfile {
    return this.db.businessProfile;
  }

  public getArticles(includeDrafts = false): Article[] {
    return this.db.articles
      .filter((article) => includeDrafts || article.status === 'published')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  public getPublishedArticleBySlug(slug: string): Article | undefined {
    return this.db.articles.find((article) => article.slug === slug && article.status === 'published');
  }

  public createArticle(input: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>): Article {
    if (this.db.articles.some((article) => article.slug === input.slug)) {
      throw new Error('Slug artikel sudah digunakan.');
    }

    const now = new Date().toISOString();
    const article: Article = {
      ...input,
      id: `article-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: now,
      updatedAt: now,
    };
    this.db.articles.unshift(article);
    this.saveDatabase(this.db);
    return article;
  }

  public updateArticle(id: string, input: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>): Article | null {
    const index = this.db.articles.findIndex((article) => article.id === id);
    if (index === -1) return null;
    if (this.db.articles.some((article) => article.id !== id && article.slug === input.slug)) {
      throw new Error('Slug artikel sudah digunakan.');
    }

    this.db.articles[index] = {
      ...this.db.articles[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    this.saveDatabase(this.db);
    return this.db.articles[index];
  }

  public deleteArticle(id: string): boolean {
    const index = this.db.articles.findIndex((article) => article.id === id);
    if (index === -1) return false;
    this.db.articles.splice(index, 1);
    this.saveDatabase(this.db);
    return true;
  }

  public updateBusinessProfile(patch: Partial<BusinessProfile>): BusinessProfile {
    this.db.businessProfile = { ...this.db.businessProfile, ...patch };
    this.saveDatabase(this.db);
    mysqlSaveProfile(this.db.businessProfile).catch((err) => {
      console.warn('[DataStore] Error persisting profile to MySQL:', err?.message || err);
    });
    return this.db.businessProfile;
  }

  public getProducts(activeOnly = false): Product[] {
    if (activeOnly) {
      return this.db.products.filter((p) => p.status === 'active');
    }
    return this.db.products;
  }

  public getProductById(id: string): Product | undefined {
    return this.db.products.find((p) => p.id === id);
  }

  public updateProduct(id: string, patch: Partial<Product>): Product | null {
    const idx = this.db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.db.products[idx] = { ...this.db.products[idx], ...patch };
    this.saveDatabase(this.db);
    mysqlSaveProduct(this.db.products[idx]).catch((err) => {
      console.warn('[DataStore] Error persisting product to MySQL:', err?.message || err);
    });
    return this.db.products[idx];
  }

  public getOrders(): Order[] {
    return this.db.orders;
  }

  public getOrderById(id: string): Order | undefined {
    return this.db.orders.find((o) => o.id === id || o.invoiceNumber === id);
  }

  public createOrder(orderInput: Omit<Order, 'id' | 'invoiceNumber' | 'createdAt'>): Order {
    const dateCode = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(100 + Math.random() * 900);
    const invoiceNumber = `${this.db.businessProfile.invoicePrefix || 'INV-PSK'}-${dateCode}-${rand}`;

    const discountAmount = Number(orderInput.discountAmount) || 0;
    const shippingFee = Number(orderInput.shippingFee) || 0;
    const subtotal = Number(orderInput.subtotal) || (orderInput.items || []).reduce((sum, it) => sum + (Number(it.subtotal) || 0), 0);
    const totalAmount = Number(orderInput.totalAmount) || Math.max(0, subtotal - discountAmount + shippingFee);
    const paidAmount = Number(orderInput.paidAmount) || (orderInput.paymentStatus === 'LUNAS' ? totalAmount : 0);

    const newOrder: Order = {
      ...orderInput,
      id: `ord-${Date.now()}`,
      invoiceNumber,
      date: orderInput.date || new Date().toISOString().split('T')[0],
      discountAmount,
      shippingFee,
      subtotal,
      totalAmount,
      paidAmount,
      orderStatus: orderInput.orderStatus || 'PENDING',
      fulfillmentStatus: orderInput.fulfillmentStatus || 'MENUNGGU',
      createdAt: new Date().toISOString(),
    };

    // 1. Deduct finished goods stock for products in this order
    if (Array.isArray(newOrder.items)) {
      newOrder.items.forEach((item) => {
        const prod = this.db.products.find((p) => p.id === item.productId);
        if (prod) {
          prod.stockFinishedGoods = Math.max(0, prod.stockFinishedGoods - item.qty);
        }
      });
    }

    // 2. Find or create customer
    const phone = (newOrder.customerPhone || '').replace(/[^0-9]/g, '');
    if (phone) {
      let cust = this.db.customers.find((c) => (c.phone || '').replace(/[^0-9]/g, '') === phone);
      if (cust) {
        cust.totalOrders += 1;
        const currentSpend = Number(cust.totalSpend ?? (cust as any).totalSpent) || 0;
        const nextSpend = currentSpend + totalAmount;
        cust.totalSpend = nextSpend;
        (cust as any).totalSpent = nextSpend;
        cust.lastOrderDate = newOrder.date;
        if (newOrder.customerAddress && (!cust.address || cust.address === '-')) {
          cust.address = newOrder.customerAddress;
        }
        if (!Array.isArray(cust.tags)) cust.tags = [];
        if (!cust.tags.includes('WhatsApp')) cust.tags.push('WhatsApp');
        if (!cust.tags.includes('Langganan')) cust.tags.push('Langganan');

        if (cust.totalOrders >= 4 || nextSpend >= 500000) {
          cust.tier = 'LOYAL';
        } else if (cust.totalOrders >= 2) {
          cust.tier = 'AKTIF';
        }
      } else {
        const newCust: Customer = {
          id: `cust-${Date.now()}`,
          name: newOrder.customerName || 'Pelanggan WhatsApp',
          phone: newOrder.customerPhone || '',
          email: '',
          address: newOrder.customerAddress || '',
          tier: 'BARU',
          totalOrders: 1,
          totalSpend: totalAmount,
          totalSpent: totalAmount,
          lastOrderDate: newOrder.date,
          tags: ['WhatsApp', 'Langganan'],
        };
        this.db.customers.unshift(newCust);
      }
    }

    // 3. Save order
    this.db.orders.unshift(newOrder);

    // 4. Record audit log
    this.db.auditLogs.unshift({
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: 'PESANAN_BARU',
      details: `Pesanan ${invoiceNumber} senilai Rp ${totalAmount.toLocaleString('id-ID')} dibuat via ${newOrder.source || 'POS'}.`,
    });

    this.saveDatabase(this.db);

    // Async MySQL persistence for Order and updated Customer / Products
    mysqlSaveOrder(newOrder).catch((err) => {
      console.warn('[DataStore] Error saving order to MySQL:', err?.message || err);
    });
    if (phone) {
      const updatedCust = this.db.customers.find((c) => (c.phone || '').replace(/[^0-9]/g, '') === phone);
      if (updatedCust) {
        mysqlSaveCustomer(updatedCust).catch((err) => {
          console.warn('[DataStore] Error saving customer to MySQL:', err?.message || err);
        });
      }
    }
    if (Array.isArray(newOrder.items)) {
      newOrder.items.forEach((item) => {
        const prod = this.db.products.find((p) => p.id === item.productId);
        if (prod) {
          mysqlSaveProduct(prod).catch(() => {});
        }
      });
    }

    return newOrder;
  }

  public updateOrderStatus(id: string, patch: Partial<Order>): Order | null {
    const idx = this.db.orders.findIndex((o) => o.id === id || o.invoiceNumber === id);
    if (idx === -1) return null;
    this.db.orders[idx] = { ...this.db.orders[idx], ...patch };
    this.saveDatabase(this.db);
    mysqlSaveOrder(this.db.orders[idx]).catch((err) => {
      console.warn('[DataStore] Error updating order status in MySQL:', err?.message || err);
    });
    return this.db.orders[idx];
  }

  public getCustomers(): Customer[] {
    return this.db.customers;
  }

  public getWhatsAppSessions(): WhatsAppSession[] {
    return this.db.whatsappSessions;
  }

  public getWhatsAppSessionByPhone(phone: string): WhatsAppSession | undefined {
    const clean = (phone || '').replace(/[^0-9]/g, '');
    return this.db.whatsappSessions.find((s) => (s.customerPhone || '').replace(/[^0-9]/g, '') === clean);
  }

  public saveWhatsAppSession(session: WhatsAppSession): WhatsAppSession {
    const clean = (session.customerPhone || '').replace(/[^0-9]/g, '');
    const idx = this.db.whatsappSessions.findIndex((s) => (s.customerPhone || '').replace(/[^0-9]/g, '') === clean);
    if (idx >= 0) {
      this.db.whatsappSessions[idx] = session;
    } else {
      this.db.whatsappSessions.unshift(session);
    }
    this.saveDatabase(this.db);
    mysqlSaveWhatsAppSession(session).catch((err) => {
      console.warn('[DataStore] Error saving whatsapp session to MySQL:', err?.message || err);
    });
    return session;
  }
}

export const serverStore = new DataStore();
