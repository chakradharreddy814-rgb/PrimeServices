require('dotenv').config();
const connectDB = require('../config/db');
const Category = require('../models/Category');

const categories = [
  { name: 'Electrician', slug: 'electrician' },
  { name: 'Plumber', slug: 'plumber' },
  { name: 'AC Repair & Servicing', slug: 'ac-repair-and-servicing' },
  { name: 'Home Appliance Repair', slug: 'home-appliance-repair' },
  { name: 'Home Cleaning', slug: 'home-cleaning' },
  { name: 'Carpenter', slug: 'carpenter' },
  { name: 'Bike & Car Mechanic', slug: 'bike-and-car-mechanic' },
  { name: 'Pest Control', slug: 'pest-control' },
  { name: 'Painting Services', slug: 'painting-services' },
  { name: 'Water Purifier Service', slug: 'water-purifier-service' },
  { name: 'Computer & Laptop Repair', slug: 'computer-and-laptop-repair' },
  { name: 'Home Tutor', slug: 'home-tutor' },
  { name: 'Laundry & Ironing', slug: 'laundry-and-ironing' },
  { name: 'Packers & Movers', slug: 'packers-and-movers' },
  { name: 'Geyser Repair', slug: 'geyser-repair' }
];

const run = async () => {
  await connectDB();

  for (const cat of categories) {
    await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
  }

  console.log('Categories seeded successfully');
  process.exit(0);
};

run();