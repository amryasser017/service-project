// S3 - Malak Fathallah (240307) - Module 5: Chat  (/conversations, /conversations/:id/messages)
const { QA, getJson, sendJson, login, auth } = require('../../helpers');
const C = QA.conversationId;
let a, c;
beforeAll(async () => { a = await login(QA.users.s3a.email); c = await login(QA.users.s3c.email); });
const send = (body, token = a, id = C) => sendJson(`/conversations/${id}/messages`, 'POST', { body }, auth(token));

describe('S3 Chat API', () => {
  test('S3-API-01 - GET /conversations lists the QA conversation', async () => {
    const { response, data } = await getJson('/conversations', auth(a));
    expect(response.status).toBe(200);
    expect(data.items.map(x => x.id)).toContain(C);
  });

  test('S3-API-02 - Opening a direct conversation with a real user returns it (idempotent)', async () => {
    const { response, data } = await sendJson('/conversations', 'POST', { userId: QA.users.s3b.id }, auth(a));
    expect([200, 201]).toContain(response.status);
    expect(data.conversation.id).toBe(C);
  });

  test('S3-API-03 - Conversation with yourself returns 400 (negative)', async () => {
    const { response } = await sendJson('/conversations', 'POST', { userId: QA.users.s3a.id }, auth(a));
    expect(response.status).toBe(400);
  });

  test('S3-API-04 - Conversation with a user that does not exist returns 404 (negative)', async () => {
    const { response } = await sendJson('/conversations', 'POST', { userId: 'usr_doesnotexist' }, auth(a));
    expect(response.status).toBe(404);
  });

  test('S3-API-05 - Valid message returns 201 and is stored', async () => {
    const { response, data } = await send(`api message ${Date.now()}`);
    expect(response.status).toBe(201);
    expect(data.senderId).toBe(QA.users.s3a.id);
  });

  test('S3-API-06 - Empty / whitespace message returns 400 (negative)', async () => {
    const { response, data } = await send('   ');
    expect(response.status).toBe(400);
    expect(data.message).toContain('Message cannot be empty');
  });

  test('S3-API-07 - Message of 4000 characters (max) returns 201', async () => {
    const { response } = await send('w '.repeat(2000));
    expect(response.status).toBe(201);
  });

  test('S3-API-08 - Message of 4001 characters (max+1) returns 400 (negative)', async () => {
    const { response } = await send('w'.repeat(4001));
    expect(response.status).toBe(400);
  });

  test('S3-API-09 - A user outside the conversation gets 403 (negative)', async () => {
    const { response } = await getJson(`/conversations/${C}`, auth(c));
    expect(response.status).toBe(403);
  });

  test('S3-API-10 - Sending without a token returns 401 (negative)', async () => {
    const { response } = await sendJson(`/conversations/${C}/messages`, 'POST', { body: 'hi' });
    expect(response.status).toBe(401);
  });
});
