'use strict';

const crypto = require('node:crypto');

// AUTENTICAÇÃO DO ADMINISTRADOR

// A senha vem de fora do código (variável de ambiente ADMIN_PASSWORD)
function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || '';
}

function isAdminEnabled() {
  return getAdminPassword().length > 0;
}

// Limite de tentativas erradas por IP
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map();

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest();
}

// Comparação em tempo constante
function safeEqual(a, b) {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

/**
 * O usuário pode ser qualquer um; só a senha é verificada.
 * Retorna { ok: true } ou { ok: false, status: 401 | 429, retryAfter? }.
*/
function authenticate(req) {
  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();

  let entry = failures.get(ip);
  if (entry && now - entry.firstAt > WINDOW_MS) {
    failures.delete(ip);
    entry = undefined;
  }

  if (entry && entry.count >= MAX_FAILURES) {
    return { ok: false, status: 429, retryAfter: Math.ceil((entry.firstAt + WINDOW_MS - now) / 1000) };
  }

  const match = /^Basic\s+(.+)$/i.exec(req.headers.authorization || '');
  if (!match) {
    
    return { ok: false, status: 401 };
  }

  const decoded = Buffer.from(match[1], 'base64').toString('utf8');
  const separator = decoded.indexOf(':');
  const password = separator === -1 ? '' : decoded.slice(separator + 1);

  if (safeEqual(password, getAdminPassword())) {
    failures.delete(ip);
    return { ok: true };
  }

  failures.set(ip, { count: (entry ? entry.count : 0) + 1, firstAt: entry ? entry.firstAt : now });
  return { ok: false, status: 401 };
}

// ARQUIVO CSV

// Horário de Brasília
const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return dateFormatter.format(date).replace(', ', ' ');
}

function formatCpf(cpf) {
  const digits = String(cpf);
  if (!/^\d{11}$/.test(digits)) return digits;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function csvField(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

// Gera o CSV das inscrições

function buildCsv(registrations) {
  const header = ['Nome', 'E-mail', 'CPF', 'Data da inscrição'];

  const rows = registrations.map((item) =>
    [item.name, item.email, formatCpf(item.cpf), formatDate(item.createdAt)].map(csvField).join(';')
  );

  return '\uFEFF' + [header.map(csvField).join(';'), ...rows].join('\r\n') + '\r\n';
}

module.exports = { isAdminEnabled, getAdminPassword, authenticate, buildCsv };