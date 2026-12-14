
export default function ProductCard({
    product,
    children
}) {
    return (
        <article className="product-card">

            {product.image_url ? (
                <a href={product.product_url} target="_blank" rel="noopener noreferrer">
                <img
                    src={product.image_url}
                    alt={product.name}
                    loading="lazy"
                />
                </a>
            ) : (
                <div className="image-placeholder">
                    No Image
                </div>
            )}

            <div className="product-details">

                <small>{product.category}</small>

                <h3>{product.name}</h3>

                <p>{product.description}</p>

                <h3>${Number(product.price).toFixed(2)}</h3>

                <p>
                    {product.stock_quantity > 0
                        ? `${product.stock_quantity} in stock`
                        : 'Out of stock'}
                </p>

                {!product.is_active && (
                    <p>Inactive listing</p>
                )}

                {children}

            </div>

        </article>
    );
}
