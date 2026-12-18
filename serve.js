// Tiny static server: hosts the game on your PC so phones on the same Wi-Fi can open it.
// Usage: node serve.js [port]   (default 8080)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, 'web'), port = +process.argv[2] || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(root, p));
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(port, '0.0.0.0', () => {
  console.log('\n  Mega Pointer is running!\n');
  console.log('  On this PC:      http://localhost:' + port);
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list) if (i.family === 'IPv4' && !i.internal) console.log('  On your phone:   http://' + i.address + ':' + port + '   (same Wi-Fi)');
  console.log('\n  Press Ctrl+C to stop.\n');
});
