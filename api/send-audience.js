const crypto = require('node:crypto');

const SECRETARIAT_EMAIL = 'secretariat@eleruwa.com.ng';
const MEDIA_EMAIL = 'media@eleruwa.com.ng';
const MAX_BODY_BYTES = 8192;
const MAX_LENGTHS = {
  fullName: 120,
  email: 254,
  phone: 40,
  inquiryType: 100,
  organization: 160,
  message: 3000,
};
const INQUIRY_TYPES = new Set([
  'Royal Audience / Courtesy Visit',
  'Diaspora & Community Development',
  'Agricultural / Industrial Investment',
  'Traditional Council / Customary Inquiry',
  'Media Accreditation / Research',
  'General Correspondence',
]);

function respond(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

function parseBody(body) {
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    return Object.fromEntries(new URLSearchParams(body.toString()));
  }
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body;
  }
  return {};
}

function text(value, singleLine = false) {
  const cleaned = String(value ?? '').replace(/\0/g, '').trim();
  return singleLine ? cleaned.replace(/[\r\n\t]+/g, ' ') : cleaned;
}

async function sendEmail({ apiKey, from, to, cc, replyTo, subject, text: message }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      ...(cc ? { cc: [cc] } : {}),
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject,
      text: message,
    }),
  });
  return response;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { status: 'error', message: 'Method not allowed.' });
  }

  const bodyLength = Number(req.headers['content-length'] || 0);
  if (bodyLength > MAX_BODY_BYTES) {
    return respond(res, 413, { status: 'error', message: 'The request is too large.' });
  }

  const body = parseBody(req.body);
  if (Buffer.byteLength(JSON.stringify(body)) > MAX_BODY_BYTES) {
    return respond(res, 413, { status: 'error', message: 'The request is too large.' });
  }

  if (text(body.website_url)) {
    return respond(res, 200, { status: 'success', message: 'Correspondence logged.' });
  }

  const fullName = text(body.fullName, true);
  const email = text(body.email, true);
  const phone = text(body.phone, true);
  const inquiryType = text(body.inquiryType, true);
  const organization = text(body.organization, true) || 'Not Specified';
  const message = text(body.message);
  const fields = { fullName, email, phone, inquiryType, organization, message };

  if (Object.entries(MAX_LENGTHS).some(([field, max]) => fields[field].length > max)) {
    return respond(res, 422, {
      status: 'error',
      message: 'One or more fields exceed the permitted length.',
    });
  }

  if (
    !fullName ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !phone ||
    !INQUIRY_TYPES.has(inquiryType) ||
    !message
  ) {
    return respond(res, 422, {
      status: 'error',
      message: 'Please complete all required fields with a valid email address.',
    });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.PALACE_EMAIL_FROM;
  if (!apiKey || !from) {
    console.error('Vercel audience form is missing RESEND_API_KEY or PALACE_EMAIL_FROM.');
    return respond(res, 503, {
      status: 'error',
      message: 'The Palace registry is temporarily unavailable. Please email secretariat@eleruwa.com.ng.',
    });
  }

  const reference = `AFIN-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').slice(0, 5).toUpperCase()}`;
  const receivedAt = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  }).format(new Date());
  const emailBody = [
    'PALACE OF THE ELERUWA OF ERUWALAND',
    'OFFICE OF THE PALACE SECRETARIAT (www.eleruwa.com.ng)',
    '============================================================',
    `REGISTRY REFERENCE: ${reference}`,
    `DATE RECEIVED:      ${receivedAt} (WAT)`,
    `CATEGORY:           ${inquiryType}`,
    '',
    'SENDER DETAILS',
    '------------------------------------------------------------',
    `Full Name & Title:  ${fullName}`,
    `Email Address:      ${email}`,
    `Telephone/WhatsApp: ${phone}`,
    `Quarter/Org:        ${organization}`,
    '',
    'CORRESPONDENCE / REQUEST SUMMARY',
    '------------------------------------------------------------',
    message,
    '',
    'Transmitted via the Official Royal Portal (www.eleruwa.com.ng).',
  ].join('\n');

  try {
    const delivery = await sendEmail({
      apiKey,
      from,
      to: process.env.PALACE_EMAIL_TO || SECRETARIAT_EMAIL,
      cc: process.env.PALACE_EMAIL_CC || MEDIA_EMAIL,
      replyTo: email,
      subject: `[Palace Registry ${reference}] ${inquiryType} — ${fullName}`,
      text: emailBody,
    });

    if (!delivery.ok) {
      console.error(`Resend failed to deliver Palace correspondence (HTTP ${delivery.status}).`);
      return respond(res, 502, {
        status: 'error',
        message: 'The mail service could not dispatch your request. Please email secretariat@eleruwa.com.ng directly.',
      });
    }

    const acknowledgement = await sendEmail({
      apiKey,
      from,
      to: email,
      replyTo: process.env.PALACE_EMAIL_TO || SECRETARIAT_EMAIL,
      subject: `Palace Secretariat Acknowledgment [${reference}]`,
      text: [
        `Dear ${fullName},`,
        '',
        'Your correspondence to the Palace of the Eleruwa of Eruwaland has been received by the Palace Secretariat.',
        '',
        `Registry Reference: ${reference}`,
        `Subject: ${inquiryType}`,
        `Date Logged: ${receivedAt} (WAT)`,
        '',
        'Please quote your Registry Reference in any follow-up communication.',
        '',
        'Office of the Palace Secretary',
        'Afin Eleruwa, Oke-Oba, Eruwa, Oyo State',
        'https://www.eleruwa.com.ng',
      ].join('\n'),
    });

    if (!acknowledgement.ok) {
      console.error(`Resend failed to send visitor confirmation for reference ${reference} (HTTP ${acknowledgement.status}).`);
    }

    return respond(res, 200, {
      status: 'success',
      reference,
      message: acknowledgement.ok
        ? `Your correspondence has been logged with Reference ${reference}. A confirmation receipt has been sent to ${email}.`
        : `Your correspondence has been logged with Reference ${reference}. The Palace Secretariat received it, but the confirmation email could not be sent.`,
    });
  } catch (error) {
    console.error('Unexpected error while sending Palace correspondence:', error);
    return respond(res, 502, {
      status: 'error',
      message: 'The mail service could not dispatch your request. Please email secretariat@eleruwa.com.ng directly.',
    });
  }
};
