// S3 - Malak Fathallah (240307) - Module 6: Content management  (POST /experiences, POST /media)
const fs = require('fs');
const path = require('path');
const { QA, sendJson, upload, login, auth } = require('../../helpers');
let a;
beforeAll(async () => { a = await login(QA.users.s3a.email); });
const VALID = {
  title: 'Reducing scrap on line 3 with daily huddles', field: 'Manufacturing', category: 'Engineering & Manufacturing',
  summary: 'Ten-minute shift huddles cut scrap by a third in two months.',
  challenge: 'Scrap on line 3 was double the plant average and nobody knew why.',
  approach: 'We started a ten-minute huddle at every shift change and tracked defects on a whiteboard.',
  lessons: 'Operators already knew the causes; they needed a place to say it.',
};
const publish = (over = {}) => sendJson('/experiences', 'POST', { ...VALID, ...over }, auth(a));
const png = fs.readFileSync(path.join(__dirname, '..', '..', 'fixtures', 'diagram.png'));

describe('S3 Content API', () => {
  test('S3-API-11 - Valid experience returns 201 with an id', async () => {
    const { response, data } = await publish();
    expect(response.status).toBe(201);
    expect(data.id).toMatch(/^exp_/);
  });

  test('S3-API-12 - Title of 7 characters (min-1) returns 400 (negative)', async () => {
    const { response, data } = await publish({ title: 'Scrap 7' });
    expect(response.status).toBe(400);
    expect(data.message).toContain('8+ characters');
  });

  test('S3-API-13 - Title of 140 characters (max) returns 201', async () => {
    const { response } = await publish({ title: 'T'.repeat(140) });
    expect(response.status).toBe(201);
  });

  test('S3-API-14 - Title of 141 characters (max+1) returns 400 (negative)', async () => {
    const { response, data } = await publish({ title: 'T'.repeat(141) });
    expect(response.status).toBe(400);
    expect(data.message).toContain('<=140');
  });

  test('S3-API-15 - 11 tags (max+1) returns 400 (negative)', async () => {
    const { response, data } = await publish({ tags: Array.from({ length: 11 }, (_, i) => `t${i}`) });
    expect(response.status).toBe(400);
    expect(data.message).toContain('tags');
  });

  test('S3-API-16 - Attachment pointing outside SkillBridge returns 400 (negative)', async () => {
    const { response, data } = await publish({ media: [{ id: 'x1', url: 'https://evil.example/a.png', kind: 'image', name: 'a.png' }] });
    expect(response.status).toBe(400);
    expect(data.message).toContain('uploaded through SkillBridge');
  });

  test('S3-API-17 - PNG upload returns 201 with kind image', async () => {
    const { response, data } = await upload(png, 'image/png', 'diagram.png', a);
    expect(response.status).toBe(201);
    expect(data.kind).toBe('image');
    expect(data.url).toMatch(/^\/media\//);
  });

  test('S3-API-18 - text/plain upload returns 400 (negative)', async () => {
    const { response, data } = await upload(Buffer.from('hello'), 'text/plain', 'notes.txt', a);
    expect(response.status).toBe(400);
    expect(data.message).toContain('Unsupported file type');
  });

  test('S3-API-19 - Upload without a token returns 401 (negative)', async () => {
    const { response } = await upload(png, 'image/png', 'diagram.png');
    expect(response.status).toBe(401);
  });

  test('S3-API-20 - Image above 8 MB (max+1 byte) returns 413 (negative)', async () => {
    const big = Buffer.alloc(8 * 1024 * 1024 + 1, 0);
    const { response, data } = await upload(big, 'image/png', 'big.png', a);
    expect(response.status).toBe(413);
    expect(data.message).toContain('too large');
  });
});
