
import { useEffect, useState } from 'react';

import { supabase } from './lib/supabase';

import Navbar from './components/Navbar';
import Auth from './components/Auth';
import Products from './components/Products';
import MyProducts from './components/MyProducts';

import './App.css';

export default function App() {

    const [session, setSession] = useState(null);
    const [page, setPage] = useState('home');
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState('');

    useEffect(() => {

        let active = true;
        let authEventReceived = false;

        // Restore the existing session on page load.
        supabase.auth.getSession()
            .then(({ data, error }) => {

                if (!active || authEventReceived) return;

                if (error) {
                    setAuthError(error.message);
                }

                setSession(data.session);
                setLoading(false);
            })
            .catch(error => {
                if (active && !authEventReceived) {
                    setAuthError(error.message);
                    setLoading(false);
                }
            });

        // Keep React synchronized with Supabase Auth.
        const { data: { subscription } } =
            supabase.auth.onAuthStateChange(
                (_event, newSession) => {

                    if (!active) return;

                    authEventReceived = true;

                    setSession(newSession);
                    setLoading(false);
                }
            );

        // Remove the listener when App unmounts.
        return () => {
            active = false;
            subscription.unsubscribe();
        };

    }, []);

    async function handleLogout() {

        const { error } = await supabase.auth.signOut();

        if (error) {
            setAuthError(error.message);
            return;
        }

        setAuthError('');
        setPage('home');
    }

    if (loading) {
        return <p>Loading application...</p>;
    }

    return (
        <>
            <Navbar
                session={session}
                setPage={setPage}
                onLogout={handleLogout}
            />

            <main className="container">

                {authError && (
                    <p role="alert">{authError}</p>
                )}

                {page === 'home' && <Products />}

                {page === 'login' && (
                    session ? <Products /> : <Auth />
                )}

                {page === 'my-products' && (

                    session ? (

                        <MyProducts
                            key={session.user.id}
                            session={session}
                        />

                    ) : (

                        <section className="auth-container">

                            <h2>Login Required</h2>

                            <p>
                                Please log in to create and
                                manage your own products.
                            </p>

                            <button onClick={() => setPage('login')}>
                                Login / Register
                            </button>

                        </section>

                    )

                )}

            </main>
        </>
    );
}
