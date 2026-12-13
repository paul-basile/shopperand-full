
export default function Navbar({
    session,
    setPage,
    onLogout
}) {
    return (
        <nav className="navbar">

            <h1>Shopperand</h1>

            <div className="nav-links">
                
                <button onClick={() => setPage('home')}>
                    Home
                </button>

                <button onClick={() => setPage('my-products')}>
                    My Products
                </button>

                {session ? (
                    <>
                        <span>{session.user.email}</span>

                        <button onClick={onLogout}>
                            Log Out
                        </button>
                    </>
                ) : (
                    <button onClick={() => setPage('login')}>
                        Login / Register
                    </button>
                )}

            </div>

        </nav>
    );
}
