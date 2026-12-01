'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream');

const { validateRegistration, addRegistration, readAll } = require('./registrations');
const { isAdminEnabled, getAdminPassword, authenticate, buildCsv } = require('./admin');
const { listMusics, listGallery } = require('./media');

// CONFIG

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

const ROOT = path.resolve(__dirname, '..');

// Página aberta ao acessar "/"
const DEFAULT_PAGE = '/src/html/home_page.html';

const PUBLIC_DIRS = new Set(['src', 'assets']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.mpeg': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
};

// FUNÇÕES AUXILIARES

function sendText(res, status, message) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(message);
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

// ARQUIVOS ESTATICOS

// Retorna null se for invalido, tentar sair da raiz (../) ou não estiver em uma pasta pública.
function resolveStaticPath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (decoded.includes('\0')) return null;

  const filePath = path.join(ROOT, decoded);

  // Proteção contra path traversal
  if (!filePath.startsWith(ROOT + path.sep)) return null;

  const firstSegment = path.relative(ROOT, filePath).split(path.sep)[0];
  if (!PUBLIC_DIRS.has(firstSegment)) return null;

  return filePath;
}

// Retorna { start, end } ou null quando o intervalo é inválido.
function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;

  const [, rawStart, rawEnd] = match;
  let start;
  let end;

  if (rawStart === '' && rawEnd === '') return null;

  if (rawStart === '') {
    const suffix = Number(rawEnd);
    if (suffix === 0) return null;
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === '' ? size - 1 : Math.min(Number(rawEnd), size - 1);
  }

  if (start > end || start >= size) return null;
  return { start, end };
}

function serveFile(req, res, filePath) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      sendText(res, 404, 'Arquivo não encontrado.');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const total = stats.size;

    const headers = {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    };

    const rangeHeader = req.headers.range;

    // Requisição parcial (necessária para avançar/voltar no <audio>)
    if (rangeHeader) {
      const range = parseRange(rangeHeader, total);

      if (!range) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }

      const { start, end } = range;
      res.writeHead(206, {
        ...headers,
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Content-Length': end - start + 1,
      });

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      pipeline(fs.createReadStream(filePath, { start, end }), res, () => {});
      return;
    }

    // Requisição completa
    res.writeHead(200, { ...headers, 'Content-Length': total });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    pipeline(fs.createReadStream(filePath), res, () => {});
  });
}

// API

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Limite do corpo da requisição
const MAX_BODY_BYTES = 10 * 1024;

//Lê o corpo da requisição como JSON, com limite de tamanho.
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
      reject(new HttpError(415, 'Envie os dados como application/json.'));
      return;
    }

    const chunks = [];
    let size = 0;
    let tooLarge = false;

    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        reject(new HttpError(413, 'Requisição grande demais.'));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (tooLarge) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new HttpError(400, 'JSON inválido.'));
      }
    });

    req.on('error', reject);
  });
}

// POST /api/register
async function handleRegister(req, res) {
  const body = await readJsonBody(req);

  const { errors, value } = validateRegistration(body);
  if (errors) {
    sendJson(res, 400, { error: 'Dados inválidos.', errors });
    return;
  }

  const result = await addRegistration(value);
  if (!result.ok) {
    const message = result.field === 'cpf' ? 'Este CPF já está inscrito.' : 'Este e-mail já está inscrito.';
    sendJson(res, 409, { error: message, errors: { [result.field]: message } });
    return;
  }

  // Nunca devolvemos o CPF na resposta
  sendJson(res, 201, { message: 'Inscrição realizada com sucesso!', id: result.record.id });
}

// GET /api/admin/registrations/export  (protegida por senha)
async function handleExport(req, res) {
  if (!isAdminEnabled()) {
    sendJson(res, 503, {
      error: 'Exportação desabilitada: defina ADMIN_PASSWORD no arquivo .env e reinicie o servidor.',
    });
    return;
  }

  const auth = authenticate(req);
  if (!auth.ok) {
    if (auth.status === 429) {
      res.setHeader('Retry-After', String(auth.retryAfter));
      sendJson(res, 429, { error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' });
      return;
    }
    // pop-up de autenticação do navegador
    res.setHeader('WWW-Authenticate', 'Basic realm="Administracao", charset="UTF-8"');
    sendJson(res, 401, { error: 'Autenticação necessária.' });
    return;
  }

  const csv = buildCsv(await readAll());
  const today = new Date().toISOString().slice(0, 10);

  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="inscricoes-${today}.csv"`,
    'Content-Length': Buffer.byteLength(csv),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(csv);
}

async function handleApi(req, res, pathname) {
  try {
    if (pathname === '/api/register') {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        sendJson(res, 405, { error: 'Método não permitido.' });
        return;
      }
      await handleRegister(req, res);
      return;
    }

    if (pathname === '/api/musics') {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        sendJson(res, 405, { error: 'Método não permitido.' });
        return;
      }
      sendJson(res, 200, { musics: await listMusics() });
      return;
    }

    if (pathname === '/api/gallery') {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        sendJson(res, 405, { error: 'Método não permitido.' });
        return;
      }
      sendJson(res, 200, { photos: await listGallery() });
      return;
    }

    if (pathname === '/api/admin/registrations/export') {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        sendJson(res, 405, { error: 'Método não permitido.' });
        return;
      }
      await handleExport(req, res);
      return;
    }

    sendJson(res, 404, { error: 'Rota da API não encontrada.' });
  } catch (err) {
    if (err instanceof HttpError) {
      sendJson(res, err.status, { error: err.message });
      return;
    }
    // Registrando só a mensagem, sem dados da requisição (evita vazar CPF nos logs)
    console.error('Erro na API:', err.message);
    sendJson(res, 500, { error: 'Erro interno do servidor.' });
  }
}

// SERVIDOR

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (pathname.startsWith('/api/')) {
    handleApi(req, res, pathname);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendText(res, 405, 'Método não permitido.');
    return;
  }

  if (pathname === '/' || pathname === '/index.html') {
    res.writeHead(302, { Location: DEFAULT_PAGE });
    res.end();
    return;
  }

  const filePath = resolveStaticPath(pathname);
  if (!filePath) {
    sendText(res, 404, 'Arquivo não encontrado.');
    return;
  }

  serveFile(req, res, filePath);
});

server.listen(PORT, HOST, () => {
  console.log(`Servidor rodando em http://${HOST}:${PORT}`);
  console.log(`Página inicial: http://${HOST}:${PORT}${DEFAULT_PAGE}`);

  if (!isAdminEnabled()) {
    console.log('Exportação de inscrições DESABILITADA (defina ADMIN_PASSWORD no arquivo .env).');
  } else {
    console.log(`Exportação de inscrições: http://${HOST}:${PORT}/api/admin/registrations/export`);
    if (getAdminPassword().length < 8) {
      console.warn('Atenção: a ADMIN_PASSWORD tem menos de 8 caracteres. Use uma senha mais forte.');
    }
  }
});
