// Lab 4 style helpers: fetch (Node 18+), returns { response, data }.
const fs = require('fs');
const path = require('path');

const BASE_URL = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
const QA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'setup', 'qa-data.json'), 'utf8'));
const PASSWORD = QA.password;

async function getJson(endpoint, headers = {}) {
  const response = await fetch(`${BASE_URL}${endpoint}`, { headers });
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

async function sendJson(endpoint, method, body, headers = {}) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

// Raw upload, exactly like the web client does it (body = file bytes, type in content-type).
async function upload(bytes, type, name, token) {
  const response = await fetch(`${BASE_URL}/media`, {
    method: 'POST',
    headers: { 'content-type': type, 'x-file-name': encodeURIComponent(name), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: bytes,
  });
  const data = await response.json().catch(() => ({}));
  return { response, data };
}

async function login(email, password = PASSWORD) {
  const { response, data } = await sendJson('/auth/login', 'POST', { email, password });
  if (response.status !== 200) throw new Error(`login failed for ${email}: ${data.message}`);
  return data.token;
}
const auth = token => ({ Authorization: `Bearer ${token}` });
const uniqueEmail = p => `${p}.${Date.now()}${Math.floor(Math.random() * 1000)}@qa.skillbridge.dev`;

module.exports = { BASE_URL, QA, PASSWORD, getJson, sendJson, upload, login, auth, uniqueEmail };
