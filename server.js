'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const IS_VERCEL = Boolean(process.env.VERCEL);
const UPLOADS_DIR = IS_VERCEL ? '/tmp/uploads' : path.join(ROOT_DIR, 'uploads');
const DATA_DIR = IS_VERCEL ? '/tmp/data' : path.join(ROOT_DIR, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');


const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
const SESSION_COOKIE = 'ibk_admin_session';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

const ALLOWED_IMAGE_MIMES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), s, 32).toString('hex');
  return `${s}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 32);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function createInitialStore() {
  const now = new Date().toISOString();
  const initialPassword = process.env.ADMIN_PASSWORD || 'ibk2026';
  return {
    adminPasswordHash: hashPassword(initialPassword),
    settings: {
      brandName: 'IBKCREATES',
      tagline: 'Original paintings and drawings from Lagos.',
      footerTagline: 'Art that speaks',
      copyright: '© 2026 IBKCREATES',
      heroImage: '/assets/68a1d626b6f5e2134262fee2c06d4004.jpg',
      heroAlt: 'Close view of a painting of brown tree roots winding through blue water shapes',
      customOrderHeading: 'Custom orders',
      customOrderText: 'Send me your idea. You’ll see a sketch before I start, and I’ll deliver the finished piece to you.',
      aboutHeading: 'About IBKCREATES',
      aboutText: 'I make art in Lagos, Nigeria. Every canvas and ink study begins with a feeling, a memory, or a quiet conversation I want to hold onto.',
      aboutImage: '',
      instagramUrl: 'https://www.instagram.com/ibkcreates/',
      whatsapp: '+234 800 000 0000',
      email: 'hello@ibkcreates.art',
    },
    artworks: [
      {
        id: 'art-1',
        title: 'Tree roots',
        category: 'Painting',
        size: '18 × 24 in',
        price: 85000,
        status: 'Available',
        fit: 'contain',
        image: '/assets/d2f12b6e07f06e5b6bf883f8c4f6ea61.jpg',
        alt: 'Painting of a tree trunk with roots spreading through blue water shapes',
        story: 'A meditation on grounding and flow — deep roots finding quiet paths through shifting blue water.',
        featured: false,
        order: 1,
        createdAt: now,
      },
      {
        id: 'art-2',
        title: 'Woman with braids',
        category: 'Drawing',
        size: 'A3 on archival paper',
        price: 45000,
        status: 'Available',
        fit: 'cover',
        image: '/assets/d1c134bbe19ad3a5d76eae1dad474c29.jpg',
        alt: 'Ink drawing of a woman with braids seen from behind, red flowers at her waist',
        story: 'Ink and graphite study celebrating stillness, posture, and the warmth of crimson blooms.',
        featured: false,
        order: 2,
        createdAt: now,
      },
      {
        id: 'art-3',
        title: 'Red roses',
        category: 'Painting',
        size: '16 × 20 in',
        price: 90000,
        status: 'Available',
        fit: 'contain',
        image: '/assets/6371f69293b19a4f25790726ebfe6cae.jpg',
        alt: 'Painting of red roses under streaks of dripping red paint',
        story: 'Layered acrylic roses beneath vertical crimson drips, exploring devotion and vulnerability.',
        featured: false,
        order: 3,
        createdAt: now,
      },
      {
        id: 'art-4',
        title: 'Face in three panels',
        category: 'Drawing',
        size: '18 × 14 in',
        price: 60000,
        status: 'Available',
        fit: 'cover',
        image: '/assets/f8ff522f922356479f9bbe97def99c8c.jpg',
        alt: 'Pencil portrait of a face split across three shifted panels',
        story: 'A fragmented pencil portrait examining the different selves we hold in a single gaze.',
        featured: false,
        order: 4,
        createdAt: now,
      },
      {
        id: 'art-5',
        title: 'Boy in a big coat',
        category: 'Painting',
        size: '16 × 20 in',
        price: 75000,
        status: 'Available',
        fit: 'contain',
        image: '/assets/9ca2f7abe8495bb6f0996f52a4491ecd.jpg',
        alt: 'Painting of a small boy in an oversized grey coat on orange',
        story: 'A warm amber backdrop holds a small figure wrapped in an oversized coat — innocence meeting expectation.',
        featured: false,
        order: 5,
        createdAt: now,
      },
      {
        id: 'art-6',
        title: 'Waterfall at night',
        category: 'Painting',
        size: '18 in diameter',
        price: 95000,
        status: 'Available',
        fit: 'cover',
        image: '/assets/d9cd0e0987d2c4cbc0e4604e42fb43bb.jpg',
        alt: 'Round painting of waterfalls at night with two people in a boat',
        story: 'On a circular canvas, two travelers pause beneath silver-lit waterfalls in the quiet of night.',
        featured: false,
        order: 6,
        createdAt: now,
      },
      {
        id: 'art-7',
        title: 'Cross and river',
        category: 'Painting',
        size: '16 × 20 in',
        price: 80000,
        status: 'Available',
        fit: 'contain',
        image: '/assets/17635123dcf391a928a7a607730a5a45.jpg',
        alt: 'Painting of a wooden cross with a red cloth and a river flowing from it at sunset',
        story: 'Painted at dusk in rich oranges and blues, a quiet symbol of grace flowing forward.',
        featured: false,
        order: 7,
        createdAt: now,
      },
      {
        id: 'art-8',
        title: 'Red flower',
        category: 'Painting',
        size: '6 × 8 in mini canvas',
        price: 25000,
        status: 'Available',
        fit: 'cover',
        image: '/assets/4d851b33db60a824ce43187936697242.jpg',
        alt: 'Small painting of a red flower against a blue sky, held in a hand',
        story: 'An intimate miniature study of a single red bloom opening against a clear Lagos sky.',
        featured: false,
        order: 8,
        createdAt: now,
      },
      {
        id: 'art-9',
        title: 'Woman in yellow',
        category: 'Painting',
        size: '24 × 30 in (5 stepped panels)',
        price: 180000,
        status: 'Available',
        fit: 'cover',
        image: '/assets/6cbb37f59943d885d529fd5b2ec07e45.jpg',
        alt: 'Painting of a woman in a yellow dress floating in a blue sky, split across five stepped panels',
        story: 'This piece started on a bright afternoon when I wanted to paint the feeling of letting go — weightless, unhurried, and lifted by light.\n\nSplit across five stepped panels, the yellow dress drifts through open sky so your eye climbs slowly through each frame.',
        featured: true,
        order: 9,
        createdAt: now,
      },
    ],
    orders: [],
    customOrders: [],
    subscribers: [],
  };
}

function ensureDirsAndStore() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readStore() {
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch (err) {
    console.error('Failed to read store.json:', err);
    const initial = createInitialStore();
    writeStore(initial);
    return initial;
  }
}

function writeStore(store) {
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

// In-memory sessions: token -> { createdAt }
const sessions = new Map();
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function isAuthenticated(req) {
  const cookies = parseCookies(req.headers.cookie);
  const authHeader = req.headers.authorization || '';
  const token = cookies[SESSION_COOKIE] || (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');
  if (!token) return false;
  const session = sessions.get(token);
  if (!session) return false;
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function sendJson(res, status, data, extraHeaders = {}) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(payload);
}

function readRawBody(req, limitBytes = MAX_UPLOAD_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  const buf = await readRawBody(req, 1024 * 1024);
  if (!buf.length) return {};
  try {
    return JSON.parse(buf.toString('utf8'));
  } catch {
    throw Object.assign(new Error('Invalid JSON body'), { status: 400 });
  }
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType || '');
  if (!match) {
    throw Object.assign(new Error('Missing multipart boundary'), { status: 400 });
  }
  const boundary = `--${match[1] || match[2]}`;
  const boundaryBuf = Buffer.from(boundary);
  const fields = {};
  const files = {};

  let pos = buffer.indexOf(boundaryBuf);
  if (pos === -1) return { fields, files };

  while (pos !== -1) {
    pos += boundaryBuf.length;
    if (buffer[pos] === 0x2d && buffer[pos + 1] === 0x2d) break; // -- closing
    if (buffer[pos] === 0x0d && buffer[pos + 1] === 0x0a) pos += 2;

    const nextBoundary = buffer.indexOf(boundaryBuf, pos);
    if (nextBoundary === -1) break;

    let part = buffer.subarray(pos, nextBoundary);
    if (part.length >= 2 && part[part.length - 2] === 0x0d && part[part.length - 1] === 0x0a) {
      part = part.subarray(0, part.length - 2);
    }

    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd === -1) {
      pos = nextBoundary;
      continue;
    }

    const headerText = part.subarray(0, headerEnd).toString('utf8');
    const body = part.subarray(headerEnd + 4);
    const dispMatch = /name="([^"]+)"/i.exec(headerText);
    if (!dispMatch) {
      pos = nextBoundary;
      continue;
    }
    const name = dispMatch[1];
    const fileMatch = /filename="([^"]*)"/i.exec(headerText);
    if (fileMatch) {
      const ctMatch = /Content-Type:\s*([^\r\n;]+)/i.exec(headerText);
      files[name] = {
        filename: path.basename(fileMatch[1]),
        mimeType: (ctMatch ? ctMatch[1].trim() : 'application/octet-stream').toLowerCase(),
        data: body,
      };
    } else {
      fields[name] = body.toString('utf8');
    }

    pos = nextBoundary;
  }

  return { fields, files };
}

function saveUploadedImage(file) {
  if (!file || !file.data || !file.data.length) {
    throw Object.assign(new Error('Image file is empty'), { status: 400 });
  }
  const extFromMime = ALLOWED_IMAGE_MIMES.get(file.mimeType);
  const extFromName = path.extname(file.filename || '').toLowerCase();
  const safeExt = extFromMime || (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(extFromName) ? extFromName : '');
  if (!safeExt) {
    throw Object.assign(new Error('Please upload a JPG, PNG, WebP, or GIF image.'), { status: 400 });
  }
  const normalizedExt = safeExt === '.jpeg' ? '.jpg' : safeExt;
  const filename = `ibk-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${normalizedExt}`;
  const targetPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(targetPath, file.data);
  return `/uploads/${filename}`;
}

function deleteUploadIfLocal(imgUrl) {
  if (!imgUrl || !imgUrl.startsWith('/uploads/')) return;
  const safeName = path.basename(imgUrl);
  const fullPath = path.join(UPLOADS_DIR, safeName);
  if (fs.existsSync(fullPath)) {
    try { fs.unlinkSync(fullPath); } catch { /* ignore */ }
  }
}

function sanitizeArtwork(art) {
  return {
    id: art.id,
    title: art.title,
    category: art.category,
    size: art.size,
    price: art.price,
    status: art.status,
    fit: art.fit,
    image: art.image,
    alt: art.alt,
    story: art.story,
    featured: Boolean(art.featured),
    order: art.order ?? 0,
    createdAt: art.createdAt,
  };
}

function serveStaticFile(res, filePath) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isImmutable = ext === '.woff2' || filePath.includes(`${path.sep}uploads${path.sep}`) || filePath.includes(`${path.sep}assets${path.sep}`);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': isImmutable ? 'public, max-age=604800' : 'no-cache',
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function requireAuth(req, res) {
  if (!isAuthenticated(req)) {
    sendJson(res, 401, { error: 'Please sign in to access the studio admin.' });
    return false;
  }
  return true;
}

async function handleApi(req, res, pathname, urlObj) {
  const method = req.method || 'GET';

  // ---- PUBLIC ENDPOINTS ----

  if (method === 'GET' && pathname === '/api/gallery') {
    const store = readStore();
    const artworks = store.artworks
      .filter((a) => a.status !== 'Draft')
      .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (a.order ?? 0) - (b.order ?? 0))
      .map(sanitizeArtwork);
    const featured = store.artworks.find((a) => a.featured && a.status !== 'Draft') || artworks[0] || null;
    return sendJson(res, 200, {
      settings: store.settings,
      artworks: store.artworks
        .filter((a) => a.status !== 'Draft')
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map(sanitizeArtwork),
      featured: featured ? sanitizeArtwork(featured) : null,
    });
  }

  if (method === 'POST' && pathname === '/api/subscribe') {
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    const store = readStore();
    if (!store.subscribers.some((s) => s.email === email)) {
      store.subscribers.unshift({
        id: `sub-${Date.now()}`,
        email,
        createdAt: new Date().toISOString(),
      });
      writeStore(store);
    }
    return sendJson(res, 201, { ok: true, message: 'Thank you for joining the studio list.' });
  }

  if (method === 'POST' && pathname === '/api/custom-orders') {
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const idea = String(body.idea || '').trim();
    const size = String(body.size || '').trim();
    const budget = String(body.budget || '').trim();
    if (!name || !email || !idea) {
      return sendJson(res, 400, { error: 'Please include your name, email, and idea.' });
    }
    const store = readStore();
    const entry = {
      id: `cust-${Date.now()}`,
      name,
      email,
      phone,
      size,
      budget,
      idea,
      status: 'New',
      createdAt: new Date().toISOString(),
    };
    store.customOrders.unshift(entry);
    writeStore(store);
    return sendJson(res, 201, { ok: true, inquiry: entry });
  }

  if (method === 'POST' && pathname === '/api/orders') {
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const address = String(body.address || '').trim();
    const notes = String(body.notes || '').trim();
    const itemIds = Array.isArray(body.itemIds) ? body.itemIds : [];
    if (!name || !email || !itemIds.length) {
      return sendJson(res, 400, { error: 'Please add at least one piece and provide your name and email.' });
    }
    const store = readStore();
    const items = itemIds
      .map((id) => store.artworks.find((a) => a.id === id))
      .filter(Boolean)
      .map((a) => ({ id: a.id, title: a.title, price: a.price, size: a.size, image: a.image }));
    if (!items.length) {
      return sendJson(res, 400, { error: 'Selected pieces could not be found.' });
    }
    const total = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
    const order = {
      id: `ord-${Date.now()}`,
      name,
      email,
      phone,
      address,
      notes,
      items,
      total,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    store.orders.unshift(order);
    writeStore(store);
    return sendJson(res, 201, { ok: true, order });
  }

  // ---- AUTH ENDPOINTS ----

  if (method === 'GET' && pathname === '/api/admin/session') {
    return sendJson(res, 200, { authenticated: isAuthenticated(req) });
  }

  if (method === 'POST' && pathname === '/api/admin/login') {
    const body = await readJsonBody(req);
    const password = String(body.password || '');
    const store = readStore();
    if (!verifyPassword(password, store.adminPasswordHash)) {
      return sendJson(res, 401, { error: 'Incorrect studio password.' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { createdAt: Date.now() });
    return sendJson(
      res,
      200,
      { ok: true, token },
      { 'Set-Cookie': `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}` }
    );
  }

  if (method === 'POST' && pathname === '/api/admin/logout') {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE];
    if (token) sessions.delete(token);
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` }
    );
  }

  // ---- PROTECTED ADMIN ENDPOINTS ----

  if (pathname.startsWith('/api/admin/')) {
    if (!requireAuth(req, res)) return;
  }

  if (method === 'GET' && pathname === '/api/admin/overview') {
    const store = readStore();
    return sendJson(res, 200, {
      settings: store.settings,
      artworks: store.artworks
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map(sanitizeArtwork),
      orders: store.orders,
      customOrders: store.customOrders,
      subscribers: store.subscribers,
    });
  }

  if (method === 'POST' && pathname === '/api/admin/artworks') {
    const contentType = req.headers['content-type'] || '';
    let title, category, size, price, status, fit, story, featured, alt, imageUrl;

    if (contentType.includes('multipart/form-data')) {
      const buf = await readRawBody(req);
      const { fields, files } = parseMultipart(buf, contentType);
      title = String(fields.title || '').trim();
      category = fields.category === 'Drawing' ? 'Drawing' : 'Painting';
      size = String(fields.size || '').trim();
      price = Number(String(fields.price || '0').replace(/[^\d.]/g, '')) || 0;
      status = ['Available', 'Sold', 'Draft'].includes(fields.status) ? fields.status : 'Available';
      fit = fields.fit === 'cover' ? 'cover' : 'contain';
      story = String(fields.story || '').trim();
      featured = fields.featured === 'true' || fields.featured === 'on' || fields.featured === '1';
      alt = String(fields.alt || title || 'IBKCREATES artwork').trim();
      if (!files.image) {
        return sendJson(res, 400, { error: 'Please select an image file to upload.' });
      }
      imageUrl = saveUploadedImage(files.image);
    } else {
      const body = await readJsonBody(req);
      title = String(body.title || '').trim();
      category = body.category === 'Drawing' ? 'Drawing' : 'Painting';
      size = String(body.size || '').trim();
      price = Number(String(body.price || '0').replace(/[^\d.]/g, '')) || 0;
      status = ['Available', 'Sold', 'Draft'].includes(body.status) ? body.status : 'Available';
      fit = body.fit === 'cover' ? 'cover' : 'contain';
      story = String(body.story || '').trim();
      featured = Boolean(body.featured);
      alt = String(body.alt || title || 'IBKCREATES artwork').trim();
      imageUrl = String(body.image || '').trim();
    }

    if (!title) {
      return sendJson(res, 400, { error: 'Please enter a title for the artwork.' });
    }
    if (!imageUrl) {
      return sendJson(res, 400, { error: 'Please upload an artwork image.' });
    }

    const store = readStore();
    if (featured) {
      store.artworks.forEach((a) => { a.featured = false; });
    }
    const maxOrder = store.artworks.reduce((m, a) => Math.max(m, a.order ?? 0), 0);
    const artwork = {
      id: `art-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title,
      category,
      size: size || 'Original piece',
      price,
      status,
      fit,
      image: imageUrl,
      alt,
      story,
      featured,
      order: 0,
      createdAt: new Date().toISOString(),
    };
    // Place newly uploaded pieces at the top of the gallery
    store.artworks.forEach((a) => { a.order = (a.order ?? 0) + 1; });
    store.artworks.unshift(artwork);
    if (!store.artworks.length && maxOrder === 0) artwork.order = 1;
    writeStore(store);
    return sendJson(res, 201, { ok: true, artwork: sanitizeArtwork(artwork) });
  }

  const artworkIdMatch = /^\/api\/admin\/artworks\/([^/]+)$/.exec(pathname);
  if (artworkIdMatch) {
    const id = decodeURIComponent(artworkIdMatch[1]);
    const store = readStore();
    const idx = store.artworks.findIndex((a) => a.id === id);
    if (idx === -1) {
      return sendJson(res, 404, { error: 'Artwork not found.' });
    }

    if (method === 'PUT' || method === 'PATCH') {
      const contentType = req.headers['content-type'] || '';
      const existing = store.artworks[idx];
      let updates = {};
      if (contentType.includes('multipart/form-data')) {
        const buf = await readRawBody(req);
        const { fields, files } = parseMultipart(buf, contentType);
        if (fields.title !== undefined) updates.title = String(fields.title).trim();
        if (fields.category !== undefined) updates.category = fields.category === 'Drawing' ? 'Drawing' : 'Painting';
        if (fields.size !== undefined) updates.size = String(fields.size).trim();
        if (fields.price !== undefined) updates.price = Number(String(fields.price).replace(/[^\d.]/g, '')) || 0;
        if (fields.status !== undefined && ['Available', 'Sold', 'Draft'].includes(fields.status)) updates.status = fields.status;
        if (fields.fit !== undefined) updates.fit = fields.fit === 'cover' ? 'cover' : 'contain';
        if (fields.story !== undefined) updates.story = String(fields.story).trim();
        if (fields.alt !== undefined) updates.alt = String(fields.alt).trim();
        if (fields.featured !== undefined) {
          updates.featured = fields.featured === 'true' || fields.featured === 'on' || fields.featured === '1';
        }
        if (files.image && files.image.data && files.image.data.length) {
          const newUrl = saveUploadedImage(files.image);
          deleteUploadIfLocal(existing.image);
          updates.image = newUrl;
        }
      } else {
        const body = await readJsonBody(req);
        if (body.title !== undefined) updates.title = String(body.title).trim();
        if (body.category !== undefined) updates.category = body.category === 'Drawing' ? 'Drawing' : 'Painting';
        if (body.size !== undefined) updates.size = String(body.size).trim();
        if (body.price !== undefined) updates.price = Number(String(body.price).replace(/[^\d.]/g, '')) || 0;
        if (body.status !== undefined && ['Available', 'Sold', 'Draft'].includes(body.status)) updates.status = body.status;
        if (body.fit !== undefined) updates.fit = body.fit === 'cover' ? 'cover' : 'contain';
        if (body.story !== undefined) updates.story = String(body.story).trim();
        if (body.alt !== undefined) updates.alt = String(body.alt).trim();
        if (body.featured !== undefined) updates.featured = Boolean(body.featured);
      }

      if (updates.featured === true) {
        store.artworks.forEach((a) => { a.featured = false; });
      }
      store.artworks[idx] = { ...existing, ...updates };
      writeStore(store);
      return sendJson(res, 200, { ok: true, artwork: sanitizeArtwork(store.artworks[idx]) });
    }

    if (method === 'DELETE') {
      const [removed] = store.artworks.splice(idx, 1);
      deleteUploadIfLocal(removed.image);
      writeStore(store);
      return sendJson(res, 200, { ok: true });
    }
  }

  if (method === 'PUT' && pathname === '/api/admin/settings') {
    const contentType = req.headers['content-type'] || '';
    const store = readStore();
    const s = store.settings;

    if (contentType.includes('multipart/form-data')) {
      const buf = await readRawBody(req);
      const { fields, files } = parseMultipart(buf, contentType);
      const editable = [
        'tagline', 'footerTagline', 'copyright',
        'customOrderHeading', 'customOrderText',
        'aboutHeading', 'aboutText',
        'instagramUrl', 'whatsapp', 'email', 'heroAlt',
      ];
      for (const key of editable) {
        if (fields[key] !== undefined) s[key] = String(fields[key]).trim();
      }
      if (files.aboutImage && files.aboutImage.data && files.aboutImage.data.length) {
        const newUrl = saveUploadedImage(files.aboutImage);
        deleteUploadIfLocal(s.aboutImage);
        s.aboutImage = newUrl;
      }
      if (files.heroImage && files.heroImage.data && files.heroImage.data.length) {
        const newUrl = saveUploadedImage(files.heroImage);
        deleteUploadIfLocal(s.heroImage);
        s.heroImage = newUrl;
      }
    } else {
      const body = await readJsonBody(req);
      const editable = [
        'tagline', 'footerTagline', 'copyright',
        'customOrderHeading', 'customOrderText',
        'aboutHeading', 'aboutText',
        'instagramUrl', 'whatsapp', 'email', 'heroAlt',
      ];
      for (const key of editable) {
        if (body[key] !== undefined) s[key] = String(body[key]).trim();
      }
    }

    writeStore(store);
    return sendJson(res, 200, { ok: true, settings: store.settings });
  }

  if (method === 'POST' && pathname === '/api/admin/password') {
    const body = await readJsonBody(req);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    const store = readStore();
    if (!verifyPassword(currentPassword, store.adminPasswordHash)) {
      return sendJson(res, 400, { error: 'Current password is incorrect.' });
    }
    if (newPassword.length < 6) {
      return sendJson(res, 400, { error: 'New password must be at least 6 characters.' });
    }
    store.adminPasswordHash = hashPassword(newPassword);
    writeStore(store);
    return sendJson(res, 200, { ok: true });
  }

  const orderStatusMatch = /^\/api\/admin\/(orders|custom-orders)\/([^/]+)$/.exec(pathname);
  if (orderStatusMatch && (method === 'PATCH' || method === 'DELETE')) {
    const collection = orderStatusMatch[1] === 'orders' ? 'orders' : 'customOrders';
    const id = decodeURIComponent(orderStatusMatch[2]);
    const store = readStore();
    const list = store[collection];
    const idx = list.findIndex((i) => i.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Record not found.' });
    if (method === 'DELETE') {
      list.splice(idx, 1);
    } else {
      const body = await readJsonBody(req);
      if (body.status) list[idx].status = String(body.status);
    }
    writeStore(store);
    return sendJson(res, 200, { ok: true });
  }

  const subDeleteMatch = /^\/api\/admin\/subscribers\/([^/]+)$/.exec(pathname);
  if (subDeleteMatch && method === 'DELETE') {
    const id = decodeURIComponent(subDeleteMatch[1]);
    const store = readStore();
    store.subscribers = store.subscribers.filter((s) => s.id !== id);
    writeStore(store);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'API endpoint not found.' });
}

ensureDirsAndStore();

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(urlObj.pathname);

    if (pathname.startsWith('/api/')) {
      return await handleApi(req, res, pathname, urlObj);
    }

    if (pathname.startsWith('/uploads/')) {
      const rel = path.normalize(pathname.replace(/^\/uploads\//, '')).replace(/^(\.\.(\/|\\|$))+/, '');
      const fullPath = path.join(UPLOADS_DIR, rel);
      if (!fullPath.startsWith(UPLOADS_DIR)) {
        res.writeHead(403);
        return res.end('Forbidden');
      }
      return serveStaticFile(res, fullPath);
    }

    if (pathname === '/admin' || pathname === '/admin/') {
      return serveStaticFile(res, path.join(PUBLIC_DIR, 'admin.html'));
    }

    if (pathname === '/' || pathname === '/index.html') {
      return serveStaticFile(res, path.join(PUBLIC_DIR, 'index.html'));
    }

    const safeRel = path.normalize(pathname.replace(/^\/+/, '')).replace(/^(\.\.(\/|\\|$))+/, '');
    const staticPath = path.join(PUBLIC_DIR, safeRel);
    if (staticPath.startsWith(PUBLIC_DIR) && fs.existsSync(staticPath) && fs.statSync(staticPath).isFile()) {
      return serveStaticFile(res, staticPath);
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  } catch (err) {
    console.error('Request error:', err);
    const status = err.status || 500;
    if (!res.headersSent) {
      sendJson(res, status, { error: err.message || 'Internal server error' });
    } else {
      res.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`IBKCREATES server running at http://localhost:${PORT}`);
  console.log(`Storefront: http://localhost:${PORT}/`);
  console.log(`Admin studio: http://localhost:${PORT}/admin`);
  console.log(`Default admin password: ${process.env.ADMIN_PASSWORD || 'ibk2026'}`);
});
