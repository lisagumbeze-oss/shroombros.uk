import assert from 'node:assert/strict';
import {
  sanitizeCustomMessageHtml,
  validateAttachmentMagicBytes,
  validateHttpsUrl,
} from '../src/server/repositories/orderUpdatesRepository.ts';

// 1. XSS & HTML allowlist sanitization tests
const xssInput =
  '<p>Hello <strong>customer</strong>!</p><script>alert(1)</script><img src=x onerror=alert(2)><a href="javascript:alert(3)">bad</a><a href="https://shroombros.uk/shop">good</a>';
const sanitized = sanitizeCustomMessageHtml(xssInput);
assert.ok(!sanitized.includes('<script'), 'Script tags must be stripped');
assert.ok(!sanitized.includes('onerror'), 'Inline event handlers must be stripped');
assert.ok(!sanitized.includes('javascript:'), 'javascript: URIs must be stripped');
assert.ok(sanitized.includes('<strong>customer</strong>'), 'Allowed strong tag must remain');
assert.ok(sanitized.includes('href="https://shroombros.uk/shop"'), 'Valid HTTPS link must remain');

// 2. HTTPS URL validation tests
assert.equal(validateHttpsUrl('https://www.royalmail.com/track'), 'https://www.royalmail.com/track');
assert.equal(validateHttpsUrl('http://insecure.example.com'), null, 'HTTP URL must be rejected');
assert.equal(validateHttpsUrl('javascript:alert(1)'), null, 'javascript: URL must be rejected');

// 3. Attachment magic-byte tests (real PDF vs renamed HTML disguised as .pdf)
const validPdf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj', 'ascii');
const pdfCheck = validateAttachmentMagicBytes(validPdf, 'receipt.pdf');
assert.equal(pdfCheck.valid, true, 'Real PDF must pass magic-byte check');
assert.equal(pdfCheck.detectedType, 'application/pdf');

const fakePdf = Buffer.from('<html><script>alert(1)</script></html>', 'utf8');
const fakeCheck = validateAttachmentMagicBytes(fakePdf, 'malware.pdf');
assert.equal(fakeCheck.valid, false, 'HTML disguised as .pdf must be rejected');

const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
assert.equal(validateAttachmentMagicBytes(validPng, 'proof.png').valid, true, 'Real PNG must pass');

const oversized = Buffer.alloc(5 * 1024 * 1024 + 10);
oversized.write('%PDF-');
assert.equal(validateAttachmentMagicBytes(oversized, 'huge.pdf').valid, false, 'Oversized >5MB file must fail');

console.log('ALL ADMIN ORDER UPDATE SECURITY, SANITIZATION & ATTACHMENT TESTS PASSED!');
