// A server that does nothing but answer, to learn how many visitors crowd.mjs itself can be.
import http from 'node:http';
const body = 'x'.repeat(15_000);
http.createServer((q, r) => { q.resume(); r.setHeader('content-type', 'text/html'); r.end(body); }).listen(Number(process.env.PORT), '127.0.0.1');
