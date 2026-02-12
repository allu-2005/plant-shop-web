const express = require('express');
const path = require('path');
const fs = require('fs');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: 'plant-shop-secret',
    resave: false,
    saveUninitialized: true
}));

// Load Data
const getPlants = () => {
    const data = fs.readFileSync(path.join(__dirname, 'data', 'plants.json'), 'utf-8');
    return JSON.parse(data);
};

// Routes
app.get('/', (req, res) => {
    const plants = getPlants();
    res.render('index', { plants: plants.slice(0, 3) }); // Top 3 for hero/featured
});

app.get('/shop', (req, res) => {
    const plants = getPlants();
    const { category, light, petFriendly } = req.query;

    console.log('Shop Query:', { category, light, petFriendly });

    let filteredPlants = plants;
    if (category && category !== 'All') filteredPlants = filteredPlants.filter(p => p.category === category);
    if (light && light !== 'All') filteredPlants = filteredPlants.filter(p => p.lightLevel === light);
    if (petFriendly === 'true') filteredPlants = filteredPlants.filter(p => p.petFriendly === true);

    res.render('shop', {
        plants: filteredPlants,
        category: category || 'All',
        selectedLight: light || 'All',
        petFriendly: petFriendly === 'true'
    });
});

app.get('/product/:id', (req, res) => {
    const plants = getPlants();
    const plant = plants.find(p => p.id === parseInt(req.params.id));
    if (!plant) return res.status(404).send('Plant not found');

    const related = plants.filter(p => plant.relatedIds.includes(p.id));
    res.render('product', { plant, related });
});

app.get('/cart', (req, res) => {
    const cart = req.session.cart || [];
    res.render('cart', { cart });
});

app.post('/cart/add', (req, res) => {
    const { id, quantity } = req.body;
    const plants = getPlants();
    const plant = plants.find(p => p.id === parseInt(id));

    if (plant) {
        if (!req.session.cart) req.session.cart = [];
        const item = { ...plant, quantity: parseInt(quantity) || 1 };
        req.session.cart.push(item);
    }
    res.redirect('/cart');
});

app.get('/wishlist', (req, res) => {
    const wishlist = req.session.wishlist || [];
    res.render('wishlist', { wishlist });
});

app.post('/wishlist/add', (req, res) => {
    const { id } = req.body;
    const plants = getPlants();
    const plant = plants.find(p => p.id === parseInt(id));
    if (plant) {
        if (!req.session.wishlist) req.session.wishlist = [];
        if (!req.session.wishlist.find(p => p.id === plant.id)) {
            req.session.wishlist.push(plant);
        }
    }
    res.redirect('/wishlist');
});

app.get('/checkout', (req, res) => {
    const cart = req.session.cart || [];
    res.render('checkout', { cart });
});

app.post('/checkout/process', (req, res) => {
    req.session.cart = []; // Clear cart
    const orderId = 'LB-' + Math.floor(Math.random() * 1000000);
    res.render('order-success', { orderId });
});

app.get('/track', (req, res) => res.render('track'));

// New Hub Routes
app.get('/quiz', (req, res) => res.render('quiz'));
app.get('/tools', (req, res) => res.render('tools'));
app.get('/blog', (req, res) => res.render('blog'));
app.get('/rewards', (req, res) => res.render('rewards'));
app.get('/admin', (req, res) => {
    const plants = getPlants();
    res.render('admin/dashboard', { plants });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
