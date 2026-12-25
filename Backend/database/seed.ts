import 'dotenv/config';
import bcrypt from 'bcryptjs';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { closeDatabasePool, dbPool } from '../src/config/database.js';

async function seed() {
  console.warn('[db:seed] Starting idempotent MyTownMap seed...');

  const adminPass = await bcrypt.hash('Admin@12345', 10);
  const agentPass = await bcrypt.hash('Agent@12345', 10);
  const buyerPass = await bcrypt.hash('Buyer@12345', 10);

  // 1. Users (Super Admin, Admin, Agent, Customer)
  const usersToSeed = [
    ['Ankit Pandey (Super Admin)', 'superadmin@mytownmap.com', '+91 98200 10001', adminPass, 'super_admin'],
    ['Priya Kapoor (Admin)', 'admin@mytownmap.com', '+91 98200 10002', adminPass, 'admin'],
    ['Ananya Deshmukh', 'ananya@mytownmap.com', '+91 98200 12345', agentPass, 'agent'],
    ['Aarav Mehta', 'buyer@mytownmap.com', '+91 98200 99887', buyerPass, 'customer'],
  ] as const;

  for (const [name, email, phone, hash, role] of usersToSeed) {
    await dbPool.execute(
      `INSERT IGNORE INTO users (name, email, phone, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [name, email, phone, hash, role],
    );
  }

  const [ananyaUsers] = await dbPool.query<RowDataPacket[]>(
    "SELECT id FROM users WHERE email = 'ananya@mytownmap.com' LIMIT 1",
  );
  const ananyaUserId = ananyaUsers[0]?.id ? Number(ananyaUsers[0].id) : null;

  // 2. Agents
  const agents = [
    {
      userId: ananyaUserId,
      slug: 'ananya-deshmukh',
      name: 'Ananya Deshmukh',
      title: 'Senior Luxury Advisor',
      bio: '11+ years advising HNI families and NRI investors across Bandra West, Pali Hill, and Worli Sea Face.',
      license: 'A51900018422',
      exp: 11,
      langs: ['English', 'Hindi', 'Marathi'],
      specs: ['Luxury Penthouses', 'Waterfront Villas', 'NRI Advisory'],
      phone: '+91 98200 12345',
      whatsapp: '919820012345',
      email: 'ananya@mytownmap.com',
    },
    {
      userId: null,
      slug: 'rohan-kulkarni',
      name: 'Rohan Kulkarni',
      title: 'Principal Residential Specialist',
      bio: 'Specialist in Powai, Thane West, and Palm Beach Road Navi Mumbai family residences.',
      license: 'A51700024910',
      exp: 8,
      langs: ['English', 'Hindi', 'Marathi'],
      specs: ['Premium Apartments', 'Gated Townships', 'New Launches'],
      phone: '+91 98200 54321',
      whatsapp: '919820054321',
      email: 'rohan@mytownmap.com',
    },
    {
      userId: null,
      slug: 'meera-nair',
      name: 'Meera Nair',
      title: 'Commercial Portfolio Director',
      bio: 'Advising corporate occupiers and family offices on Grade-A commercial offices in BKC and Worli.',
      license: 'A51800031094',
      exp: 10,
      langs: ['English', 'Hindi', 'Malayalam'],
      specs: ['Grade-A Offices', 'Pre-Leased Assets', 'Commercial Advisory'],
      phone: '+91 98200 67890',
      whatsapp: '919820067890',
      email: 'meera@mytownmap.com',
    },
  ];

  for (const a of agents) {
    await dbPool.execute(
      `INSERT IGNORE INTO agents
        (user_id, slug, name, title, bio, license_number, experience_years, languages_json, specialties_json, phone, whatsapp, email, is_featured, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`,
      [
        a.userId,
        a.slug,
        a.name,
        a.title,
        a.bio,
        a.license,
        a.exp,
        JSON.stringify(a.langs),
        JSON.stringify(a.specs),
        a.phone,
        a.whatsapp,
        a.email,
      ],
    );
  }

  const [agentRows] = await dbPool.query<RowDataPacket[]>('SELECT id, slug FROM agents');
  const agentIdBySlug = new Map(agentRows.map((r) => [String(r.slug), Number(r.id)]));

  // 3. Properties
  const properties = [
    {
      slug: 'sea-view-4bhk-penthouse-bandra-west',
      title: 'Sea-View 4 BHK Sky Penthouse at Pali Hill',
      listing: 'buy',
      type: 'Penthouse',
      category: 'Luxury',
      price: 145000000,
      location: 'Bandra',
      city: 'Mumbai',
      address: 'Pali Hill, Bandra West, Mumbai 400050',
      lat: 19.0607,
      lng: 72.8286,
      beds: 4,
      baths: 5,
      carpet: 3450,
      builtup: 4200,
      furnishing: 'Fully Furnished',
      parking: 3,
      possession: 'Ready to Move',
      desc: 'Commanding uninterrupted Arabian Sea panoramas from the 32nd floor with double-height travertine living spaces and wraparound terrace.',
      amenities: ['Private Elevator', 'Sea-Facing Terrace', 'Infinity Pool', '24/7 Concierge', 'Smart Home'],
      nearby: [
        { name: 'Carter Road Promenade', distance: '0.8 km', category: 'Lifestyle' },
        { name: 'Lilavati Hospital', distance: '2.1 km', category: 'Healthcare' },
      ],
      featured: 1,
      luxury: 1,
      agent: 'ananya-deshmukh',
      image: '/images/properties/penthouse.jpg',
    },
    {
      slug: 'contemporary-waterfront-5bhk-villa-worli',
      title: 'Contemporary 5 BHK Private Pool Villa',
      listing: 'buy',
      type: 'Villa',
      category: 'Luxury',
      price: 210000000,
      location: 'Worli',
      city: 'Mumbai',
      address: 'Worli Sea Face Enclave, Mumbai 400018',
      lat: 19.0096,
      lng: 72.8156,
      beds: 5,
      baths: 6,
      carpet: 5200,
      builtup: 6100,
      furnishing: 'Fully Furnished',
      parking: 4,
      possession: 'Ready to Move',
      desc: 'Architectural sanctuary crafted in limestone, glass, and teak with a heated infinity pool and landscaped private courtyard.',
      amenities: ['Private Infinity Pool', 'Landscaped Courtyard', 'Home Theatre', 'Biometric Access'],
      nearby: [{ name: 'Worli Sea Face', distance: '0.4 km', category: 'Lifestyle' }],
      featured: 1,
      luxury: 1,
      agent: 'ananya-deshmukh',
      image: '/images/properties/villa.jpg',
    },
    {
      slug: 'luxury-3bhk-apartment-in-navi-mumbai',
      title: 'Luxury 3 BHK Lake-Facing Residence in Palm Beach',
      listing: 'buy',
      type: 'Apartment',
      category: 'Residential',
      price: 38500000,
      location: 'Navi Mumbai',
      city: 'Navi Mumbai',
      address: 'Palm Beach Road, Sector 19, Sanpada, Navi Mumbai 400705',
      lat: 19.0644,
      lng: 73.0052,
      beds: 3,
      baths: 3,
      carpet: 1680,
      builtup: 2150,
      furnishing: 'Semi-Furnished',
      parking: 2,
      possession: 'Ready to Move',
      desc: 'Thoughtfully proportioned 3 BHK residence overlooking tranquil green promenades along Palm Beach Road.',
      amenities: ['Clubhouse & Spa', 'Swimming Pool', 'Jogging Track', '24/7 CCTV'],
      nearby: [{ name: 'Palm Beach Galleria', distance: '1.1 km', category: 'Shopping' }],
      featured: 1,
      luxury: 0,
      agent: 'rohan-kulkarni',
      image: '/images/properties/apartment.jpg',
    },
    {
      slug: 'grade-a-executive-office-suite-bkc',
      title: 'Grade-A Executive Commercial Floor Plate at BKC',
      listing: 'rent',
      type: 'Commercial Space',
      category: 'Commercial',
      price: 425000,
      location: 'BKC',
      city: 'Mumbai',
      address: 'G Block, Bandra Kurla Complex, Mumbai 400051',
      lat: 19.0653,
      lng: 72.8682,
      beds: 0,
      baths: 4,
      carpet: 3200,
      builtup: 4100,
      furnishing: 'Fully Furnished',
      parking: 6,
      possession: 'Ready to Move',
      desc: 'LEED Platinum Grade-A office floor in BKC configured with reception, 28 workstations, 3 partner cabins, and glass boardroom.',
      amenities: ['LEED Platinum', '100% Power Backup', 'Executive Boardroom', 'Valet Parking'],
      nearby: [{ name: 'Jio World Centre', distance: '0.6 km', category: 'Business' }],
      featured: 1,
      luxury: 1,
      agent: 'meera-nair',
      image: '/images/properties/commercial.jpg',
    },
  ];

  for (const p of properties) {
    const [existing] = await dbPool.query<RowDataPacket[]>(
      'SELECT id FROM properties WHERE slug = ? LIMIT 1',
      [p.slug],
    );
    if (existing.length > 0) continue;

    const [res] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO properties (
        slug, title, listing_type, property_type, category, price, location, city, address,
        latitude, longitude, bedrooms, bathrooms, carpet_area, builtup_area, furnishing, parking,
        possession_status, description, amenities_json, nearby_json, status, is_featured, is_luxury, agent_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      [
        p.slug,
        p.title,
        p.listing,
        p.type,
        p.category,
        p.price,
        p.location,
        p.city,
        p.address,
        p.lat,
        p.lng,
        p.beds,
        p.baths,
        p.carpet,
        p.builtup,
        p.furnishing,
        p.parking,
        p.possession,
        p.desc,
        JSON.stringify(p.amenities),
        JSON.stringify(p.nearby),
        p.featured,
        p.luxury,
        agentIdBySlug.get(p.agent) ?? null,
      ],
    );

    await dbPool.execute(
      `INSERT INTO property_media (property_id, media_type, url, alt_text, is_featured, display_order)
       VALUES (?, 'image', ?, ?, 1, 0)`,
      [res.insertId, p.image, p.title],
    );
  }

  // 4. Announcements
  const [annCount] = await dbPool.query<RowDataPacket[]>('SELECT COUNT(*) AS c FROM announcements');
  if (Number(annCount[0]?.c ?? 0) === 0) {
    await dbPool.execute(
      `INSERT INTO announcements (message, badge, link_url, link_label, variant, is_active, display_order)
       VALUES
        ('Private Preview: New Sea-Facing Residences at Worli & Bandra West — Book a Viewing Today.', 'NEW LAUNCH', '/properties?luxury=true', 'Explore', 'info', 1, 0),
        ('Zero Hidden Fees • 100% RERA & Title Verified Properties Across Mumbai & Navi Mumbai.', 'VERIFIED', '/properties', 'Browse All', 'info', 1, 1)`,
    );
  }

  // 5. Testimonials
  const [testCount] = await dbPool.query<RowDataPacket[]>('SELECT COUNT(*) AS c FROM testimonials');
  if (Number(testCount[0]?.c ?? 0) === 0) {
    await dbPool.execute(
      `INSERT INTO testimonials (client_name, client_role, location, rating, quote, is_active, display_order)
       VALUES
        ('Vikramaditya & Nisha Mehta', 'Homebuyers', 'Bandra West', 5, 'MyTownMap curated three off-market residences that matched our exact brief. Their legal diligence made acquiring our home effortless.', 1, 0),
        ('Siddharth Rao', 'Managing Director', 'BKC', 5, 'Their commercial advisory team secured our 3,200 sq.ft. Grade-A office floor in BKC in just three weeks.', 1, 1),
        ('Dr. Kavita Iyer', 'Investor', 'Navi Mumbai', 5, 'Every carpet area figure and RERA record was verified upfront. Truly refined advisory.', 1, 2)`,
    );
  }

  // 6. Blog Posts
  const blogPosts = [
    {
      slug: 'mumbai-luxury-real-estate-outlook-2026',
      title: 'Mumbai Luxury Real Estate Outlook: Coastal Road & BKC Value Drivers',
      excerpt: 'How new transit corridors are reshaping capital appreciation across Worli, Bandra, and Navi Mumbai.',
      content:
        'Mumbai luxury real estate continues to demonstrate resilient demand driven by infrastructure upgrades including the Mumbai Coastal Road, Metro Line 3, and the upcoming Navi Mumbai International Airport.\n\nDiscerning buyers increasingly prioritize verified RERA documentation, spacious carpet areas, low-density towers, and sea or green views.',
      category: 'Market Report',
      cover: '/images/hero-real-estate.jpg',
    },
    {
      slug: 'rera-checklist-before-buying-residence',
      title: 'The Essential 12-Point Legal & RERA Checklist Before Closing a Home',
      excerpt: 'From carpet area verification to title search reports — safeguard your investment with institutional rigor.',
      content:
        'Before signing an Agreement for Sale, always verify MahaRERA registration, commencement and occupancy certificates, 30-year title search report, sanctioned floor plans, and society NOC.\n\nAt MyTownMap, our legal desk conducts this verification before any listing goes live.',
      category: 'Buyer Guide',
      cover: '/images/properties/apartment.jpg',
    },
    {
      slug: 'commercial-yields-bkc-vs-lower-parel',
      title: 'Commercial Rental Yields: Comparing Grade-A Assets in BKC vs. Worli',
      excerpt: 'An institutional lens on occupancy trends, tenant profiles, and long-term lease escalation.',
      content:
        'Grade-A commercial assets in BKC and Worli have maintained sub-8% vacancy rates supported by BFSI, consulting, and global capability centers.\n\nWell-positioned LEED-certified floor plates consistently deliver 7.5%–8.8% gross rental yields alongside steady capital growth.',
      category: 'Investment',
      cover: '/images/properties/commercial.jpg',
    },
  ];

  for (const post of blogPosts) {
    await dbPool.execute(
      `INSERT IGNORE INTO blog_posts (slug, title, excerpt, content, category, cover_image, author_name, status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, 'MyTownMap Editorial', 'published', NOW())`,
      [post.slug, post.title, post.excerpt, post.content, post.category, post.cover],
    );
  }

  console.warn('[db:seed] Seed completed successfully.');
}

seed()
  .then(async () => {
    await closeDatabasePool();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[db:seed] Seed failed:', err);
    await closeDatabasePool();
    process.exit(1);
  });
