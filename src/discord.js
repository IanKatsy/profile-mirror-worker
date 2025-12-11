export async function getDiscordUserData(env) {
    const userId = env.DISCORD_USER_ID;
    const token = env.DISCORD_TOKEN;

    if (!token) throw new Error("Missing DISCORD_TOKEN secret");

    const response = await fetch(`https://discord.com/api/v10/users/${userId}`, {
        headers: {
            Authorization: `Bot ${token}`,
        },
    });

    if (!response.ok) {
        throw new Error(`Discord API Error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
}

export function constructAvatarUrl(userId, avatarHash) {
    if (!avatarHash) return null;
    // If hash starts with "a_", it is a GIF (animated)
    const ext = avatarHash.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${ext}?size=1024`;
}

export function constructDecorationUrl(userId, decorData) {
    if (!decorData || !decorData.asset) return null;

    return `https://cdn.discordapp.com/avatar-decoration-presets/${decorData.asset}.png?size=1024&passthrough=true`;
}