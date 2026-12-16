const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const handler = require('../api/send-audience.js');

class MockResponse {
  constructor() {
    this.headers = {};
    this.statusCode = 200;
  }

  setHeader(name, value) {
    this.headers[name] = value;
  }

  end(body) {
    this.body = JSON.parse(body);
  }
}

async function request(method, body = {}, headers = {}) {
  const res = new MockResponse();
  await handler({ method, body, headers }, res);
  return res;
}

const originalFetch = global.fetch;
const originalEnvironment = {
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  PALACE_EMAIL_FROM: process.env.PALACE_EMAIL_FROM,
};

before(() => {
  process.env.RESEND_API_KEY = 'test-key';
  process.env.PALACE_EMAIL_FROM = 'Palace <test@example.com>';
});

after(() => {
  global.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('rejects non-POST requests', async () => {
  const res = await request('GET');

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'POST');
});

test('accepts honeypot submissions without sending email', async () => {
  global.fetch = () => {
    throw new Error('Email must not be sent for honeypot submissions.');
  };

  const res = await request('POST', { website_url: 'bot content' });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'success');
});

test('validates required fields before attempting delivery', async () => {
  global.fetch = () => {
    throw new Error('Email must not be sent for invalid submissions.');
  };

  const res = await request('POST', { fullName: 'Incomplete' });

  assert.equal(res.statusCode, 422);
  assert.equal(res.body.status, 'error');
});

test('sends the Palace inquiry and acknowledgement for URL-encoded form data', async () => {
  const sentEmails = [];
  global.fetch = async (_url, options) => {
    sentEmails.push(JSON.parse(options.body));
    return { ok: true, status: 200 };
  };

  const form = new URLSearchParams({
    fullName: 'Visitor',
    email: 'visitor@example.com',
    phone: '+234 800 000 0000',
    inquiryType: 'General Correspondence',
    organization: 'Eruwa',
    message: 'A request',
  });
  const res = await request('POST', form.toString(), {
    'content-length': String(Buffer.byteLength(form.toString())),
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.status, 'success');
  assert.match(res.body.reference, /^AFIN-\d{4}-[A-F0-9]{5}$/);
  assert.equal(sentEmails.length, 2);
  assert.deepEqual(sentEmails[0].to, ['secretariat@eleruwa.com.ng']);
  assert.equal(sentEmails[0].reply_to, 'visitor@example.com');
  assert.deepEqual(sentEmails[1].to, ['visitor@example.com']);
});

test('reports delivery failure without claiming the request was logged', async () => {
  global.fetch = async () => ({ ok: false, status: 401 });

  const res = await request('POST', {
    fullName: 'Visitor',
    email: 'visitor@example.com',
    phone: '+234 800 000 0000',
    inquiryType: 'General Correspondence',
    message: 'A request',
  });

  assert.equal(res.statusCode, 502);
  assert.equal(res.body.status, 'error');
});
