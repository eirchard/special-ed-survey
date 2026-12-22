/**
 * Cloudflare Pages Function (ทางเลือกเพื่อความปลอดภัย)
 * ทำหน้าที่เป็น Proxy ส่งคำขอจากหน้าเว็บ (/api/survey) ไปยัง Google Apps Script Web App
 * โดยไม่ต้องเปิดเผย URL ของ Google Apps Script ในโค้ดฝั่งเบราว์เซอร์
 *
 * วิธีเปิดใช้งาน:
 * 1. ใน Cloudflare Pages > Settings > Environment variables เพิ่มตัวแปร:
 *    GAS_WEB_APP_URL = https://script.google.com/macros/s/xxxxx/exec
 * 2. ในไฟล์ js/config.js เปลี่ยน USE_CLOUDFLARE_PROXY เป็น true
 */

export async function onRequestGet(context) {
  const gasUrl = context.env.GAS_WEB_APP_URL;
  if (!gasUrl) {
    return jsonResponse(
      { status: 'error', message: 'ยังไม่ได้ตั้งค่า Environment Variable: GAS_WEB_APP_URL บน Cloudflare Pages' },
      500
    );
  }

  try {
    const incomingUrl = new URL(context.request.url);
    const action = incomingUrl.searchParams.get('action') || 'stats';
    const targetUrl = `${gasUrl}${gasUrl.includes('?') ? '&' : '?'}action=${encodeURIComponent(action)}`;

    const upstream = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
    });

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return jsonResponse(
      { status: 'error', message: `ไม่สามารถเชื่อมต่อ Apps Script ได้: ${err.message}` },
      502
    );
  }
}

export async function onRequestPost(context) {
  const gasUrl = context.env.GAS_WEB_APP_URL;
  if (!gasUrl) {
    return jsonResponse(
      { status: 'error', message: 'ยังไม่ได้ตั้งค่า Environment Variable: GAS_WEB_APP_URL บน Cloudflare Pages' },
      500
    );
  }

  try {
    const bodyText = await context.request.text();
    const upstream = await fetch(gasUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: bodyText,
      redirect: 'follow',
    });

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return jsonResponse(
      { status: 'error', message: `เกิดข้อผิดพลาดขณะส่งข้อมูลไปยัง Apps Script: ${err.message}` },
      502
    );
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
