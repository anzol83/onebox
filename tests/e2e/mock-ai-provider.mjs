// Minimal OpenAI-compatible mock used ONLY by the end-to-end tests. It does not do any
// language processing: it echoes which instruction it received so tests can verify that
// the UI → API → provider chain passes the selected style/tone/length through correctly.
import http from 'node:http';

const port = Number(process.argv[2] || 9876);
http
  .createServer((req, res) => {
    if (req.url === '/health') return res.end('ok');
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const j = JSON.parse(body || '{}');
      if (req.headers.authorization !== 'Bearer test-key-not-real') {
        res.statusCode = 401;
        return res.end('{"error":"invalid key"}');
      }
      const system = j.messages?.[0]?.content ?? '';
      const text = (j.messages?.[1]?.content ?? '').replace(/<\/?text>/g, '').trim();
      let content;
      if (text.includes('[slow]')) return setTimeout(() => res.end('{}'), 70_000);
      if (text.includes('[fail]')) {
        res.statusCode = 500;
        return res.end('{"error":"internal provider detail"}');
      }
      if (system.includes('grammar')) {
        content = JSON.stringify({
          corrected: text.replace(/\bteh\b/g, 'the'),
          corrections: text.includes('teh') ? [{ original: 'teh', suggestion: 'the', explanation: 'Spelling mistake.' }] : [],
        });
      } else {
        content = `MOCK-RESULT instruction="${system.slice(0, 160)}" input="${text}"`;
      }
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ choices: [{ message: { content }, finish_reason: 'stop' }] }));
    });
  })
  .listen(port, '127.0.0.1', () => console.log(`mock AI provider on ${port}`));
