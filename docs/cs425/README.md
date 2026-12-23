# CS425 Team Project — SkillBridge documentation

One document per member, each with the 10 required sections (overview, architecture diagram, API endpoints,
database schemas, real-time feature, Next.js rendering, NestJS building blocks, integration, deployment, local run/test).

| Member | ID | Services | Real-time | Document |
|---|---|---|---|---|
| Amr Yasser | 242537 | profile, mentorship, messaging, ai | Long polling (chat) | [Markdown](Amr_Yasser_242537.md) · [PDF](Amr_Yasser_242537.pdf) |
| Shady Hany | 245331 | notification, knowledge, media | Server-Sent Events (notifications) | [Markdown](Shady_Hany_245331.md) · [PDF](Shady_Hany_245331.pdf) |
| Ahmed Alaa | 212553 | exchange, wallet, community | Short polling (exchange status, wallet) | [Markdown](Ahmed_Alaa_212553.md) · [PDF](Ahmed_Alaa_212553.pdf) |

**Live:** https://skillbridge-1237-web.vercel.app · API Gateway https://skillbridge-1237-gateway.vercel.app/health · **GitHub:** https://github.com/amryasser017/service-project

Shared by the team: Next.js web app (`apps/client`), API Gateway (`apps/api-gateway`), auth-service.

**مراجعة سريعة بالعربي:** [CS425_Quick_Review_AR.pdf](CS425_Quick_Review_AR.pdf)

Regenerate (e.g. after deployment, when `deploy/vercel/urls.json` exists):

```bash
python3 scripts/docs/build_cs425.py          # Markdown + HTML (needs: pip install markdown)
node scripts/docs/pdf.cjs $PWD/docs/cs425/*.html   # PDF (needs Playwright + Chromium)
```
