/**
 * Cloudflare Pages Function: /api/survey
 * ทำหน้าที่เป็น Proxy ส่งคำขอสาธารณะไปยัง Google Apps Script Web App
 * โดยซ่อน URL ของ Apps Script และกรองตัวเลขสถิติรวมออก (ให้ดูได้เฉพาะใน /admin เท่านั้น)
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
    try {
      const parsed = JSON.parse(text);
      if (parsed && parsed.status === 'success' && parsed.data) {
        // ส่งกลับเฉพาะสถานะเปิด-ปิดและข้อความประกาศ (ไม่เปิดเผยยอดจำนวนหน่วยงาน/ผู้เรียนให้ผู้ใช้ทั่วไป)
        return jsonResponse(
          {
            status: 'success',
            data: {
              surveyOpen: parsed.data.surveyOpen !== false,
              closedMessage: parsed.data.closedMessage || '',
              announcement: parsed.data.announcement || '',
            },
          },
          upstream.status
        );
      }
      return jsonResponse(parsed, upstream.status);
    } catch {
      return new Response(text, {
        status: upstream.status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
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
    try {
      const parsed = JSON.parse(text);
      // ตัดยอดสถิติรวม (stats) ออกจากผลลัพธ์ฝั่งสาธารณะ
      if (parsed && typeof parsed === 'object' && 'stats' in parsed) {
        delete parsed.stats;
      }
      return jsonResponse(parsed, upstream.status);
    } catch {
      return new Response(text, {
        status: upstream.status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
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
