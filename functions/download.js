// تنزيل تطبيق Done من موقع Cloudflare مباشرة (بدون GitHub).
// يحد Cloudflare Pages حجم الملف الواحد بـ 25 ميغابايت، لذلك يُخزَّن الـ APK
// في أجزاء داخل /apk/ وتعيد هذه الدالة دمجها كتنزيل واحد.
//
// عند إصدار تحديث جديد: عدّل VERSION و PARTS و TOTAL_SIZE فقط.

const VERSION = '1.0.2';
const PARTS = ['/apk/part-0', '/apk/part-1', '/apk/part-2'];
const TOTAL_SIZE = 69462807; // الحجم الكامل للملف بالبايت

export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const headers = {
    'Content-Type': 'application/vnd.android.package-archive',
    'Content-Disposition': `attachment; filename="Done-${VERSION}.apk"`,
    'Content-Length': String(TOTAL_SIZE),
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };

  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }

  const origin = new URL(request.url).origin;
  const { readable, writable } = new FixedLengthStream(TOTAL_SIZE);

  // نمرّر الأجزاء بالترتيب دون قراءة محتواها (لا يستهلك وقت معالجة)
  (async () => {
    try {
      for (let i = 0; i < PARTS.length; i++) {
        const res = await env.ASSETS.fetch(new URL(PARTS[i], origin));
        if (!res.ok || !res.body) throw new Error(`part ${i} missing`);
        await res.body.pipeTo(writable, { preventClose: i < PARTS.length - 1 });
      }
    } catch (err) {
      await writable.abort(err).catch(() => {});
    }
  })();

  return new Response(readable, { status: 200, headers });
}
