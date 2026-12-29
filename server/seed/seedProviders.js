const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const Category = require('../models/Category');
const Provider = require('../models/Provider');
const User = require('../models/User');
const Review = require('../models/Review');
const ServiceRequest = require('../models/ServiceRequest');

const CITY = 'Hyderabad';

// Demo customers who write the demo reviews. Their accounts get random
// passwords that are never shared, like the demo provider accounts.
const demoCustomers = [
  'Ravi Kumar', 'Priya Sharma', 'Venkat Rao', 'Anjali Reddy',
  'Suresh Babu', 'Kavya Nair', 'Mahesh Yadav', 'Divya Patel',
  'Arjun Verma', 'Lakshmi Devi', 'Naveen Kumar', 'Sneha Iyer'
];

const reviewComments = [
  'Came on time and fixed the issue neatly. Very happy with the work.',
  'Good work at a fair price. I will call them again for the next job.',
  'Polite and professional. The work was done in one visit.',
  'Booked in the morning and the job was finished the same day. Recommended.',
  'Knew what they were doing and explained the problem clearly.'
];

// Rotating patterns keep ratings between 4.0 and 5.0 without every review being 5.
const ratingPatterns = [
  [5, 5], [5, 4], [5, 4, 5], [4, 5], [5, 5, 4], [5, 4, 4]
];

const DEMO_REQUEST_NOTE = 'Demo completed job for seeded review.';
const demoCustomerEmail = (n) => `demo.customer.${n + 1}@primeservices.local`;

// Three approved demo providers for every category. Safe to run more than once:
// each provider is matched on its demo account email and updated in place.
const providers = [
  // Electrician
  {
    slug: 'electrician', businessName: 'Sri Balaji Electricals', area: 'Kukatpally',
    servicesOffered: 'House wiring, switchboard repair, fan installation, MCB replacement',
    experienceYears: 12, priceFrom: 249, priceUnit: 'visit', availability: 'Mon-Sat, 9 AM - 8 PM'
  },
  {
    slug: 'electrician', businessName: 'Voltage Point Electricians', area: 'Dilsukhnagar',
    servicesOffered: 'House wiring, inverter setup, light fitting, earthing check',
    experienceYears: 8, priceFrom: 199, priceUnit: 'visit', availability: 'Daily, 8 AM - 9 PM'
  },
  {
    slug: 'electrician', businessName: 'SafeWire Home Electrical', area: 'Miyapur',
    servicesOffered: 'Short-circuit repair, new connections, appliance points, LED fittings',
    experienceYears: 6, priceFrom: 299, priceUnit: 'visit', availability: 'Mon-Sun, 10 AM - 7 PM'
  },

  // Plumber
  {
    slug: 'plumber', businessName: 'Sai Ram Plumbing Works', area: 'Kothapet',
    servicesOffered: 'Tap repair, leak fixing, pipeline work, bathroom fittings',
    experienceYears: 10, priceFrom: 249, priceUnit: 'visit', availability: 'Mon-Sat, 8 AM - 8 PM'
  },
  {
    slug: 'plumber', businessName: 'FlowFix Plumbers', area: 'Ameerpet',
    servicesOffered: 'Blocked drain cleaning, water tank cleaning, motor installation, pipe replacement',
    experienceYears: 7, priceFrom: 299, priceUnit: 'visit', availability: 'Daily, 7 AM - 10 PM'
  },
  {
    slug: 'plumber', businessName: 'Sri Ganesh Plumbing Services', area: 'Uppal',
    servicesOffered: 'Bathroom fittings, sink repair, CPVC pipeline, leakage repair',
    experienceYears: 9, priceFrom: 249, priceUnit: 'visit', availability: 'Mon-Sun, 9 AM - 7 PM'
  },

  // AC Repair & Servicing
  {
    slug: 'ac-repair-and-servicing', businessName: 'Cool Breeze AC Care', area: 'Gachibowli',
    servicesOffered: 'Split AC service, gas refill, PCB repair, AC installation',
    experienceYears: 11, priceFrom: 399, priceUnit: 'visit', availability: 'Daily, 9 AM - 9 PM'
  },
  {
    slug: 'ac-repair-and-servicing', businessName: 'FrostLine Aircon Experts', area: 'Begumpet',
    servicesOffered: 'Window and split AC service, deep cleaning, compressor repair, AMC',
    experienceYears: 8, priceFrom: 449, priceUnit: 'visit', availability: 'Mon-Sat, 9 AM - 8 PM'
  },
  {
    slug: 'ac-repair-and-servicing', businessName: 'IceCool AC Solutions', area: 'Secunderabad',
    servicesOffered: 'AC installation, gas charging, drain leak fix, regular maintenance',
    experienceYears: 6, priceFrom: 349, priceUnit: 'visit', availability: 'Daily, 10 AM - 8 PM'
  },

  // Home Appliance Repair
  {
    slug: 'home-appliance-repair', businessName: 'HomeCare Appliance Fix', area: 'Vanasthalipuram',
    servicesOffered: 'Washing machine, fridge, microwave and mixer repair',
    experienceYears: 12, priceFrom: 299, priceUnit: 'visit', availability: 'Mon-Sat, 9 AM - 8 PM'
  },
  {
    slug: 'home-appliance-repair', businessName: 'QuickFix Appliances', area: 'Chandanagar',
    servicesOffered: 'Washing machine drum repair, refrigerator gas charging, chimney service',
    experienceYears: 9, priceFrom: 349, priceUnit: 'visit', availability: 'Daily, 9 AM - 9 PM'
  },
  {
    slug: 'home-appliance-repair', businessName: 'Sri Lakshmi Appliance Works', area: 'Habsiguda',
    servicesOffered: 'Fridge, washing machine, dishwasher and oven repair',
    experienceYears: 7, priceFrom: 249, priceUnit: 'visit', availability: 'Mon-Sun, 8 AM - 8 PM'
  },

  // Home Cleaning
  {
    slug: 'home-cleaning', businessName: 'Shine Home Cleaning', area: 'Kondapur',
    servicesOffered: 'Deep home cleaning, kitchen cleaning, bathroom cleaning, sofa cleaning',
    experienceYears: 6, priceFrom: 199, priceUnit: 'hour', availability: 'Daily, 8 AM - 7 PM'
  },
  {
    slug: 'home-cleaning', businessName: 'Sparkle Nest Cleaners', area: 'KPHB',
    servicesOffered: 'Full home deep clean, move-in and move-out cleaning, balcony and window cleaning',
    experienceYears: 5, priceFrom: 599, priceUnit: 'job', availability: 'Mon-Sat, 9 AM - 6 PM'
  },
  {
    slug: 'home-cleaning', businessName: 'PureNest Home Services', area: 'Mehdipatnam',
    servicesOffered: 'Regular home cleaning, kitchen degreasing, floor scrubbing, dusting',
    experienceYears: 4, priceFrom: 179, priceUnit: 'hour', availability: 'Daily, 8 AM - 8 PM'
  },

  // Carpenter
  {
    slug: 'carpenter', businessName: 'Sri Krishna Wood Works', area: 'Karmanghat',
    servicesOffered: 'Door repair, furniture repair, modular kitchen fitting, bed assembly',
    experienceYears: 15, priceFrom: 299, priceUnit: 'visit', availability: 'Mon-Sat, 9 AM - 7 PM'
  },
  {
    slug: 'carpenter', businessName: 'CraftEdge Carpenters', area: 'Nizampet',
    servicesOffered: 'Cupboard making, door alignment, drawer repair, wooden polish',
    experienceYears: 9, priceFrom: 349, priceUnit: 'visit', availability: 'Daily, 9 AM - 8 PM'
  },
  {
    slug: 'carpenter', businessName: 'Balaji Furniture & Carpentry', area: 'Malakpet',
    servicesOffered: 'Sofa frame repair, dining table repair, window frames, hinge replacement',
    experienceYears: 8, priceFrom: 249, priceUnit: 'visit', availability: 'Mon-Sun, 10 AM - 7 PM'
  },

  // Bike & Car Mechanic
  {
    slug: 'bike-and-car-mechanic', businessName: 'Highway Auto Care', area: 'LB Nagar',
    servicesOffered: 'Bike servicing, car general service, brake repair, battery check',
    experienceYears: 10, priceFrom: 499, priceUnit: 'job', availability: 'Daily, 8 AM - 8 PM'
  },
  {
    slug: 'bike-and-car-mechanic', businessName: 'SpeedWrench Mechanics', area: 'Madhapur',
    servicesOffered: 'Doorstep bike service, car oil change, puncture repair, clutch work',
    experienceYears: 8, priceFrom: 299, priceUnit: 'visit', availability: 'Daily, 8 AM - 9 PM'
  },
  {
    slug: 'bike-and-car-mechanic', businessName: 'AutoMitra Garage', area: 'Dammaiguda',
    servicesOffered: 'Car servicing, AC check, wheel alignment, bike tune-up',
    experienceYears: 12, priceFrom: 599, priceUnit: 'job', availability: 'Mon-Sat, 9 AM - 8 PM'
  },

  // Pest Control
  {
    slug: 'pest-control', businessName: 'ShieldPest Services', area: 'Miyapur',
    servicesOffered: 'Cockroach control, termite treatment, mosquito fogging, bed bug treatment',
    experienceYears: 9, priceFrom: 899, priceUnit: 'job', availability: 'Daily, 8 AM - 7 PM'
  },
  {
    slug: 'pest-control', businessName: 'EcoGuard Pest Control', area: 'Kukatpally',
    servicesOffered: 'General pest control, termite pre and post construction, rodent control',
    experienceYears: 7, priceFrom: 999, priceUnit: 'job', availability: 'Mon-Sat, 9 AM - 7 PM'
  },
  {
    slug: 'pest-control', businessName: 'NoPest Home Care', area: 'Amberpet',
    servicesOffered: 'Cockroach gel, mosquito control, ant treatment, bed bug spray',
    experienceYears: 5, priceFrom: 749, priceUnit: 'job', availability: 'Daily, 9 AM - 8 PM'
  },

  // Painting Services
  {
    slug: 'painting-services', businessName: 'ColourCraft Painters', area: 'Bachupally',
    servicesOffered: 'Interior painting, exterior painting, texture finish, waterproof coating',
    experienceYears: 11, priceFrom: 199, priceUnit: 'hour', availability: 'Mon-Sat, 9 AM - 7 PM'
  },
  {
    slug: 'painting-services', businessName: 'FreshCoat Home Painters', area: 'Sainikpuri',
    servicesOffered: 'Wall putty, emulsion painting, wood polish, damp wall treatment',
    experienceYears: 8, priceFrom: 249, priceUnit: 'hour', availability: 'Mon-Sat, 9 AM - 7 PM'
  },
  {
    slug: 'painting-services', businessName: 'Rainbow Paint Works', area: 'Attapur',
    servicesOffered: 'Interior and exterior painting, terrace waterproofing, grill and gate painting',
    experienceYears: 6, priceFrom: 199, priceUnit: 'hour', availability: 'Daily, 8 AM - 8 PM'
  },

  // Water Purifier Service
  {
    slug: 'water-purifier-service', businessName: 'AquaPure RO Care', area: 'Tellapur',
    servicesOffered: 'RO service, filter replacement, purifier installation, water leak fix',
    experienceYears: 8, priceFrom: 299, priceUnit: 'visit', availability: 'Daily, 9 AM - 8 PM'
  },
  {
    slug: 'water-purifier-service', businessName: 'PureDrop Water Solutions', area: 'Kompally',
    servicesOffered: 'RO and UV purifier service, membrane change, new installation, AMC',
    experienceYears: 7, priceFrom: 349, priceUnit: 'visit', availability: 'Mon-Sat, 9 AM - 7 PM'
  },
  {
    slug: 'water-purifier-service', businessName: 'SafeSip Purifier Service', area: 'Hayathnagar',
    servicesOffered: 'All brand RO service, TDS check, filter cleaning, tap repair',
    experienceYears: 5, priceFrom: 249, priceUnit: 'visit', availability: 'Daily, 9 AM - 8 PM'
  },

  // Computer & Laptop Repair
  {
    slug: 'computer-and-laptop-repair', businessName: 'ByteFix Computer Care', area: 'Ameerpet',
    servicesOffered: 'Laptop repair, OS install, virus removal, screen replacement',
    experienceYears: 10, priceFrom: 399, priceUnit: 'visit', availability: 'Mon-Sat, 10 AM - 8 PM'
  },
  {
    slug: 'computer-and-laptop-repair', businessName: 'TechMend Laptop Service', area: 'SR Nagar',
    servicesOffered: 'Laptop charging port, keyboard replacement, data recovery, SSD upgrade',
    experienceYears: 8, priceFrom: 449, priceUnit: 'visit', availability: 'Daily, 10 AM - 8 PM'
  },
  {
    slug: 'computer-and-laptop-repair', businessName: 'ChipCare Computers', area: 'ECIL',
    servicesOffered: 'Desktop repair, motherboard service, printer setup, software installation',
    experienceYears: 9, priceFrom: 349, priceUnit: 'visit', availability: 'Mon-Sat, 10 AM - 7 PM'
  },

  // Home Tutor
  {
    slug: 'home-tutor', businessName: 'BrightMinds Home Tutors', area: 'Madhapur',
    servicesOffered: 'Maths and science classes for classes 6 to 10, state and CBSE syllabus',
    experienceYears: 6, priceFrom: 350, priceUnit: 'hour', availability: 'Mon-Sat, 4 PM - 8 PM'
  },
  {
    slug: 'home-tutor', businessName: 'ScholarPoint Tuition', area: 'Kothapet',
    servicesOffered: 'English, maths and science for classes 5 to 10',
    experienceYears: 9, priceFrom: 400, priceUnit: 'hour', availability: 'Mon-Sat, 5 PM - 8 PM'
  },
  {
    slug: 'home-tutor', businessName: 'Mentor Home Tuitions', area: 'AS Rao Nagar',
    servicesOffered: 'Physics and maths for intermediate, spoken English, all subjects for primary classes',
    experienceYears: 7, priceFrom: 300, priceUnit: 'hour', availability: 'Mon-Sun, 4 PM - 9 PM'
  },

  // Laundry & Ironing
  {
    slug: 'laundry-and-ironing', businessName: 'FreshFold Laundry', area: 'Hafeezpet',
    servicesOffered: 'Wash and fold, wash and iron, dry cleaning, express service',
    experienceYears: 6, priceFrom: 99, priceUnit: 'job', availability: 'Daily, 8 AM - 9 PM'
  },
  {
    slug: 'laundry-and-ironing', businessName: 'PressMate Ironing Service', area: 'Chikkadpally',
    servicesOffered: 'Doorstep ironing, saree starching, curtain ironing, steam press',
    experienceYears: 5, priceFrom: 49, priceUnit: 'job', availability: 'Mon-Sat, 8 AM - 8 PM'
  },
  {
    slug: 'laundry-and-ironing', businessName: 'CleanCloud Laundry', area: 'Narsingi',
    servicesOffered: 'Pickup and delivery laundry, dry cleaning, stain removal, blanket cleaning',
    experienceYears: 7, priceFrom: 129, priceUnit: 'job', availability: 'Daily, 8 AM - 9 PM'
  },

  // Packers & Movers
  {
    slug: 'packers-and-movers', businessName: 'SafeMove Packers & Movers', area: 'Uppal',
    servicesOffered: 'Home shifting, office relocation, packing, bike and car transport',
    experienceYears: 12, priceFrom: 1499, priceUnit: 'job', availability: 'Daily, 8 AM - 8 PM'
  },
  {
    slug: 'packers-and-movers', businessName: 'Shree Ram Relocations', area: 'Kukatpally',
    servicesOffered: 'Local and inter-city shifting, warehouse storage, loading and unloading',
    experienceYears: 9, priceFrom: 1299, priceUnit: 'job', availability: 'Mon-Sun, 8 AM - 8 PM'
  },
  {
    slug: 'packers-and-movers', businessName: 'SwiftShift Movers', area: 'Shamshabad',
    servicesOffered: 'House shifting, furniture packing, vehicle transport, unpacking',
    experienceYears: 7, priceFrom: 1799, priceUnit: 'job', availability: 'Daily, 7 AM - 9 PM'
  },

  // Geyser Repair
  {
    slug: 'geyser-repair', businessName: 'HotFix Geyser Care', area: 'Malkajgiri',
    servicesOffered: 'Geyser repair, element replacement, thermostat fix, new installation',
    experienceYears: 10, priceFrom: 299, priceUnit: 'visit', availability: 'Mon-Sat, 9 AM - 8 PM'
  },
  {
    slug: 'geyser-repair', businessName: 'AquaHeat Geyser Service', area: 'Nagole',
    servicesOffered: 'All brand geyser service, leakage repair, descaling, wiring check',
    experienceYears: 7, priceFrom: 349, priceUnit: 'visit', availability: 'Daily, 9 AM - 8 PM'
  },
  {
    slug: 'geyser-repair', businessName: 'WarmFlow Water Heater Repair', area: 'Lingampally',
    servicesOffered: 'Geyser installation, service, timer repair, tank leak fix',
    experienceYears: 6, priceFrom: 249, priceUnit: 'visit', availability: 'Mon-Sun, 9 AM - 7 PM'
  }
];

const demoEmail = (slug, index) => `demo.${slug}.${index + 1}@primeservices.local`;

const run = async () => {
  await connectDB();

  const categories = await Category.find().lean();
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const missing = [...new Set(providers.map((p) => p.slug))].filter((slug) => !bySlug.has(slug));
  if (missing.length > 0) {
    console.error('Run seedCategories.js first. Missing categories:', missing.join(', '));
    process.exit(1);
  }

  const seen = new Map();
  let created = 0;
  let updated = 0;
  const seeded = [];

  // Demo customer accounts, created once and reused on later runs.
  const customers = [];
  for (let i = 0; i < demoCustomers.length; i += 1) {
    const email = demoCustomerEmail(i);
    let customer = await User.findOne({ email });
    if (!customer) {
      const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      customer = await User.create({
        name: demoCustomers[i],
        email,
        passwordHash,
        role: 'customer'
      });
    }
    customers.push(customer);
  }

  for (const item of providers) {
    const n = seen.get(item.slug) || 0;
    seen.set(item.slug, n + 1);
    const email = demoEmail(item.slug, n);
    const category = bySlug.get(item.slug);

    const existingUser = await User.findOne({ email });
    let user = existingUser;
    if (user && user.role !== 'provider') {
      // Older demo accounts were saved as customers; a provider profile must
      // belong to a provider role account so the provider screens work.
      user.role = 'provider';
      await user.save();
    }
    if (!user) {
      // Demo accounts get a random password that is never shared, so nobody can
      // log in as them. They only exist because a provider profile needs an owner.
      const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
      user = await User.create({
        name: item.businessName,
        email,
        passwordHash,
        role: 'provider'
      });
    }

    const fields = {
      businessName: item.businessName,
      category: category._id,
      servicesOffered: item.servicesOffered,
      location: { address: item.area, city: CITY },
      experienceYears: item.experienceYears,
      description: `${item.businessName} is a local team in ${item.area}, ${CITY}. They have ${item.experienceYears} years of experience in ${category.name.toLowerCase()}. Services: ${item.servicesOffered}.`,
      priceFrom: item.priceFrom,
      priceUnit: item.priceUnit,
      availability: item.availability,
      acceptingRequests: true,
      status: 'approved'
    };

    const existing = await Provider.findOne({ user: user._id });
    await Provider.findOneAndUpdate(
      { user: user._id },
      existing ? { $set: fields } : { $set: fields, $setOnInsert: { user: user._id } },
      { upsert: true, returnDocument: 'after' }
    );
    if (existing) updated += 1; else created += 1;
    seeded.push({ provider: existing || await Provider.findOne({ user: user._id }), item, index: seeded.length });
  }

  // 2 to 3 demo reviews for each seeded provider. Each review needs a completed
  // request, so a demo request is found or created first; the review is matched
  // on that request, which keeps re-runs from adding duplicates.
  let reviewsCreated = 0;
  let reviewsUpdated = 0;
  for (const { provider, item, index } of seeded) {
    const pattern = ratingPatterns[index % ratingPatterns.length];
    for (let slot = 0; slot < pattern.length; slot += 1) {
      const customer = customers[(index * 3 + slot) % customers.length];
      const comment = reviewComments[(index + slot) % reviewComments.length];

      let request = await ServiceRequest.findOne({
        customer: customer._id,
        provider: provider._id,
        description: DEMO_REQUEST_NOTE
      });
      if (!request) {
        request = await ServiceRequest.create({
          customer: customer._id,
          provider: provider._id,
          category: provider.category,
          description: DEMO_REQUEST_NOTE,
          location: `${item.area}, ${CITY}`,
          status: 'completed',
          customerConfirmation: 'confirmed',
          reviewed: true
        });
      }

      const existingReview = await Review.findOne({ request: request._id });
      if (existingReview) {
        existingReview.rating = pattern[slot];
        existingReview.comment = comment;
        await existingReview.save();
        reviewsUpdated += 1;
      } else {
        await Review.create({
          request: request._id,
          provider: provider._id,
          customer: customer._id,
          rating: pattern[slot],
          comment
        });
        reviewsCreated += 1;
      }
      if (!request.reviewed) {
        request.reviewed = true;
        await request.save();
      }
    }

    // Keep the stored rating totals equal to the real reviews.
    const totals = await Review.aggregate([
      { $match: { provider: provider._id } },
      { $group: { _id: null, sum: { $sum: '$rating' }, count: { $sum: 1 } } }
    ]);
    provider.ratingSum = totals[0]?.sum || 0;
    provider.reviewCount = totals[0]?.count || 0;
    await provider.save();
  }

  console.log(`Providers seeded: ${created} created, ${updated} updated`);
  console.log(`Reviews seeded: ${reviewsCreated} created, ${reviewsUpdated} updated`);
  process.exit(0);
};

run().catch((err) => {
  console.error('Provider seed failed:', err.message);
  process.exit(1);
});
