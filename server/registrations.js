'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

// As inscrições ficam armazenadasem /data (contém dados pessoais)
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'registrations.json');

// VALIDACAO

function onlyDigits(value) {
  return String(value).replace(/\D/g, '');
}

function isValidCpf(cpf) {
  if (!/^\d{11}$/.test(cpf)) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  for (const length of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < length; i++) {
      sum += Number(cpf[i]) * (length + 1 - i);
    }
    const digit = ((sum * 10) % 11) % 10;
    if (digit !== Number(cpf[length])) return false;
  }
  return true;
}

function validateRegistration(input) {
  const errors = {};

  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: { form: 'Dados inválidos.' } };
  }

  const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2 || name.length > 100) {
    errors.name = 'Informe seu nome (entre 2 e 100 caracteres).';
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Informe um e-mail válido.';
  }

  const cpf = typeof input.cpf === 'string' ? onlyDigits(input.cpf) : '';
  if (!isValidCpf(cpf)) {
    errors.cpf = 'Informe um CPF válido.';
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { value: { name, email, cpf } };
}

// ARMAZENAMENTO (arquivo JSON)

async function readAll() {
  let content;
  try {
    content = await fs.readFile(DATA_FILE, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }

  // Se o arquivo estiver corrompido o erro sobe
  const list = JSON.parse(content);
  if (!Array.isArray(list)) {
    throw new Error('registrations.json não contém uma lista.');
  }
  return list;
}

async function writeAll(list) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(list, null, 2), 'utf8');
  await fs.rename(tempFile, DATA_FILE);
}

// fila que garante que duas inscrições simultâneas não se sobrescrevam.
let queue = Promise.resolve();

function enqueue(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

// Retorna { ok: true, record } ou { ok: false, field } se CPF/e-mail já existirem.
function addRegistration({ name, email, cpf }) {
  return enqueue(async () => {
    const list = await readAll();

    if (list.some((item) => item.cpf === cpf)) return { ok: false, field: 'cpf' };
    if (list.some((item) => item.email === email)) return { ok: false, field: 'email' };

    const record = {
      id: crypto.randomUUID(),
      name,
      email,
      cpf,
      createdAt: new Date().toISOString(),
    };

    list.push(record);
    await writeAll(list);
    return { ok: true, record };
  });
}

module.exports = { validateRegistration, addRegistration, readAll, isValidCpf };
