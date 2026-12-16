import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const codigo = readFileSync(new URL('../../frontend/app.js', import.meta.url), 'utf8');
const catalogo = JSON.parse(readFileSync(new URL('../datos.json', import.meta.url), 'utf8'));

function cargarPagina(hostname, responder) {
  const elementos = new Map();
  for (const id of ['toggleModoBtn', 'products-container', 'admin-container', 'content-title']) {
    elementos.set(id, { hidden: true, innerHTML: '', textContent: '' });
  }
  let iniciar;
  const contexto = createContext({
    window: { location: { hostname, origin: `http://${hostname}:4000` } },
    document: {
      addEventListener: (_, callback) => { iniciar = callback; },
      getElementById: (id) => elementos.get(id),
      querySelectorAll: () => [],
    },
    fetch: responder,
    alert: (mensaje) => { throw new Error(mensaje); },
    console,
  });
  runInContext(codigo, contexto);
  return { contexto, elementos, iniciar };
}

test('la página publicada carga el JSON y oculta administración', async () => {
  const pagina = cargarPagina('ejemplo.github.io', async (url) => {
    assert.equal(url, '../backend/datos.json');
    return { ok: true, json: async () => catalogo };
  });
  pagina.iniciar();
  await runInContext('cargarProductosDesdeBackend()', pagina.contexto);
  assert.equal(pagina.elementos.get('toggleModoBtn').hidden, true);
  assert.match(pagina.elementos.get('products-container').innerHTML, /Hot dog clásico/);
  runInContext("categoriaActual = 'Bebidas'; renderizarProductos()", pagina.contexto);
  assert.match(pagina.elementos.get('products-container').innerHTML, /Agua mineral/);
  assert.doesNotMatch(pagina.elementos.get('products-container').innerHTML, /Hot dog clásico/);
});

test('la página local consulta GraphQL y muestra administración', async () => {
  const pagina = cargarPagina('127.0.0.1', async (url, opciones) => {
    assert.equal(url, 'http://127.0.0.1:4000/graphql');
    assert.equal(opciones.method, 'POST');
    return { ok: true, json: async () => ({
      data: { productos: [{ ...catalogo.productos[0], categoria: catalogo.categorias[0] }] },
    }) };
  });
  pagina.iniciar();
  await runInContext('cargarProductosDesdeBackend()', pagina.contexto);
  assert.equal(pagina.elementos.get('toggleModoBtn').hidden, false);
  assert.match(pagina.elementos.get('admin-container').innerHTML, /Hot dog clásico/);
});
