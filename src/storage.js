
export async function uploadToR2(env, url, key) {
    if (!url)
        return;

    const response = await fetch(url);
    if (!response.ok)
        return;

    const contentType = response.headers.get("content-type");
    const blob = await response.blob();

    await env.R2_CACHE_dc0.put(key, blob, {
        httpMetadata: {
            contentType: contentType
        },
    });
}

export async function serveFromR2(env, key) {
    const object = await env.R2_CACHE_dc0.get(key);

    if (!object) return null;

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    headers.set("Cache-Control", "public, max-age=3600");

    return new Response(object.body, { headers });
}

export async function checkRateLimit(env) {
    const LAST_RUN_KEY = "last_manual_run";
    const MINUTES = 5;
    const COOLDOWN_MS = MINUTES * 60 * 1000;

    const lastRun = await env.KV.get(LAST_RUN_KEY);
    const now = Date.now();

    if (lastRun && (now - parseInt(lastRun)) < COOLDOWN_MS) {
        const remainingMins = Math.ceil((COOLDOWN_MS - (now - parseInt(lastRun))) / 60000);
        return { allowed: false, remaining: remainingMins };
    }

    return { allowed: true };
}

export async function setRateLimitTimestamp(env) {
    await env.KV.put("last_manual_run", Date.now().toString());
}