import { randomBytes } from 'node:crypto';

const SESSION_SECONDS = 4 * 60 * 60;
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const EFFECTS = new Set(['bombo', 'aplausos', 'himno']);

const UPDATE_ROOM = `
local raw = redis.call('GET', KEYS[1])
if not raw then return '{"error":"expired"}' end
local room = cjson.decode(raw)
local action = ARGV[1]
local data = cjson.decode(ARGV[2])
local now = tonumber(ARGV[3])

if action == 'screen' or action == 'close' then
  if data.token ~= room.token then return '{"error":"expired"}' end
  if action == 'close' then
    redis.call('DEL', KEYS[1])
    return '{"ok":true}'
  end
  room.updated = now
  room.state = data.state
  local pending = {}
  for _, command in ipairs(room.commands) do
    if command.id > data.ack and now - command.at < 15000 then
      table.insert(pending, command)
    end
  end
  room.commands = pending
  redis.call('SET', KEYS[1], cjson.encode(room), 'KEEPTTL')
  return cjson.encode({ commands = pending, connected = now - room.remote < 8000 })
end

local online = now - room.updated < 8000
if action == 'command' then
  if not online then return '{"error":"offline"}' end
  if room.state.scene < 0 then return '{"error":"waiting"}' end
  if #room.commands >= 32 then return '{"error":"busy"}' end
  room.seq = room.seq + 1
  data.command.id = room.seq
  data.command.at = now
  table.insert(room.commands, data.command)
end
room.remote = now
redis.call('SET', KEYS[1], cjson.encode(room), 'KEEPTTL')
return cjson.encode({ state = room.state, online = online })
`;

async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(4000),
  });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error('Redis request failed');
  return data.result;
}

function isState(state) {
  return state && Number.isInteger(state.scene) && state.scene >= -1 && state.scene < 100
    && typeof state.canMute === 'boolean' && typeof state.muted === 'boolean'
    && typeof state.transitioning === 'boolean';
}

function isCommand(command) {
  if (!command) return false;
  switch (command.type) {
    case 'previous':
    case 'next':
      return true;
    case 'mute':
    case 'scene':
      return Number.isInteger(command.value) && command.value >= 0 && command.value < 100;
    case 'calibrate':
      return ['start', 'cancel', 'reset'].includes(command.value);
    case 'effect':
      return EFFECTS.has(command.value);
    default:
      return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method' });
  }
  if ((!process.env.UPSTASH_REDIS_REST_URL && !process.env.KV_REST_API_URL)
    || (!process.env.UPSTASH_REDIS_REST_TOKEN && !process.env.KV_REST_API_TOKEN)) {
    return res.status(503).json({ error: 'setup' });
  }

  const body = req.body;
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'invalid' });
  const { action, code, token, state, ack, command } = body;
  const now = Date.now();

  try {
    if (action === 'create' && isState(state)) {
      const screenToken = randomBytes(24).toString('base64url');
      const room = JSON.stringify({ token: screenToken, state, updated: now, remote: 0, seq: 0, commands: [] });
      for (let attempt = 0; attempt < 3; attempt++) {
        const newCode = Array.from(randomBytes(8), byte => ALPHABET[byte & 31]).join('');
        const result = await redis(['SET', `mando:v1:${newCode}`, room, 'NX', 'EX', SESSION_SECONDS]);
        if (result === 'OK') return res.status(201).json({ code: newCode, token: screenToken });
      }
      return res.status(503).json({ error: 'unavailable' });
    }

    if (typeof code !== 'string' || !/^[2-9A-HJ-NP-Z]{8}$/.test(code)) {
      return res.status(400).json({ error: 'invalid' });
    }
    let data;
    if (action === 'screen' && typeof token === 'string' && isState(state)
      && Number.isSafeInteger(ack) && ack >= 0) {
      data = { token, state, ack };
    } else if (action === 'close' && typeof token === 'string') {
      data = { token };
    } else if (action === 'remote') {
      data = {};
    } else if (action === 'command' && isCommand(command)) {
      data = { command: { type: command.type, value: command.value } };
    } else {
      return res.status(400).json({ error: 'invalid' });
    }

    const raw = await redis(['EVAL', UPDATE_ROOM, 1, `mando:v1:${code}`, action, JSON.stringify(data), now]);
    const result = JSON.parse(raw);
    if (action === 'screen' && !result.error && !Array.isArray(result.commands)) result.commands = [];
    const statuses = { expired: 404, offline: 409, waiting: 409, busy: 429 };
    return res.status(statuses[result.error] || 200).json(result);
  } catch {
    return res.status(503).json({ error: 'unavailable' });
  }
}
