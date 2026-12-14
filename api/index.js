
import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import { supabasePublic } from './supabase.js';
import { requireAuth } from './auth.js';

const app = express();
const PORT = process.env.PORT || 3000;

// CORS allow list.
const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        const allowed =
            !origin || allowedOrigins.includes(origin);

        callback(null, allowed);
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '100kb' }));

// Basic server routes.
app.get('/', (req, res) => {
    res.send('Shopperand Express server is running!');
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date()
    });
});

// PUBLIC: Get active products.
app.get('/api/products', async (req, res) => {

    let query = supabasePublic
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

    if (typeof req.query.category === 'string') {
        query = query.eq('category', req.query.category);
    }

    if (req.query.inStock === 'true') {
        query = query.gt('stock_quantity', 0);
    }

    const { data, error } = await query;

    if (error) {
    console.error("Supabase products error:", error);

    return res.status(500).json({
        error: "Could not load products"
    });
}

    res.json(data);
});

// PUBLIC: Get one active product.
app.get('/api/products/:id', async (req, res) => {

    const { data, error } = await supabasePublic
        .from('products')
        .select('*')
        .eq('id', req.params.id)
        .eq('is_active', true)
        .maybeSingle();

    if (error || !data) {
        return res.status(404).json({
            error: 'Product not found'
        });
    }

    res.json(data);
});

// PROTECTED: Get all products belonging to the user.
app.get('/api/my-products', requireAuth, async (req, res) => {

    const { data, error } = await req.supabase
        .from('products')
        .select('*')
        .eq('user_id', req.user.id)
        .order('created_at', { ascending: false });

    if (error) {
        return res.status(500).json({
            error: 'Could not load your products'
        });
    }

    res.json(data);
});

// Only permit actual editable product fields.
const allowedFields = [
    'name',
    'description',
    'price',
    'stock_quantity',
    'category',
    'image_url',
    'is_active',
    'product_url'
];

function getProductFields(body) {
    return Object.fromEntries(
        Object.entries(body || {}).filter(
            ([key]) => allowedFields.includes(key)
        )
    );
}

// Validate new and updated product values.
function validateProduct(product, creating = false) {

    if (creating || 'name' in product) {
        if (
            typeof product.name !== 'string' ||
            !product.name.trim()
        ) {
            return 'Product name is required';
        }
    }

    if (creating || 'price' in product) {
        if (
            typeof product.price !== 'number' ||
            !Number.isFinite(product.price) ||
            product.price < 0 ||
            product.price > 99999999.99
        ) {
            return 'Price must be a valid nonnegative number';
        }
    }

    if ('stock_quantity' in product) {
        if (
            !Number.isInteger(product.stock_quantity) ||
            product.stock_quantity < 0 ||
            product.stock_quantity > 2147483647
        ) {
            return 'Stock must be a nonnegative integer';
        }
    }

    for (const field of ['description', 'category', 'image_url']) {
        if (
            field in product &&
            product[field] !== null &&
            typeof product[field] !== 'string'
        ) {
            return `${field} must be text`;
        }
    }

    if (
        'is_active' in product &&
        typeof product.is_active !== 'boolean'
    ) {
        return 'is_active must be true or false';
    }

    if (product.image_url) {
        try {
            const url = new URL(product.image_url);

            if (!['http:', 'https:'].includes(url.protocol)) {
                return 'Image URL must use HTTP or HTTPS';
            }
        } catch {
            return 'Image URL is invalid';
        }
    }

    if (product.product_url) {
        try {
            const url = new URL(product.product_url);

            if (!['http:', 'https:'].includes(url.protocol)) {
                return 'Product URL must use HTTP or HTTPS';
            }
        } catch {
            return 'Product URL is invalid';
        }
    }

    return null;
}

function databaseError(res, error) {

    if (error.code === '42501') {
        return res.status(403).json({
            error: 'Operation not permitted'
        });
    }

    if (['22P02', '23502', '23514', '22003'].includes(error.code)) {
        return res.status(400).json({
            error: 'Invalid product data'
        });
    }

    console.error('Database error:', error.code);

    return res.status(500).json({
        error: 'Database operation failed'
    });
}

// PROTECTED: Create a product.
app.post('/api/products', requireAuth, async (req, res) => {

    const product = getProductFields(req.body);
    const validationError = validateProduct(product, true);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    }

    const { data, error } = await req.supabase
        .from('products')
        .insert({
            ...product,

            // Never accept the owner from the browser.
            user_id: req.user.id
        })
        .select()
        .single();

    if (error) {
        return databaseError(res, error);
    }

    res.status(201).json(data);
});

// PROTECTED: Update a product owned by the user.
app.patch('/api/products/:id', requireAuth, async (req, res) => {

    const updates = getProductFields(req.body);

    if (Object.keys(updates).length === 0) {
        return res.status(400).json({
            error: 'No valid fields to update'
        });
    }

    const validationError = validateProduct(updates);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    }

    const { data, error } = await req.supabase
        .from('products')
        .update(updates)
        .eq('id', req.params.id)
        .eq('user_id', req.user.id)
        .select()
        .maybeSingle();

    if (error) {
        return databaseError(res, error);
    }

    if (!data) {
        return res.status(404).json({
            error: 'Product not found or not owned by you'
        });
    }

    res.json(data);
});

// PROTECTED: Delete a product owned by the user.
app.delete('/api/products/:id', requireAuth, async (req, res) => {

    const { data, error } = await req.supabase
        .from('products')
        .delete()
        .eq('id', req.params.id)
        .eq('user_id', req.user.id)
        .select('id')
        .maybeSingle();

    if (error) {
        return databaseError(res, error);
    }

    if (!data) {
        return res.status(404).json({
            error: 'Product not found or not owned by you'
        });
    }

    res.status(204).send();
});

// General error handler.
app.use((error, req, res, next) => {
    console.error('Request failed:', error.message);

    res.status(error.status === 400 ? 400 : 500).json({
        error: error.status === 400
            ? 'Invalid request'
            : 'Internal server error'
    });
});

// Run locally, export for Vercel.
if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}

export default app;
