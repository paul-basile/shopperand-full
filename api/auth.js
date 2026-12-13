
import {
    supabaseAdmin,
    createUserClient
} from './supabase.js';

export async function requireAuth(req, res, next) {

    const authorization = req.get('Authorization') || '';

    const match = authorization.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return res.status(401).json({
            error: 'Missing or invalid authorization token'
        });
    }

    const token = match[1];

    try {
        const { data, error } =
            await supabaseAdmin.auth.getUser(token);

        if (error || !data.user) {
            return res.status(401).json({
                error: 'Invalid or expired token'
            });
        }

        /* comes from supabase, not a request body */
        req.user = data.user;

        /* DB will run this as a supabase user */
        req.supabase = createUserClient(token);

        next();

    } catch (error) {
        return res.status(503).json({
            error: 'Authentication service unavailable'
        });
    }
}
