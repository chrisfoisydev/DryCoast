// Everything you need to fill in lives here.
// `null` shows a marked placeholder on the site, like [add price]. Replace it with a real value.

// SOLD OUT. Add an item to stop selling it, remove it to start again. Then deploy.
//   'salt'          a product            'dry-heat'     a shirt, every size
//   'dry-heat:XS'   one shirt size       'pizza-night'  the bundle (also stops by itself when any of its items is out)
// Ids: pizza-flour, bread, all-purpose, olive-oil, desert-lemon, desert-heat, coastal-herb, sauce, salt,
//      dry-heat, preheat, 110-out, knead-water, thin-crust
export const soldOut = [];

// THE DROP. Items here only sell between opens and closes. Everything else sells all the time.
// Times need the offset: Phoenix is -07:00 all year. Shoppers see them in their own time zone.
//   opens: '2027-03-05T17:00:00-07:00'   null keeps the drop closed and shows [add drop date]
//   closes: same format                  needed for print to order; otherwise null keeps it open until you mark things sold out
//   printToOrder: true                   take orders, close, print exactly what sold
//   ships: 'the week of March 22'        needed for print to order. Finishes the sentence "Ships …". Leave printing time.
// Next drop: change the name, items and times. Empty items ([]) turns drops off.
export const drop = {
  name: 'Drop 1',
  items: ['dry-heat', 'preheat', '110-out', 'knead-water', 'thin-crust'],
  opens: null,
  closes: null,
  printToOrder: true,
  ships: null,
};
export const dropState = (d = drop, now = Date.now()) => !d.opens || now < Date.parse(d.opens) ? 'soon' : d.closes && now >= Date.parse(d.closes) ? 'over' : 'live';

export const settings = {
  siteUrl: null,          // 'https://…' turns on share images
  signupUrl: null,        // form endpoint from your email provider; receives a POST with "email"
  // Checkout stays closed until every item in the cart has a price and both of these are set.
  shippingRates: null,    // [{ name: 'Standard', price: 0 }], in dollars. 0 is free. Up to 5.
  shipCountries: null,    // ['US'], two-letter country codes
  salesTax: false,        // true once Stripe Tax is set up in your Stripe dashboard
  email: null,            // contact address
  shipping: null,         // shipping policy
  returns: null,          // returns policy
  allergens: null,        // allergen statement
  shipsTo: null,          // where you ship
  bundlePrice: null,      // number, in dollars
  markets: [              // { name, where, when }. One of each region until the real list arrives.
    { region: 'Phoenix', name: null, where: null, when: null },
    { region: 'Southern California', name: null, where: null, when: null },
  ],
  stores: [
    { region: 'Phoenix', name: null, where: null, when: null },
    { region: 'Southern California', name: null, where: null, when: null },
  ],
};

// LANDING VIDEOS. Same moment, two places. Each slot shows a marked placeholder until its clip exists.
// Add a clip:  python3 tools/film.py phx-dough ~/Downloads/IMG_1234.mov 2 6     (start at 2 s, keep 6 s)
// The two hero clips fill the sky behind the headline and only show once both exist.
export const heroFilms = [
  { id: 'phx-hero', alt: 'Phoenix' },
  { id: 'sc-hero', alt: 'Southern California' },
];
export const films = [
  { id: 'phx-dough', place: 'Phoenix', line: 'Dough, before the heat.', product: 'pizza-flour', art: 'saguaro', color: 'red', shot: 'dough on a patio table, early' },
  { id: 'sc-dough', place: 'SoCal', line: 'Dough, after the swim.', product: 'bread', art: 'palm', color: 'blue', shot: 'dough, sandy feet, wet hair' },
  { id: 'phx-pour', place: 'Phoenix', line: 'Chile oil. In August.', product: 'desert-heat', art: 'turbine', color: 'orange', shot: 'chile oil pour, desert yard' },
  { id: 'sc-pour', place: 'SoCal', line: 'Lemon oil. In a hoodie.', product: 'desert-lemon', art: 'pier', color: 'yellow', shot: 'lemon oil pour, ocean behind' },
  { id: 'phx-eat', place: 'Phoenix', line: 'Eat in the shade.', product: 'sauce', art: 'joshua', color: 'black', shot: 'friends, pizza, patio shade' },
  { id: 'sc-eat', place: 'SoCal', line: 'Eat on the tailgate.', product: 'salt', art: 'palm', color: 'red', shot: 'friends, slices, truck, beach' },
];

export const bundle = {
  id: 'pizza-night', name: 'Pizza night', items: ['pizza-flour', 'sauce', 'olive-oil', 'desert-heat', 'salt'],
};

// theme = page colour, matched to the package
export const packs = [
  {
    id: 'pizza-flour', kind: 'flour', theme: 'blue', name: 'Pizza Flour', size: '2.2 lb (1 kg)', price: null, ingredients: null,
    line: 'Stretch it thin. Keep a straight face.',
    alt: 'Blue bag of Dry Coast Pizza Flour with a copper clip. The giant word PIZZA has a saguaro, a Joshua tree and palm trees cut into it, with a pizza for a sun.',
    uses: ['Round pizzas, stretched by hand', 'Thin crust with a soft middle', 'Garlic bread, on the nights you behave'],
    recipe: {
      name: 'Weeknight dough', makes: 'Three 10-inch pizzas',
      need: ['500 g Pizza Flour', '325 g cool water', '10 g salt', '2 g instant yeast'],
      steps: ['Mix everything until no dry flour is left. Rest 20 minutes.', 'Knead 8 minutes, until smooth. Cover for about 2 hours, until doubled.', 'Cut in three. Roll into balls. Cover and rest 1 hour.', 'Set the oven as high as it goes, with a steel or stone inside, for 45 minutes.', 'Stretch, top, bake 6 to 9 minutes. Less topping. Trust us.'],
    },
    pairs: ['olive-oil', 'salt', 'preheat'],
    stop: { place: 'The Colorado River', text: 'A saguaro on one side. A palm on the other. The last water for a while.' },
  },
  {
    id: 'bread', kind: 'flour', theme: 'yellow', name: 'High-Protein Bread Flour', short: 'High-Protein Bread', size: '2.2 lb (1 kg)', price: null, ingredients: null,
    line: 'For dough that puts up a fight.',
    alt: 'Yellow bag of Dry Coast High-Protein Bread Flour. The giant word BREAD has a desert mountain cut into it, with a tomato slice for a sun.',
    uses: ['Pan pizza with a tall, chewy edge', 'Big New York style slices', 'Loaves, if you must'],
    recipe: {
      name: 'Pan pizza', makes: 'One 9 by 13 inch pan',
      need: ['400 g High-Protein Bread Flour', '300 g warm water', '8 g salt', '4 g instant yeast', '3 tbsp olive oil'],
      steps: ['Mix flour, water, salt, yeast and 1 tbsp oil. It will be sticky. Leave it alone.', 'Rest 90 minutes. Fold it over itself every 30.', 'Pour the other 2 tbsp oil into the pan. Press the dough to the corners. Rest 45 minutes.', 'Cheese to the edges, then sauce.', 'Bake at 475°F for 20 to 25 minutes, until the edges go dark.'],
    },
    pairs: ['desert-heat', 'coastal-herb', 'thin-crust'],
    stop: { place: 'Camelback Mountain, Phoenix', text: 'Start here. Start early. By ten it is an oven, and not the useful kind.' },
  },
  {
    id: 'all-purpose', kind: 'flour', theme: 'red', name: 'All-Purpose Flour', short: 'All-Purpose', size: '2.2 lb (1 kg)', price: null, ingredients: null,
    line: 'One bag. No excuses.',
    alt: 'Red bag of Dry Coast All-Purpose Flour. The giant word ALL has Joshua trees cut into it, with a ball of mozzarella and a basil leaf for a sun.',
    uses: ['Garlic knots and flatbreads', 'Weeknight pizza without a plan', 'Dusting the counter, the floor, you'],
    recipe: {
      name: 'Garlic knots', makes: '12 knots',
      need: ['300 g All-Purpose Flour', '190 g warm water', '6 g salt', '4 g instant yeast', '1 tbsp olive oil', '3 tbsp butter and 3 garlic cloves'],
      steps: ['Mix flour, water, salt, yeast and oil. Knead 6 minutes.', 'Cover for 1 hour, until doubled.', 'Cut into 12 strips. Tie each in a knot. Rest 20 minutes.', 'Bake at 400°F for 15 to 18 minutes.', 'Melt the butter with the chopped garlic. Toss. Eat standing up.'],
    },
    pairs: ['olive-oil', 'coastal-herb', 'knead-water'],
    stop: { place: 'Joshua Tree', text: 'Not a tree you can climb. Not a dough you can rush.' },
  },
  {
    id: 'olive-oil', kind: 'oils', theme: 'blue', name: 'Extra Virgin Olive Oil', size: '12.7 fl oz (375 mL)', price: null, ingredients: null,
    line: 'The good kind of oil spill.',
    alt: 'Blue bottle of Dry Coast Extra Virgin Olive Oil. The giant word OIL has a saguaro and a palm tree cut into it, with an olive for a sun.',
    uses: ['In the dough', 'Under the sauce', 'Over the top, before and after'],
    recipe: {
      name: 'Sauce, uncooked', makes: 'Enough for three pizzas',
      need: ['1 can (14 oz) whole tomatoes', '2 tbsp Extra Virgin Olive Oil', '¾ tsp salt', '4 basil leaves'],
      steps: ['Drain the tomatoes.', 'Crush them by hand. Wear black.', 'Stir in the oil, salt and torn basil.', 'Done. The oven does the cooking.'],
    },
    pairs: ['pizza-flour', 'salt', 'desert-lemon'],
    stop: { place: 'Los Angeles', text: 'Palm trees, standing in traffic like everyone else. The saguaro is lost.' },
  },
  {
    id: 'desert-lemon', kind: 'oils', theme: 'yellow', name: 'Lemon Olive Oil', size: '12.7 fl oz (375 mL)', price: null, ingredients: null,
    line: 'Sunny. Slightly bitter. Relatable.',
    alt: 'Yellow bottle of Dry Coast Lemon Olive Oil. The giant word ZEST has palm trees cut into it, with a lemon slice for a sun.',
    uses: ['White pizzas, after the bake', 'Arugula, before it hits the pizza', 'Fish, on the off nights'],
    recipe: {
      name: 'Arugula, on top', makes: 'Tops one pizza',
      need: ['2 handfuls arugula', '1 tbsp Lemon Olive Oil', 'Pinch of salt', 'Parmesan, shaved'],
      steps: ['Bake a pizza with cheese and no sauce.', 'Toss the arugula with the oil and salt.', 'Pile it on the second the pizza lands.', 'Parmesan over everything. Call it a salad.'],
    },
    pairs: ['pizza-flour', 'salt', '110-out'],
    stop: { place: 'Coachella Valley', text: 'Palms in rows. Shade in stripes. Take what you can get.' },
  },
  {
    id: 'desert-heat', kind: 'oils', theme: 'red', name: 'Chile Finishing Oil', size: '12.7 fl oz (375 mL)', price: null, ingredients: null,
    line: 'It’s a dry heat. It’s still heat.',
    alt: 'Red bottle of Dry Coast Chile Finishing Oil. The giant word HOT has saguaros cut into it, with a tomato slice for a sun.',
    uses: ['Pepperoni, right out of the oven', 'Crusts, for dipping', 'Eggs, the next morning'],
    recipe: {
      name: 'Hot honey', makes: 'Finishes two pizzas',
      need: ['2 tbsp honey', '1 tbsp Chile Finishing Oil', 'Pinch of salt'],
      steps: ['Stir it all in a small bowl.', 'Bake a pepperoni pizza.', 'Drizzle while it is still loud.', 'Taste first. Then decide how brave you are.'],
    },
    pairs: ['bread', 'coastal-herb', 'dry-heat'],
    stop: { place: 'The Sonoran Desert', text: 'Saguaros, arms up. They have been told to stay calm.' },
  },
  {
    id: 'coastal-herb', kind: 'oils', theme: 'black', name: 'Herb Finishing Sauce', size: '12.7 fl oz (375 mL)', price: null, ingredients: null,
    line: 'Green sauce. Black bottle. Deal with it.',
    alt: 'Black bottle of Dry Coast Herb Finishing Sauce. The giant orange word HERB has wind turbines cut into it, with a red onion slice for a sun.',
    uses: ['Instead of red sauce', 'Beside the crusts', 'On potatoes, on or off a pizza'],
    recipe: {
      name: 'Crust dip', makes: 'One bowl. Hide it.',
      need: ['½ cup plain Greek yogurt', '3 tbsp Herb Finishing Sauce', 'Pinch of salt'],
      steps: ['Stir the sauce through the yogurt. Leave it streaky.', 'Salt it.', 'Chill while the pizza bakes.', 'Dip crusts. No more abandoned crusts.'],
    },
    pairs: ['bread', 'all-purpose', 'dry-heat'],
    stop: { place: 'San Gorgonio Pass', text: 'Wind turbines, for miles. The first breeze since Arizona.' },
  },
  {
    id: 'sauce', kind: 'oils', theme: 'red', name: 'Pizza Tomato Sauce', size: '12 oz', price: null, ingredients: null,
    line: 'Goes on first. Gets on everything.',
    alt: 'Glass jar of Dry Coast Pizza Tomato Sauce with a copper lid and red label. The giant word SAUCE has saguaros cut into it, with a tomato slice for a sun.',
    uses: ['Under the cheese', 'Over the cheese, if you like an argument', 'Dipping, straight from the jar'],
    recipe: {
      name: 'Red pie', makes: 'One 10-inch pizza',
      need: ['1 ball of pizza dough', '⅓ cup Pizza Tomato Sauce', '2 garlic cloves, sliced thin', '1 tbsp olive oil'],
      steps: ['Set the oven as high as it goes, with a steel or stone inside, for 45 minutes.', 'Stretch the dough. Spread the sauce thin.', 'Garlic on. No cheese. Stay strong.', 'Bake 6 to 9 minutes. Oil over the top.'],
    },
    pairs: ['pizza-flour', 'desert-heat', 'dry-heat'],
    stop: { theme: 'orange', place: 'Tonopah, Arizona', text: 'Saguaros on both sides. Wave if you want. They started it.' },
  },
  {
    id: 'salt', kind: 'salt', theme: 'yellow', name: 'Citrus Finishing Salt', size: '3.5 oz (100 g)', price: null, ingredients: null,
    line: 'Closest thing to a beach in here.',
    alt: 'Glass jar of Dry Coast Citrus Finishing Salt with a copper lid and yellow label. The giant word SALT has a palm tree cut into it and a saguaro beside it, with a citrus slice for a sun.',
    uses: ['Finishing, not measuring', 'Tomatoes, before they go anywhere', 'The rim of whatever you are drinking'],
    recipe: {
      name: 'Raw tomato pizza', makes: 'Tops one pizza',
      need: ['2 ripe tomatoes', 'Citrus Finishing Salt', '1 tbsp olive oil', 'Basil'],
      steps: ['Slice the tomatoes thin. Salt them. Wait 10 minutes.', 'Bake a pizza with only cheese.', 'Pat the tomatoes dry and lay them on top.', 'Oil, basil, one more pinch.'],
    },
    pairs: ['desert-lemon', 'olive-oil', '110-out'],
    stop: { place: 'Santa Monica', text: 'End of the road. One palm, one saguaro, one ocean. Bring your own towel.' },
  },
];

export const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
// Measurements in inches, e.g. S: { chest: 20, length: 28 }
export const sizeChart = { XS: null, S: null, M: null, L: null, XL: null, XXL: null };

export const shirts = [
  { id: 'dry-heat', photo: '#EBCFB7', theme: 's-black', name: 'It’s a dry heat', color: 'Black', line: 'The oven’s cord writes the last word.', art: 'an electric countertop oven whose power cord spells “heat”', pairs: ['desert-heat', 'coastal-herb', 'preheat'] },
  { id: 'preheat', photo: '#EBCFB7', theme: 's-red', name: 'Preheat to Phoenix', color: 'Red', line: 'The dial starts at the beach and ends at home.', art: 'an oven dial that runs from San Diego to Phoenix, above the word “Phoenix” in script', pairs: ['pizza-flour', 'desert-heat', 'dry-heat'] },
  { id: '110-out', photo: '#BFD8F2', theme: 's-natural', name: '110° out. 900° in.', color: 'Natural', line: 'The desert sun and the oven, mirrored.', art: 'a pizza sun over saguaros, mirrored by a pizza in an electric oven', pairs: ['salt', 'pizza-flour', 'thin-crust'] },
  { id: 'knead-water', photo: '#FFBE9E', theme: 's-blue', name: 'Knead water.', color: 'Blue', line: 'A rolling pin with a tap on it.', art: 'a rolling pin fitted with a tap that pours the word “water”', pairs: ['all-purpose', 'bread', '110-out'] },
  { id: 'thin-crust', photo: '#BFD8F2', theme: 's-gold', name: 'Thin crust. Thick skin.', color: 'Gold', line: 'Pizza cactuses. Please do not hug.', art: 'three potted cactuses made of pizza', pairs: ['bread', 'salt', 'knead-water'] },
].map(s => ({ ...s, kind: 'shirts', price: null, fabric: null }));

export const kinds = [['all', 'All'], ['flour', 'Flour'], ['oils', 'Oils & sauce'], ['salt', 'Salt'], ['shirts', 'Shirts']];
export const drive = ['bread', 'desert-heat', 'sauce', 'pizza-flour', 'all-purpose', 'desert-lemon', 'coastal-herb', 'olive-oil', 'salt'];

// What checkout may sell, and for how much. The server reads this too, so prices never come from the browser.
export const listProducts = (out = soldOut) => Object.fromEntries([
  ...packs.map(p => [p.id, { name: p.name, price: p.price, out: out.includes(p.id) }]),
  ...shirts.map(p => [p.id, { name: p.name + ' T-shirt', price: p.price, sizes, out: out.includes(p.id) || sizes.every(z => out.includes(`${p.id}:${z}`)), drop: drop.items.includes(p.id), outSizes: sizes.filter(z => out.includes(p.id) || out.includes(`${p.id}:${z}`)) }]),
  [bundle.id, { name: bundle.name + ' bundle', price: settings.bundlePrice, out: [bundle.id, ...bundle.items].some(i => out.includes(i)), note: bundle.items.map(i => packs.find(p => p.id === i).name).join(', ') }],
]);

export const sellable = listProducts();

// A typo here would quietly keep selling something you don't have, so it stops the build instead.
export const badSoldOut = (out = soldOut) => out.filter(k => { const [id, z, more] = String(k).split(':'), it = Object.hasOwn(sellable, id) && sellable[id]; return !it || more !== undefined || (z !== undefined && !it.sizes?.includes(z)); });

export const badDrop = (d = drop) => {
  const time = t => t === null || (/T\d\d:\d\d.*(Z|[+-]\d\d:\d\d)$/.test(t) && !Number.isNaN(Date.parse(t)));
  const lost = d.items.filter(i => !shirts.some(s => s.id === i));
  if (lost.length) return `items that are not shirts: ${lost.join(', ')}`;
  if (!time(d.opens) || !time(d.closes)) return 'a time that is not like 2027-03-05T17:00:00-07:00';
  if (d.closes && !(Date.parse(d.closes) > Date.parse(d.opens))) return 'a closing time that is not after the opening time';
  if (d.opens && d.printToOrder && !d.closes) return 'printToOrder but no closing time';
  if (d.opens && d.printToOrder && !d.ships) return 'printToOrder but no ship date (ships)';
  return '';
};
