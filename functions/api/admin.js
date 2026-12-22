/**
 * Cloudflare Pages Function: /api/admin
 * จัดการระบบยืนยันตัวตนผู้ดูแลระบบ (HMAC-SHA256 Signed HttpOnly Cookie)
 * และทำหน้าที่เป็น Proxy ปลอดภัยส่งคำสั่ง Admin ไปยัง Google Apps Script
 *
 * Environment Variables (Secret) ที่ต้องตั้งบน Cloudflare Pages:
 * - GAS_WEB_APP_URL      : URL ของ Google Apps Script Web App
 * - ADMIN_API_KEY        : คีย์ลับที่ต้องตรงกับ Script Property ใน Apps Script
 * - ADMIN_PASSWORD       : รหัสผ่านเข้าสู่ระบบหลังบ้าน
 * - ADMIN_SESSION_SECRET : คีย์ลับสำหรับลงลายมือชื่อ Session Cookie
 * - ADMIN_USERNAME       : (ทางเลือก) ชื่อผู้ใช้เริ่มต้นคือ "admin"
 */

const COOKIE_NAME = 'sed_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 ชั่วโมง

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const action = url.searchParams.get('action') || 'session';

  const session = await verifySessionCookie(request, env);

  if (action === 'session') {
    return jsonResponse({
      status: 'success',
      authenticated: Boolean(session),
      username: session ? session.username : null,
    });
  }

  if (!session) {
    return jsonResponse(
      { status: 'error', code: 'UNAUTHENTICATED', message: 'กรุณาเข้าสู่ระบบผู้ดูแลระบบก่อนดำเนินการ' },
      401
    );
  }

  if (action === 'list') {
    return forwardToGas(env, { action: 'admin_list' });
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

  // 1. เข้าสู่ระบบ
  if (action === 'login') {
    const expectedUser = (env.ADMIN_USERNAME || 'admin').trim();
    const expectedPass = env.ADMIN_PASSWORD || '';
    const sessionSecret = env.ADMIN_SESSION_SECRET || env.ADMIN_API_KEY || '';

    if (!expectedPass || !sessionSecret) {
      return jsonResponse(
        { status: 'error', message: 'ยังไม่ได้ตั้งค่ารหัสผ่านผู้ดูแลระบบ (ADMIN_PASSWORD) บน Cloudflare Pages' },
        500
      );
    }

    const inputUser = String(body.username || '').trim();
    const inputPass = String(body.password || '');

    const userOk = timingSafeEqual(inputUser, expectedUser);
    const passOk = timingSafeEqual(inputPass, expectedPass);

    if (!userOk || !passOk) {
      return jsonResponse(
        { status: 'error', message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' },
        401
      );
    }

    const token = await createSessionToken(expectedUser, sessionSecret);
    const isSecure = urlIsHttps(request.url);
    const cookie = buildCookie(COOKIE_NAME, token, SESSION_TTL_SECONDS, isSecure);

    return jsonResponse(
      {
        status: 'success',
        message: 'เข้าสู่ระบบสำเร็จ',
        username: expectedUser,
      },
      200,
      { 'Set-Cookie': cookie }
    );
  }

  // 2. ออกจากระบบ
  if (action === 'logout') {
    const isSecure = urlIsHttps(request.url);
    const expiredCookie = buildCookie(COOKIE_NAME, '', 0, isSecure);
    return jsonResponse(
      { status: 'success', message: 'ออกจากระบบเรียบร้อยแล้ว' },
      200,
      { 'Set-Cookie': expiredCookie }
    );
  }

  // 3. คำสั่งที่ต้องผ่านการยืนยันตัวตนแล้วเท่านั้น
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
    update_settings: 'admin_update_settings',
    repair_sheets: 'admin_repair_sheets',
  };

  const gasAction = allowedMap[action];
  if (!gasAction) {
    return jsonResponse({ status: 'error', message: `ไม่รองรับคำสั่ง: ${action}` }, 400);
  }

  const forwardPayload = {
    ...body,
    action: gasAction,
  };
  return forwardToGas(env, forwardPayload);
}

async function forwardToGas(env, payload) {
  const gasUrl = env.GAS_WEB_APP_URL;
  const adminKey = env.ADMIN_API_KEY;

  if (!gasUrl || !adminKey) {
    return jsonResponse(
      {
        status: 'error',
        message: 'ยังไม่ได้ตั้งค่า GAS_WEB_APP_URL หรือ ADMIN_API_KEY บน Cloudflare Pages',
      },
      500
    );
  }

  try {
    const upstream = await fetch(gasUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        ...payload,
        adminKey,
      }),
      redirect: 'follow',
    });

    const text = await upstream.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return jsonResponse(
        {
          status: 'error',
          message: 'ฐานข้อมูล Google Apps Script ส่งผลลัพธ์ไม่ถูกต้อง กรุณาตรวจสอบการ Deploy',
        },
        502
      );
    }

    const status = parsed.status === 'success' ? 200 : parsed.code === 'UNAUTHORIZED' ? 403 : 400;
    return jsonResponse(parsed, status);
  } catch (err) {
    return jsonResponse(
      {
        status: 'error',
        message: `ไม่สามารถเชื่อมต่อ Google Apps Script ได้: ${err.message}`,
      },
      502
    );
  }
}

async function createSessionToken(username, secret) {
  const payload = {
    u: username,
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
    return { username: String(payload.u) };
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
  const bytes = new TextEncoder().encode(str);
  return bytesToBase64Url(bytes);
}

function base64UrlDecode(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function parseCookies(header) {
  const out = {};
  header.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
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
    const ca = i < strA.length ? strA.charCodeAt(i) : 0;
    const cb = i < strB.length ? strB.charCodeAt(i) : 0;
    diff |= ca ^ cb;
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
