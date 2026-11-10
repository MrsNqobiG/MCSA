import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { communityRooms } from '$lib/server/fireside-community';

/** L613 (N7): the open rooms opened from approved Fireside requests: names and descriptions only, never a member count. */
export const GET: RequestHandler = async () => json({ ok: true, rooms: await communityRooms() });
