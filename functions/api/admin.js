/**
 * Cloudflare Pages Function: /api/admin (v4 Full Admin Suite)
 * - ยืนยันตัวตนกับ Google Apps Script (Salted SHA-256 Users + Bootstrap จาก ADMIN_PASSWORD)
 * - ออก Session Cookie (HMAC-SHA256 Signed HttpOnly; Secure; SameSite=Strict)
 * - ส่งต่อคำสั่ง Admin ทั้งหมดพร้อมแนบ actorUsername และ ADMIN_API_KEY ฝั่งเซิร์ฟเวอร์
 */

const COOKIE_NAME = 'sed_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 ชั่วโมง

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const action = url.searchParams.get('action') || 'session';

  const session = await verifySessionCookie(request, env);

  if (action === 'session') {
    if (!session) {
      return jsonResponse({ status: 'success', authenticated: false, user: null });
    }
    const me = await callGas(env, {
      action: 'admin_me',
      actorUsername: session.username,
    });
    if (!me.ok || !me.data || me.data.status !== 'success') {
      const expired = buildCookie(COOKIE_NAME, '', 0, urlIsHttps(request.url));
      return jsonResponse(
        { status: 'success', authenticated: false, user: null },
        200,
        { 'Set-Cookie': expired }
      );
    }
    return jsonResponse({
      status: 'success',
      authenticated: true,
      user: me.data.user,
    });
  }

  if (!session) {
    return jsonResponse(
      { status: 'error', code: 'UNAUTHENTICATED', message: 'กรุณาเข้าสู่ระบบผู้ดูแลระบบก่อนดำเนินการ' },
      401
    );
  }

  if (action === 'list') {
    return forwardToGas(env, {
      action: 'admin_list',
      actorUsername: session.username,
    });
  }

  return jsonResponse({ status: 'error', message: 'ไม่รองรับคำสั่งที่ระบุ' }, 400);
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ status: 'error', message: 'รูปแบบคำขอไม่ถูกต้อง (ต้องเป็น JSON)' }, 400);
  }

  const action = String(body && body.action ? body.action : '');

  // 1. เข้าสู่ระบบผ่าน Apps Script (รองรับเปลี่ยนรหัสผ่านและหลายบัญชี)
  if (action === 'login') {
    const sessionSecret = env.ADMIN_SESSION_SECRET || env.ADMIN_API_KEY || '';
    if (!sessionSecret || !env.GAS_WEB_APP_URL || !env.ADMIN_API_KEY) {
      return jsonResponse(
        { status: 'error', message: 'ยังไม่ได้ตั้งค่าตัวแปรระบบ Admin บน Cloudflare Pages ให้ครบถ้วน' },
        500
      );
    }

    const inputUser = String(body.username || '').trim().toLowerCase();
    const inputPass = String(body.password || '');
    if (!inputUser || !inputPass) {
      return jsonResponse({ status: 'error', message: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' }, 400);
    }

    const gasRes = await callGas(env, {
      action: 'admin_login',
      username: inputUser,
      password: inputPass,
      bootstrapPassword: env.ADMIN_PASSWORD || '',
    });

    if (!gasRes.ok || !gasRes.data || gasRes.data.status !== 'success' || !gasRes.data.user) {
      return jsonResponse(
        {
          status: 'error',
          message: (gasRes.data && gasRes.data.message) || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
        },
        401
      );
    }

    const user = gasRes.data.user;
    const token = await createSessionToken(user.username, user.role, sessionSecret);
    const cookie = buildCookie(COOKIE_NAME, token, SESSION_TTL_SECONDS, urlIsHttps(request.url));

    return jsonResponse(
      {
        status: 'success',
        message: 'เข้าสู่ระบบสำเร็จ',
        user,
      },
      200,
      { 'Set-Cookie': cookie }
    );
  }

  // 2. ออกจากระบบ
  if (action === 'logout') {
    const expiredCookie = buildCookie(COOKIE_NAME, '', 0, urlIsHttps(request.url));
    return jsonResponse(
      { status: 'success', message: 'ออกจากระบบเรียบร้อยแล้ว' },
      200,
      { 'Set-Cookie': expiredCookie }
    );
  }

  // 3. คำสั่งหลังบ้านที่ต้องล็อกอินก่อน
  const session = await verifySessionCookie(request, env);
  if (!session) {
    return jsonResponse(
      { status: 'error', code: 'UNAUTHENTICATED', message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง' },
      401
    );
  }

  const allowedMap = {
    list: 'admin_list',
    create: 'admin_create',
    update: 'admin_update',
    delete: 'admin_delete',
    bulk_delete: 'admin_bulk_delete',
    update_profile: 'admin_update_profile',
    change_password: 'admin_change_password',
    user_create: 'admin_user_create',
    user_update: 'admin_user_update',
    user_delete: 'admin_user_delete',
    update_settings: 'admin_update_settings',
    repair_sheets: 'admin_repair_sheets',
  };

  const gasAction = allowedMap[action];
  if (!gasAction) {
    return jsonResponse({ status: 'error', message: `ไม่รองรับคำสั่ง: ${action}` }, 400);
  }

  return forwardToGas(env, {
    ...body,
    action: gasAction,
    actorUsername: session.username,
  });
}

async function callGas(env, payload) {
  const gasUrl = env.GAS_WEB_APP_URL;
  const adminKey = env.ADMIN_API_KEY;
  if (!gasUrl || !adminKey) {
    return {
      ok: false,
      status: 500,
      data: { status: 'error', message: 'ยังไม่ได้ตั้งค่า GAS_WEB_APP_URL หรือ ADMIN_API_KEY' },
    };
  }

  try {
    const upstream = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, adminKey }),
      redirect: 'follow',
    });

    const text = await upstream.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return {
        ok: false,
        status: 502,
        data: { status: 'error', message: 'ฐานข้อมูล Google Apps Script ส่งผลลัพธ์ไม่ถูกต้อง' },
      };
    }

    const status = parsed.status === 'success' ? 200 : parsed.code === 'UNAUTHORIZED' ? 403 : 400;
    return { ok: parsed.status === 'success', status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      data: { status: 'error', message: `เชื่อมต่อ Google Apps Script ไม่สำเร็จ: ${err.message}` },
    };
  }
}

async function forwardToGas(env, payload) {
  const result = await callGas(env, payload);
  return jsonResponse(result.data, result.status);
}

async function createSessionToken(username, role, secret) {
  const payload = {
    u: username,
    r: role || 'staff',
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = await hmacSign(encodedPayload, secret);
  return `${encodedPayload}.${sig}`;
}

async function verifySessionCookie(request, env) {
  const secret = env.ADMIN_SESSION_SECRET || env.ADMIN_API_KEY || '';
  if (!secret) return null;

  const cookieHeader = request.headers.get('Cookie') || '';
  const cookies = parseCookies(cookieHeader);
  const token = cookies[COOKIE_NAME];
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  const expectedSig = await hmacSign(encodedPayload, secret);
  if (!timingSafeEqual(providedSig, expectedSig)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    if (!payload || !payload.u || !payload.exp) return null;
    if (Math.floor(Date.now() / 1000) > Number(payload.exp)) return null;
    return { username: String(payload.u), role: String(payload.r || 'staff') };
  } catch {
    return null;
  }
}

async function hmacSign(message, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return bytesToBase64Url(new Uint8Array(sigBuffer));
}

function base64UrlEncode(str) {
  return bytesToBase64Url(new TextEncoder().encode(str));
}

function base64UrlDecode(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function parseCookies(header) {
  const out = {};
  header.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      out[pair.slice(0, idx).trim()] = decodeURIComponent(pair.slice(idx + 1).trim());
    }
  });
  return out;
}

function buildCookie(name, value, maxAge, secure) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function urlIsHttps(urlStr) {
  try {
    return new URL(urlStr).protocol === 'https:';
  } catch {
    return true;
  }
}

function timingSafeEqual(a, b) {
  const strA = String(a);
  const strB = String(b);
  const len = Math.max(strA.length, strB.length);
  let diff = strA.length ^ strB.length;
  for (let i = 0; i < len; i++) {
    diff |= (i < strA.length ? strA.charCodeAt(i) : 0) ^ (i < strB.length ? strB.charCodeAt(i) : 0);
  }
  return diff === 0;
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}
