import test from 'node:test';
import assert from 'node:assert/strict';
import { demoAdapter, DEMO_USER } from '../src/services/demoMode.js';

test('demo: dashboard retorna dados fictícios sem servidor', async () => {
  const { data } = await demoAdapter({ method: 'get', url: '/dashboard' });
  assert.ok(data.vendasHoje);
  assert.ok(data.relatorioMes);
  assert.ok(Array.isArray(data.pedidosHoje));
});

test('demo: produtos e comandas abertas vêm do estado local', async () => {
  const produtos = await demoAdapter({ method: 'get', url: '/products' });
  assert.ok(produtos.data.length > 0);
  const abertas = await demoAdapter({ method: 'get', url: '/comandas?status=aberta' });
  assert.ok(abertas.data.every((c) => c.status === 'aberta'));
});

test('demo: usuário demo é admin e escrita fica local', async () => {
  assert.equal(DEMO_USER.username, 'demo');
  assert.equal(DEMO_USER.role, 'admin');
  const nova = await demoAdapter({ method: 'post', url: '/comandas', data: JSON.stringify({ mesa: 3 }) });
  assert.equal(nova.status, 201);
  assert.equal(nova.data.status, 'aberta');
});
