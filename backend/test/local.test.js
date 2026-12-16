import { ApolloServer } from 'apollo-server-express';
import { mkdtempSync, readFileSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import typeDefs from '../schema.js';
import { createLocalResolvers } from '../resolvers-local.js';

test('el catálogo local permite consultar, modificar y conservar los datos', async () => {
  const directorio = mkdtempSync(join(tmpdir(), 'menu-local-'));
  const archivo = join(directorio, 'datos.json');
  const server = new ApolloServer({ typeDefs, resolvers: createLocalResolvers(archivo) });

  try {
    const consulta = await server.executeOperation({
      query: '{ productos { id_producto nombre categoria { nombre } } }',
    });
    assert.equal(consulta.errors, undefined);
    assert.ok(consulta.data.productos.length > 0);
    assert.ok(consulta.data.productos.every((producto) => producto.categoria?.nombre));

    const agregar = await server.executeOperation({
      query: 'mutation { agregarProducto(nombre: "Prueba", precio: 42, id_categoria: "1") { id_producto categoria { nombre } } }',
    });
    assert.equal(agregar.errors, undefined);
    const id = agregar.data.agregarProducto.id_producto;
    assert.equal(agregar.data.agregarProducto.categoria.nombre, 'Comidas');

    const editar = await server.executeOperation({
      query: 'mutation ($id: ID!) { actualizarProducto(id_producto: $id, precio: 55) { precio } }',
      variables: { id },
    });
    assert.equal(editar.errors, undefined);
    assert.equal(editar.data.actualizarProducto.precio, 55);
    assert.equal(createLocalResolvers(archivo).Query.producto(null, { id_producto: id }).precio, 55);
    assert.equal(JSON.parse(readFileSync(archivo, 'utf8')).productos.find((p) => String(p.id_producto) === id).precio, 55);

    const categoriaInvalida = await server.executeOperation({
      query: 'mutation { agregarProducto(nombre: "Inválido", precio: 1, id_categoria: "9999") { id_producto } }',
    });
    assert.match(categoriaInvalida.errors[0].message, /Categoría no encontrada/);

    const eliminar = await server.executeOperation({
      query: 'mutation ($id: ID!) { eliminarProducto(id_producto: $id) }',
      variables: { id },
    });
    assert.equal(eliminar.data.eliminarProducto, true);
    const eliminarDeNuevo = await server.executeOperation({
      query: 'mutation ($id: ID!) { eliminarProducto(id_producto: $id) }',
      variables: { id },
    });
    assert.equal(eliminarDeNuevo.data.eliminarProducto, false);
  } finally {
    await server.stop();
    rmSync(archivo, { force: true });
    rmdirSync(directorio);
  }
});
