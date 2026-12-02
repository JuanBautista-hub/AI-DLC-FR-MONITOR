'use strict';
// Utilidades HTTP: respuesta, lectura de cuerpo y comprobaciones de origen.
const { config } = require('../config');

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('cuerpo muy grande')); req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function hostAllowed(req) {
  const host = req.headers.host || '';
  return host === `localhost:${config.port}` || host === `127.0.0.1:${config.port}`;
}

// Rechaza peticiones de otros orígenes y hosts distintos de localhost (CSRF / DNS rebinding).
function sameOrigin(req) {
  if (!hostAllowed(req)) return false;
  const origin = req.headers.origin;
  return !origin || origin === `http://${req.headers.host}`;
}

// Petición local de un proceso (no navegador): mismo host y sin cabecera Origin.
// La usan los plugins/integraciones locales; los navegadores siempre envían Origin en POST.
function trustedLocal(req) {
  return sameOrigin(req) && !req.headers.origin;
}

module.exports = { send, readBody, hostAllowed, sameOrigin, trustedLocal };
