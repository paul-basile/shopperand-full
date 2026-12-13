
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import ProductCard from './ProductCard';

export default function Products() {

    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {

        const controller = new AbortController();

        apiRequest('/api/products', {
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

    }, []);

    const filteredProducts = products.filter(product =>
        `${product.name} ${product.category || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <section>

            <h2>Browse Products</h2>

            <input
                className="searchbar"
                type="search"
                placeholder="Search products..."
                value={search}
                onChange={e => setSearch(e.target.value)}
            />

            {loading && <p>Loading products...</p>}

            {error && <p role="alert">{error}</p>}

            {!loading && !error && filteredProducts.length === 0 && (
                <p>No products found.</p>
            )}

            <div className="product-grid">

                {filteredProducts.map(product => (
                    <ProductCard
                        key={product.id}
                        product={product}
                    />
                ))}

            </div>

        </section>
    );
}
