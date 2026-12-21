# -*- coding: utf-8 -*-
"""Short Arabic study guide: CS425 concepts as they appear in SkillBridge."""
import os, re, html
HERE = os.path.dirname(os.path.abspath(__file__))
FS = [f for f in os.listdir(HERE) if f.startswith('fontsource-')]
plex = os.path.join(HERE, [f for f in FS if 'plex' in f][0], 'files')
cairo = os.path.join(HERE, [f for f in FS if 'cairo' in f][0], 'files')
def ff(family, path, w, rng):
    return f"@font-face{{font-family:'{family}';src:url('file://{path}') format('woff2');font-weight:{w};unicode-range:{rng};}}"
AR = 'U+0600-06FF,U+0750-077F,U+0870-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F'
LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-21FF,U+2212,U+2215'
FONTS = ''.join(ff('Plex', f'{plex}/ibm-plex-sans-arabic-{s}-{w}-normal.woff2', w, AR if s == 'arabic' else LAT) for w in (400, 500, 600, 700) for s in ('arabic', 'latin')) + \
        ''.join(ff('Cairo', f'{cairo}/cairo-arabic-{w}-normal.woff2', w, AR) for w in (600, 700, 800))

LATIN = re.compile(r'([("\[]?[A-Za-z0-9][A-Za-z0-9_./:\-=+#()"\'@?&%×→←…,*\[\]{}$<>]*(?:\s+[("\[]?[A-Za-z0-9][A-Za-z0-9_./:\-=+#()"\'@?&%×→…,*\[\]{}$<>]*)*)')
def t(s):
    out, pos = [], 0
    for m in LATIN.finditer(s):
        out.append(html.escape(s[pos:m.start()], quote=False))
        run = m.group(1)
        if run.count('(') < run.count(')') and run.endswith(')'):
            out.append(f'<span class="en" dir="ltr">{html.escape(run[:-1], quote=False)}</span>)'); pos = m.end(); continue
        out.append(f'<span class="en" dir="ltr">{html.escape(run, quote=False)}</span>'); pos = m.end()
    out.append(html.escape(s[pos:], quote=False))
    return ''.join(out)

def P(s): return f'<p>{t(s)}</p>'
def UL(items): return '<ul>' + ''.join(f'<li>{t(i)}</li>' for i in items) + '</ul>'
def TBL(head, rows): return '<table><tr>' + ''.join(f'<th>{t(h)}</th>' for h in head) + '</tr>' + ''.join('<tr>' + ''.join(f'<td>{t(c)}</td>' for c in r) + '</tr>' for r in rows) + '</table>'
def BOX(title, s): return f'<div class="box"><b>{t(title)}</b>{t(s)}</div>'
def CODE(s): return f'<pre dir="ltr">{html.escape(s)}</pre>'

S = []
def sec(n, title, *parts): S.append(f'<h2><span class="n">{n}</span>{t(title)}</h2>' + ''.join(parts))

sec(1, 'الفكرة الكبيرة: يعني إيه Service-Oriented؟',
    P('بدل ما نعمل برنامج واحد كبير (Monolith) فيه كل حاجة، بنقسّم النظام لخدمات صغيرة (Services)، كل خدمة مسؤولة عن حاجة واحدة بس، وليها الداتا بيز بتاعتها، وبتتكلم مع الباقيين من خلال واجهة واضحة (Contract).'),
    TBL(['المبدأ', 'معناه ببساطة', 'في SkillBridge'], [
        ['Single responsibility', 'كل خدمة ليها شغلانة واحدة', 'wallet-service للكريدت بس، messaging-service للشات بس'],
        ['Loose coupling', 'الخدمة ما تعرفش تفاصيل غيرها', 'exchange-service بيطلب من wallet "اعمل hold" من غير ما يعرف هي بتخزن إزاي'],
        ['Database per service', 'كل خدمة ليها DB لوحدها ومحدش يقرأها غيرها', 'profile_db, wallet_db, messaging_db … (11 داتا بيز)'],
        ['Contract', 'اتفاق ثابت على شكل الرسايل', 'packages/contracts: أسماء الـ patterns والـ events وأنواعها'],
        ['Independent deployment', 'كل خدمة تتنشر لوحدها', 'كل خدمة Project لوحده على Vercel (13 project)'],
        ['Single entry point', 'العميل بيكلم باب واحد بس', 'الـ API Gateway هو الوحيد اللي المتصفح يعرفه'],
    ]),
    BOX('Monolith ولا Microservices؟', 'الـ Monolith أسهل في الأول، بس لو جزء وقع أو اتقل كل حاجة تتأثر. الـ Microservices أصعب (شبكة، أخطاء، تتبع) بس كل جزء يكبر ويتنشر ويتصلح لوحده، وفريق كل واحد فيه مسؤول عن خدماته — زي فريقنا بالظبط.'),
)

sec(2, 'خريطة المشروع',
    TBL(['الجزء', 'التقنية', 'المسؤول'], [
        ['Frontend', 'Next.js 16 + React + Tailwind', 'مشترك'],
        ['API Gateway', 'NestJS', 'مشترك'],
        ['auth-service', 'NestJS + MongoDB (JWT)', 'مشترك'],
        ['profile · mentorship · messaging · ai', 'NestJS + MongoDB', 'عمرو'],
        ['notification · knowledge · media', 'NestJS + MongoDB', 'شادي'],
        ['exchange · wallet · community', 'NestJS + MongoDB', 'أحمد'],
    ]),
    P('كله في Monorepo واحد بـ Turborepo و npm workspaces: فيه apps (الموقع والـ gateway والخدمات) و packages (contracts و service-kit اللي فيها الكود المشترك زي الاتصال بالداتا بيز والـ pipes والـ guards).'),
)

sec(3, 'الـ API Gateway',
    P('هو "الباب الوحيد" للنظام. المتصفح والـ Next.js server بيكلموه هو بس، وهو اللي يوجّه كل طلب للخدمة الصح.'),
    UL(['Routing: مثلاً GET /wallet يروح لـ wallet-service.',
        'Authentication مرة واحدة: بيتأكد من الـ JWT هنا، وبعدين يبعت للخدمة "مين المستخدم" (actor) مع internal token.',
        'API Composition: يجمع رد من أكتر من خدمة (مثلاً الـ dashboard: profile + wallet + exchanges) في رد واحد.',
        'Cross-cutting: CORS، Rate limiting (حد لعدد محاولات الدخول)، Logging، و /health اللي بيكشف على كل الخدمات.',
        'بيخبّي البنية الداخلية: العميل ما يعرفش فيه كام خدمة ولا عناوينها.']),
    BOX('سؤال متوقع', 'ليه ما نخليش المتصفح يكلم الخدمات على طول؟ ← عشان الأمان (التحقق في مكان واحد)، وعشان لو غيرنا خدمة أو عنوانها العميل ما يتأثرش، وعشان CORS والـ rate limit يبقوا في مكان واحد.'),
)

sec(4, 'التواصل بين الخدمات (Service Communication)',
    TBL(['النوع', 'إمتى', 'في المشروع'], [
        ['Synchronous — Request/Response', 'لما المرسل محتاج الرد عشان يكمل', 'exchange-service يسأل profile عن المهارة، ويطلب من wallet يحجز الكريدت (@MessagePattern)'],
        ['Asynchronous — Events (Pub/Sub)', 'لما حاجة حصلت ومش محتاج رد', 'exchange.completed → profile يحدّث الإحصائيات، notification يبعت إشعار (@EventPattern)'],
        ['gRPC', 'عقد صارم (.proto) وسرعة', 'wallet GetBalance (محلياً)'],
    ]),
    TBL(['Transport', 'محلياً (Docker)', 'على Vercel'], [
        ['Message patterns', 'TCP', 'HTTP: POST /_rpc'],
        ['Events', 'Redis broker', 'Webhooks: POST /_events لكل subscriber'],
        ['gRPC', 'شغال', 'مش متاح (بنستخدم wallet.get بداله)'],
    ]),
    P('نفس الـ handlers بالظبط بتشتغل في الحالتين — غيّرنا الـ "transport" بس (Custom Transport Strategy في NestJS). ده مثال حلو على Loose coupling.'),
    UL(['Timeout: كل طلب له مهلة (6 ثواني عادةً، 30 للـ long polling) عشان خدمة واقعة ما توقّفش الباقي.',
        'Retry + Idempotency: الـ event بيتبعت لحد 3 مرات، والـ handlers مصممة إن التكرار ما يعملش مشكلة (dedupeKey و idempotencyKey) — at-least-once delivery.',
        'Eventual consistency: بعد ما الـ exchange يخلص، الإحصائيات بتتحدث بعد ثانية مش في نفس اللحظة، وده مقبول.']),
)

sec(5, 'NestJS Building Blocks',
    TBL(['الـ Block', 'وظيفته', 'مثال من المشروع'], [
        ['Module', 'بيجمع الـ controllers والـ providers وبيعمل imports', 'app.module.ts في كل خدمة'],
        ['Controller', 'بيستقبل الطلب (route أو message pattern)', 'messaging.controller.ts'],
        ['Service (Provider)', 'الـ business logic، وبيتعمله Dependency Injection', 'messaging.service.ts'],
        ['DTO', 'شكل الداتا الداخلة + قواعد التحقق', 'SendMessageDto (body من 1 لـ 4000 حرف)'],
        ['Pipe', 'Validation / Transformation قبل الـ handler', 'ZodValidationPipe، ParseIdPipe'],
        ['Guard', 'يقرر: الطلب ده مسموح ولا لأ', 'ActorGuard (لازم مستخدم)، InternalOnlyGuard'],
        ['Interceptor', 'يلف حوالين الـ handler (قبل وبعد)', 'LoggingInterceptor بيقيس الوقت'],
        ['Exception Filter', 'يحوّل الأخطاء لرد موحد', 'HttpErrorFilter → {statusCode, message}'],
    ]),
    P('ترتيب التنفيذ لأي طلب:'),
    CODE('Middleware → Guard → Interceptor (before) → Pipe → Handler → Interceptor (after) → Exception Filter'),
    BOX('مثال بيثبت إنهم شغالين', 'رسالة فاضية "   " ← الـ Pipe يرد 400 "body: Message cannot be empty". طلب من غير مستخدم ← الـ Guard يرد 401 "Authentication required".'),
)

sec(6, 'الـ Real-time: الطرق الخمسة',
    TBL(['الطريقة', 'بتشتغل إزاي', 'مميزات / عيوب', 'عندنا'], [
        ['Short polling', 'المتصفح يسأل كل X ثانية "فيه جديد؟"', 'أبسط حاجة وتشتغل في أي مكان / طلبات كتير ممكن تبقى فاضية وتأخير لحد X ثانية', 'أحمد: حالة الـ exchange كل 4 ث، المحفظة كل 5 ث'],
        ['Long polling', 'المتصفح يسأل، والسيرفر يمسك الطلب لحد ما يجي جديد (أو 25 ث) وبعدين يرد، والمتصفح يسأل تاني فوراً', 'شبه لحظي وبـ HTTP عادي / السيرفر ماسك اتصال مفتوح', 'عمرو: الشات GET /conversations/:id/poll'],
        ['SSE', 'اتصال HTTP واحد طويل والسيرفر يكتب فيه events (text/event-stream)', 'اتجاه واحد سيرفر→متصفح، reconnect تلقائي / مش بيبعت من المتصفح', 'شادي: الإشعارات GET /notifications/stream'],
        ['WebSockets', 'قناة دايمة في الاتجاهين', 'أسرع وفي الاتجاهين / محتاج سيرفر شغال طول الوقت، ما ينفعش على Vercel', 'كان عندنا Socket.IO محلياً وشلناه'],
        ['Webhooks', 'سيرفر يبعت HTTP POST لسيرفر تاني لما حاجة تحصل', 'بين السيرفرات مش للمتصفح', 'توصيل الـ events بين الخدمات على Vercel (/_events)'],
    ]),
    BOX('ليه ما استخدمناش WebSockets؟', 'Vercel شغال Serverless: الـ function بتشتغل للطلب وتقفل (أقصى حاجة 60 ثانية)، فمفيش اتصال دايم. عشان كده اخترنا 3 طرق كلها HTTP، وكل واحد في الفريق طريقة مختلفة زي ما المطلوب.'),
)

sec(7, 'Next.js Rendering',
    TBL(['النوع', 'الصفحة بتتبني فين وإمتى', 'الداتا', 'SEO', 'بنعرفه من الكود'], [
        ['CSR', 'في المتصفح بعد ما الـ JS يحمّل', 'دايماً جديدة، خاصة بالمستخدم', 'ضعيف', "'use client' + fetch في useEffect"],
        ['SSR', 'على السيرفر مع كل طلب', 'دايماً جديدة', 'ممتاز', "dynamic = 'force-dynamic' / cache: 'no-store'"],
        ['SSG', 'مرة واحدة وقت الـ build', 'ثابتة لحد deploy جديد', 'ممتاز وأسرع حاجة', 'generateStaticParams / force-static'],
        ['ISR', 'static، وبتتجدد في الخلفية كل X ثانية', 'جديدة تقريباً (أقصى تأخير X)', 'ممتاز', 'revalidate = 60'],
    ]),
    TBL(['', 'CSR', 'SSR', 'ISR', 'SSG'], [
        ['عمرو', '/messages', '/explore/people/[id]', '/explore/mentors', '/guides/mentorship'],
        ['شادي', '/notifications', '/explore/experiences/[id]', '/explore/experiences', '/guides/sharing-knowledge'],
        ['أحمد', '/wallet · /exchanges/[id]', '/explore/communities/[slug]', '/explore/communities', '/guides/credits'],
    ]),
    P('قاعدة الاختيار: صفحة خاصة بالمستخدم وبتتغير على طول ← CSR. عامة ولازم تبقى أحدث حاجة ← SSR. عامة وبتتغير ببطء ← ISR. محتوى ثابت ← SSG. وكل صفحة عندنا عليها badge بيوضح نوعها ووقت ما اتبنت.'),
)

sec(8, 'الـ Deployment',
    UL(['المنصة: Vercel. كل تطبيق (11 خدمة + gateway + الموقع) هو Project لوحده = Independent deployment.',
        'الخدمات بتشتغل Serverless Functions: الملف api/index.js بيشغّل نفس تطبيق NestJS، و vercel.json بيوجّه كل الطلبات ليه.',
        'Cold start: أول طلب بعد فترة سكون بياخد ثانية أو اتنين لأن الـ function بتصحى.',
        'الداتا بيز: MongoDB Atlas (cloud)، cluster واحد وجواه 11 database، واحدة لكل خدمة. لازم Network Access = 0.0.0.0/0 لأن Vercel ملوش IP ثابت.',
        'Environment variables: الأسرار (MONGODB_URI, JWT_SECRET, INTERNAL_TOKEN) بتتحط في Vercel متشفرة، ومش في الكود ولا GitHub.',
        'Service discovery: كل خدمة بتعرف عناوين التانيين من متغيرات زي PROFILE_SERVICE_URL و EVENT_SUBSCRIBER_URLS.',
        'المراقبة: /health في الـ gateway بيكشف على الـ 11 خدمة ويقول up/down والـ latency.']),
    TBL(['محلياً', 'على Vercel'], [
        ['npm run dev — كل خدمة process شغال على port', 'كل خدمة function بتصحى مع الطلب'],
        ['MongoDB و Redis في Docker', 'MongoDB Atlas، ومفيش Redis'],
        ['TCP + Redis + gRPC + Socket.IO', 'HTTPS بس (/_rpc و /_events)'],
    ]),
)

sec(9, 'الأمان باختصار',
    UL(['JWT: الـ auth-service بيعمل token عند الدخول، والـ gateway بيتحقق منه في كل طلب (Stateless authentication).',
        'Internal token: الخدمات ما بتقبلش طلبات غير من الـ gateway أو من بعضها (x-internal-token).',
        'Roles: admin و user، وفيه routes للأدمن بس.',
        'Validation: كل داتا داخلة بتتفحص بالـ DTO + Pipe قبل ما توصل للـ logic.',
        'الأسرار في environment variables بس، والباسورد متخزن hashed.']),
)

sec(10, 'أسئلة سريعة للمناقشة',
    TBL(['السؤال', 'الإجابة المختصرة'], [
        ['يعني إيه Database per service؟', 'كل خدمة ليها داتا بيز ومحدش يقرأها مباشرة؛ لو محتاج داتا يسأل الخدمة نفسها أو يسمع الـ events بتاعتها.'],
        ['الفرق بين MessagePattern و EventPattern؟', 'الأول طلب ومستني رد (request/response)، التاني إعلان إن حاجة حصلت ومحدش مستني رد (pub/sub).'],
        ['ليه long polling مش short polling في الشات؟', 'عشان الرسالة توصل في أقل من ثانية من غير ما نبعت طلبات كل ثانية.'],
        ['ليه SSE للإشعارات؟', 'الإشعارات اتجاه واحد من السيرفر، و SSE معمول لكده وبيعمل reconnect لوحده.'],
        ['ليه short polling للمحفظة والـ exchange؟', 'التغيير قليل والتأخير 4 ثواني مقبول، وهو أبسط وأرخص على السيرفر.'],
        ['ISR يفرق إيه عن SSG؟', 'الاتنين static، بس ISR بيتجدد في الخلفية كل 60 ثانية من غير deploy جديد.'],
        ['لو خدمة وقعت إيه اللي يحصل؟', 'الباقي شغال؛ الـ gateway يرجّع 503 للجزء ده بس، و /health يبيّن هي مين.'],
        ['إزاي الخدمات بتاعتك بتتكامل مع زمايلك؟', 'بـ message patterns (طلب ورد) وبـ events (exchange.completed، problem.solved، mentorship.requested …).'],
        ['ليه Vercel مش بيدعم WebSockets؟', 'لأنه Serverless: الـ function عمرها قصير ومفيش سيرفر شغال طول الوقت يمسك اتصال.'],
    ]),
)

CSS = FONTS + """
@page { size: A4; margin: 14mm 14mm 16mm 14mm; }
html { direction: rtl; } * { box-sizing: border-box; }
body { font-family: 'Plex', sans-serif; font-size: 10.2pt; line-height: 1.7; color: #1F2A2E; margin: 0; }
.en { font-family: 'Plex', sans-serif; unicode-bidi: isolate; }
.cover { background: #0F3D3E; color: #fff; border-radius: 4mm; padding: 9mm 10mm; margin-bottom: 6mm; }
.cover h1 { font-family: 'Cairo'; font-size: 22pt; font-weight: 800; margin: 0 0 1mm; }
.cover p { margin: 0; opacity: .9; }
h2 { font-family: 'Cairo', 'Plex'; font-size: 14.5pt; font-weight: 800; color: #0F3D3E; margin: 7mm 0 2.5mm; padding-bottom: 1.5mm; border-bottom: 2px solid #1D8674; break-after: avoid; }
h2 .n { display: inline-block; background: #1D8674; color: #fff; border-radius: 50%; width: 8mm; height: 8mm; line-height: 8mm; text-align: center; margin-left: 2.5mm; font-size: 11pt; }
p { margin: 0 0 2mm; }
ul { margin: 0 0 2mm; padding-right: 5mm; } li { margin-bottom: 1mm; }
table { width: 100%; border-collapse: collapse; margin: 1.5mm 0 3mm; font-size: 9pt; break-inside: auto; }
th { background: #E6F2EF; color: #0F3D3E; font-weight: 600; } th, td { border: 1px solid #CFDCD8; padding: 1.4mm 2mm; text-align: right; vertical-align: top; }
tr { break-inside: avoid; }
.box { background: #FDF6EB; border-right: 4px solid #C47F23; border-radius: 2mm; padding: 2.5mm 3.5mm; margin: 2mm 0 3mm; break-inside: avoid; }
.box b { display: block; font-family: 'Cairo'; color: #8A5A12; }
pre { background: #13201F; color: #E8EFE9; padding: 2.5mm 3mm; border-radius: 2mm; font-size: 8.6pt; text-align: left; white-space: pre-wrap; }
"""
doc = f"""<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div class="cover"><h1>{t('مراجعة سريعة: منهج CS425 في مشروع SkillBridge')}</h1>
<p>{t('Service-Oriented Computing · عمرو ياسر 242537 · شادي هاني 245331 · أحمد علاء 212553')}</p></div>
{''.join(S)}</body></html>"""
out = os.path.join(HERE, 'out', 'CS425_Quick_Review_AR.html')
open(out, 'w').write(doc)
print(out)
