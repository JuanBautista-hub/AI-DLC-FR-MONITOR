'use strict';
// Utilidades HTTP: respuesta, cuerpo de problema RFC 9457, lectura de cuerpo y
// comprobaciones de origen.
const { config } = require('../config');

const PROBLEM_TYPE = 'application/problem+json; charset=utf-8';

// Catálogo de problemas de la API nueva/reconciliada (RFC 9457). Los detalles
// son para la persona: nunca rutas absolutas ni stack traces.
const PROBLEMS = {
  origin: {
    type: '/problems/origin-not-allowed',
    title: 'Origen no permitido',
    detail: 'La petición no procede del mismo origen que el visor.',
  },
  invalidRequest: {
    type: '/problems/invalid-request',
    title: 'Solicitud no válida',
    detail: 'La ruta o el parámetro indicado no es válido para este recurso.',
  },
  internal: {
    type: '/problems/internal-error',
    title: 'Error interno',
    detail: 'No se pudo completar la operación.',
  },
};

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

// Cuerpo de problema RFC 9457: `type`, `title` y `status` son obligatorios;
// `detail` e `instance` solo si los hay.
function problemBody(status, problem) {
  const source = problem && typeof problem === 'object' ? problem : {};
  const body = {
    type: String(source.type || 'about:blank'),
    title: String(source.title || 'Error'),
    status,
  };
  const detail = String(source.detail || '').trim();
  if (detail) body.detail = detail;
  const instance = String(source.instance || '').trim();
  if (instance) body.instance = instance;
  return body;
}

// Respuesta de error de la API nueva/reconciliada en formato RFC 9457.
function sendProblem(res, status, problem) {
  return send(res, status, problemBody(status, problem), PROBLEM_TYPE);
}

// Responde a un fallo inesperado de la API con un problema RFC 9457 genérico.
// El mensaje interno de la excepción se escribe en el log del servidor y NUNCA
// se envía al cliente: el cuerpo solo lleva el detalle genérico del catálogo.
function sendFailure(res, status, failure, context) {
  const message = String((failure && failure.message) || failure || 'fallo desconocido');
  console.error(`[api] ${context || 'fallo no controlado'}:`, message);
  return sendProblem(res, status, PROBLEMS.internal);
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

module.exports = { send, sendProblem, sendFailure, problemBody, PROBLEMS, readBody, hostAllowed, sameOrigin, trustedLocal };
