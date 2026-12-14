
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import ProductCard from './ProductCard';

const emptyForm = {
    name: '',
    description: '',
    price: '',
    stock_quantity: '0',
    category: '',
    image_url: '',
    is_active: true
};

export default function MyProducts({ session }) {

    const [products, setProducts] = useState([]);
    const [form, setForm] = useState({ ...emptyForm });
    const [editingId, setEditingId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const [revision, setRevision] = useState(0);

    const token = session.access_token;

    // Retrieve only the products belonging to this account.
    useEffect(() => {

        const controller = new AbortController();

        setLoading(true);

        apiRequest('/api/my-products', {
            token,
            signal: controller.signal
        })
            .then(data => {
                setProducts(data);
                setLoading(false);
            })
            .catch(error => {
                if (error.name !== 'AbortError') {
                    setError(error.message);
                    setLoading(false);
                }
            });

        return () => controller.abort();

    }, [token, revision]);

    function handleChange(event) {

        const { name, value, type, checked } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: type === 'checkbox' ? checked : value
        }));
    }

    function resetForm() {
        setForm({ ...emptyForm });
        setEditingId(null);
    }

    // Create or update a product.
    async function handleSubmit(event) {
        event.preventDefault();

        setError('');
        setMessage('');
        setSaving(true);

        const product = {
            ...form,
            name: form.name.trim(),
            price: Number(form.price),
            stock_quantity: Number(form.stock_quantity)
        };

        try {

            if (editingId) {

                await apiRequest(`/api/products/${editingId}`, {
                    method: 'PATCH',
                    body: product,
                    token
                });

                setMessage('Product updated successfully.');

            } else {

                await apiRequest('/api/products', {
                    method: 'POST',
                    body: product,
                    token
                });

                setMessage('Product created successfully.');
            }

            resetForm();

            // Trigger the useEffect again to refresh the list.
            setRevision(previous => previous + 1);

        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
        }
    }

    function handleEdit(product) {

        setEditingId(product.id);

        setForm({
            name: product.name,
            description: product.description || '',
            price: String(product.price),
            stock_quantity: String(product.stock_quantity),
            category: product.category || '',
            image_url: product.image_url || '',
            is_active: product.is_active
        });

        setError('');
        setMessage('');
    }

    async function handleDelete(id) {

        if (!window.confirm('Delete this product?')) {
            return;
        }

        setError('');
        setMessage('');
        setSaving(true);

        try {

            await apiRequest(`/api/products/${id}`, {
                method: 'DELETE',
                token
            });

            if (editingId === id) {
                resetForm();
            }

            setRevision(previous => previous + 1);
            setMessage('Product deleted successfully.');

        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <section>

            <h2>My Products</h2>

            <p>Manage listings belonging to your account.</p>

            <form
                className="product-form"
                onSubmit={handleSubmit}
            >

                <h3>
                    {editingId ? 'Edit Product' : 'Add Product'}
                </h3>

                <label>Product Name</label>

                <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                />

                <label>Description</label>

                <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                />

                <label>Price</label>

                <input
                    type="number"
                    name="price"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={handleChange}
                    required
                />

                <label>Stock Quantity</label>

                <input
                    type="number"
                    name="stock_quantity"
                    min="0"
                    step="1"
                    value={form.stock_quantity}
                    onChange={handleChange}
                    required
                />

                <label>Category</label>

                <input
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                />

                <label>Image URL</label>

                <input
                    type="url"
                    name="image_url"
                    value={form.image_url}
                    onChange={handleChange}
                />

                <label>Product URL</label>

                <input
                    type="url"
                    name="product_url"
                    value={form.product_url || ""}
                    onChange={handleChange}
                    placeholder="https://..."
                />

                <label className="checkbox-label">

                    <input
                        type="checkbox"
                        name="is_active"
                        checked={form.is_active}
                        onChange={handleChange}
                    />

                    Publicly visible product

                </label>

                <button disabled={saving}>
                    {editingId
                        ? 'Save Changes'
                        : 'Create Product'}
                </button>

                {editingId && (
                    <button
                        type="button"
                        className="secondary"
                        onClick={resetForm}
                    >
                        Cancel Edit
                    </button>
                )}

            </form>

            {error && <p role="alert">{error}</p>}

            {message && <p role="status">{message}</p>}

            {loading && <p>Loading your products...</p>}

            {!loading && products.length === 0 && (
                <p>You have not created any products yet.</p>
            )}

            <div className="product-grid">

                {products.map(product => (

                    <ProductCard
                        key={product.id}
                        product={product}
                    >

                        <div className="card-actions">

                            <button
                                disabled={saving}
                                onClick={() => handleEdit(product)}
                            >
                                Edit
                            </button>

                            <button
                                className="danger"
                                disabled={saving}
                                onClick={() =>
                                    handleDelete(product.id)
                                }
                            >
                                Delete
                            </button>

                        </div>

                    </ProductCard>

                ))}

            </div>

        </section>
    );
}
