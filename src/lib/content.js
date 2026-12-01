// Every fact on the page, in the JSON-LD and in llms.txt comes from this file.
export const SITE_URL = (
  (typeof process !== 'undefined' && process.env && process.env.VITE_SITE_URL) ||
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_SITE_URL) ||
  'https://www.example.com'
).replace(/\/$/, '')

export const LAST_UPDATED = '2026-12-02'

export const PLACE = {
  name: 'Forno Adyar',
  legalName: 'Forno Adyar Kitchens LLP',
  summary:
    'Forno Adyar is a wood-fired pizzeria in Adyar, Chennai. We bake 12-inch Neapolitan-style pizzas in a 450 °C oven in about 90 seconds, with toppings like paneer tikka, Chettinad chicken and Kodaikanal mushrooms. Pizzas start at ₹299. Dine in, take away or order for delivery within 5 km.',
  street: '14, 2nd Main Road, Gandhi Nagar, Adyar',
  city: 'Chennai',
  region: 'Tamil Nadu',
  postcode: '600020',
  country: 'IN',
  phone: '+91 44 4000 4747',
  phoneDisplay: '044 4000 4747',
  email: 'hello@fornoadyar.example',
  geo: { lat: 13.0067, lng: 80.2571 },
  priceRange: '₹₹',
  cuisine: ['Pizza', 'Italian', 'Indian fusion'],
  seats: 48,
  deliveryKm: 5,
  ovenC: 450,
  bakeSeconds: 90,
}

// Opening hours (24h). Monday is closed for dough day.
export const HOURS = [
  { day: 'Monday', short: 'Mo', open: null, close: null },
  { day: 'Tuesday', short: 'Tu', open: '12:00', close: '23:00' },
  { day: 'Wednesday', short: 'We', open: '12:00', close: '23:00' },
  { day: 'Thursday', short: 'Th', open: '12:00', close: '23:00' },
  { day: 'Friday', short: 'Fr', open: '12:00', close: '23:30' },
  { day: 'Saturday', short: 'Sa', open: '11:30', close: '23:30' },
  { day: 'Sunday', short: 'Su', open: '11:30', close: '23:00' },
]

export const SIZES = [
  { id: 's', name: 'Small', inches: 8, price: 299, radius: 2.15 },
  { id: 'm', name: 'Medium', inches: 10, price: 449, radius: 2.6 },
  { id: 'l', name: 'Large', inches: 12, price: 599, radius: 3.0 },
]

// shape drives the 3D piece; price is per topping (doubled when you pile on more than `extra` pieces).
export const TOPPINGS = [
  { id: 'paneer', short: 'Paneer', name: 'Paneer tikka', veg: true, price: 79, colour: '#f2e3c4', char: '#c8792d', shape: 'cube', extra: 14 },
  { id: 'mushroom', short: 'Mushroom', name: 'Kodaikanal mushroom', veg: true, price: 69, colour: '#d9c3a5', char: '#8a6a4a', shape: 'slice', extra: 14 },
  { id: 'capsicum', short: 'Capsicum', name: 'Green capsicum', veg: true, price: 49, colour: '#3f9a3a', char: '#2b6b28', shape: 'strip', extra: 16 },
  { id: 'onion', short: 'Onion', name: 'Red onion', veg: true, price: 39, colour: '#b0567e', char: '#e9c9d8', shape: 'ring', extra: 16 },
  { id: 'olive', short: 'Olive', name: 'Black olive', veg: true, price: 59, colour: '#2a2526', char: '#111', shape: 'ring', extra: 18 },
  { id: 'jalapeno', short: 'Jalapeño', name: 'Jalapeño', veg: true, price: 49, colour: '#5db54a', char: '#e8f0c9', shape: 'disc', extra: 16 },
  { id: 'corn', short: 'Corn', name: 'Sweet corn', veg: true, price: 39, colour: '#f5c518', char: '#e0a80d', shape: 'kernel', extra: 24 },
  { id: 'chicken', short: 'Chicken', name: 'Chettinad chicken', veg: false, price: 99, colour: '#a9541f', char: '#5b2a0d', shape: 'chunk', extra: 14 },
]
export const TOPPING_BY_ID = Object.fromEntries(TOPPINGS.map((t) => [t.id, t]))
export const MAX_PIECES = 90

// House pizzas: `toppings` maps topping id → number of pieces to drop when loaded onto the peel.
export const MENU = [
  {
    id: 'margherita',
    name: 'Margherita',
    veg: true,
    price: 349,
    text: 'San Marzano-style tomato, fior di latte, basil, olive oil.',
    toppings: {},
  },
  {
    id: 'paneer-tikka',
    name: 'Paneer Tikka',
    veg: true,
    price: 499,
    text: 'Tandoori paneer, red onion, green capsicum, mint chutney drizzle.',
    toppings: { paneer: 12, onion: 8, capsicum: 8 },
  },
  {
    id: 'kodai',
    name: 'Kodai Funghi',
    veg: true,
    price: 479,
    text: 'Kodaikanal mushrooms, garlic oil, black olives, thyme.',
    toppings: { mushroom: 14, olive: 8 },
  },
  {
    id: 'chettinad',
    name: 'Chettinad Chicken',
    veg: false,
    price: 549,
    text: 'Chettinad-spiced chicken, red onion, jalapeño, curry leaf oil.',
    toppings: { chicken: 12, onion: 8, jalapeno: 6 },
  },
  {
    id: 'garden',
    name: 'Market Garden',
    veg: true,
    price: 469,
    text: 'Capsicum, sweet corn, jalapeño, red onion, black olives.',
    toppings: { capsicum: 7, corn: 14, jalapeno: 5, onion: 6, olive: 5 },
  },
]

export const FAQ = [
  {
    q: 'Where is Forno Adyar?',
    a: '14, 2nd Main Road, Gandhi Nagar, Adyar, Chennai 600020, five minutes from Adyar signal. There is street parking on 2nd Main Road after 7 pm.',
  },
  {
    q: 'What are Forno Adyar’s opening hours?',
    a: 'Tuesday to Sunday, from noon (11:30 am at weekends) until 11 pm, or 11:30 pm on Friday and Saturday. We are closed on Mondays.',
  },
  {
    q: 'Do you deliver?',
    a: 'Yes, within 5 km of Adyar, usually in 30 to 40 minutes. Delivery is free on orders above ₹600.',
  },
  {
    q: 'Do you have vegetarian and Jain options?',
    a: 'Most of the menu is vegetarian and cooked separately from chicken. For a Jain pizza, ask for no onion, garlic or mushroom and we use a separate tomato sauce.',
  },
  {
    q: 'How much does a pizza cost?',
    a: 'House pizzas cost ₹349 to ₹549 for 12 inches. If you build your own, a base starts at ₹299 for 8 inches, ₹449 for 10 and ₹599 for 12, plus ₹39 to ₹99 per topping.',
  },
  {
    q: 'Can I book a table?',
    a: 'Yes. Call 044 4000 4747. We have 48 seats and keep about a third for walk-ins, so weekday evenings are usually fine without a booking.',
  },
  {
    q: 'How long does a pizza take?',
    a: 'It bakes for about 90 seconds at 450 °C. With prep, a dine-in pizza reaches your table in about 12 minutes.',
  },
]
