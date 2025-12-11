import { getDiscordUserData, constructAvatarUrl, constructDecorationUrl } from './discord.js';
import { uploadToR2, serveFromR2, checkRateLimit, setRateLimitTimestamp } from './storage.js';

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const path = url.pathname.split('/').filter(p => p);

        const projectId = env.PROJECT_IDENTIFIER;

        if (path[0] === projectId && path[1] === 'pfp') {
            const resp = await serveFromR2(env, 'pfp');
            return resp || new Response("Profile image not cached yet.", { status: 404 });
        }

        if (path[0] === projectId && path[1] === 'decor') {
            const resp = await serveFromR2(env, 'decor');
            return resp || new Response("Decoration not cached (or you don't have one).", { status: 404 });
        }

        if (path[0] === projectId && path[1] === 'debug') {
            try {
                const userData = await getDiscordUserData(env);
                let avatarUrl = constructAvatarUrl(env.DISCORD_USER_ID, userData.avatar);
                let decorUrl = constructDecorationUrl(env.DISCORD_USER_ID, userData.avatar_decoration_data);

                const resBody = JSON.stringify(userData, null, 4) +
                    `\n` +
                    `\nGenerated pfp:\t${avatarUrl}\n` +
                    `\nGenerated decor:\t${decorUrl}\n`;

                return new Response(resBody, {
                    headers: {
                        'Content-Type': 'application/json',
                        'Cache-Control': 'no-cache, no-store, must-revalidate'
                    }
                });
            } catch (err) {
                return new Response(`Error fetching Discord data: ${err.message}`, { status: 500 });
            }
        }

        if (url.pathname === '/manual-trigger' && request.method === 'POST') {

            const limit = await checkRateLimit(env);
            if (!limit.allowed) {
                return new Response(`Rate limit hit. Wait ${limit.remaining} minutes.`, { status: 429 });
            }

            try {
                await performUpdate(env);
                await setRateLimitTimestamp(env);
                return new Response("Images updated successfully!", { status: 200 });
            } catch (err) {
                return new Response(`Error: ${err.message}`, { status: 500 });
            }
        }

        return new Response("Not Found", { status: 404 });
    },

    async scheduled(event, env, ctx) {
        await performUpdate(env);
    }
};

async function performUpdate(env) {
    const userData = await getDiscordUserData(env);

    const avatarUrl = constructAvatarUrl(env.DISCORD_USER_ID, userData.avatar);
    if (avatarUrl) {
        await uploadToR2(env, avatarUrl, 'pfp');
    }

    const decorUrl = constructDecorationUrl(env.DISCORD_USER_ID, userData.avatar_decoration_data);
    if (decorUrl) {
        await uploadToR2(env, decorUrl, 'decor');
    }
}