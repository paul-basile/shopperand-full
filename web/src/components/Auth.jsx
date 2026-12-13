
/* handles account registration and login using one form */

import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Auth() {

    const [isSignup, setIsSignup] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();

        setLoading(true);
        setMessage('');

        try {
            const { data, error } = isSignup
                ? await supabase.auth.signUp({
                    email,
                    password
                })
                : await supabase.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) {
                throw error;
            }

            if (isSignup && !data.session) {
                setMessage(
                    'Account created. Check your email to confirm.'
                );
            } else {
                setMessage('Successfully authenticated.');
            }

        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="auth-container">

            <h2>{isSignup ? 'Create Account' : 'Log In'}</h2>

            <form onSubmit={handleSubmit}>

                <label>Email</label>

                <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                />

                <label>Password</label>

                <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    minLength={6}
                    required
                />

                <button disabled={loading}>
                    {loading
                        ? 'Please wait...'
                        : isSignup ? 'Register' : 'Log In'}
                </button>

            </form>

            {message && <p role="status">{message}</p>}

            <button
                type="button"
                className="secondary"
                onClick={() => {
                    setIsSignup(!isSignup);
                    setMessage('');
                }}
            >
                {isSignup
                    ? 'Already have an account? Log in'
                    : 'Need an account? Register'}
            </button>

        </section>
    );
}
