import { constants, copyFileSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const archivoInicial = fileURLToPath(new URL('./datos.json', import.meta.url));
const archivoLocal = fileURLToPath(new URL('./datos.local.json', import.meta.url));

export function createLocalResolvers(archivo = archivoLocal) {
  try {
    copyFileSync(archivoInicial, archivo, constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }

  const leer = () => JSON.parse(readFileSync(archivo, 'utf8'));
  const guardar = (datos) => {
    const temporal = `${archivo}.${process.pid}.tmp`;
    writeFileSync(temporal, `${JSON.stringify(datos, null, 2)}\n`, 'utf8');
    renameSync(temporal, archivo);
  };
  const buscar = (elementos, campo, id) =>
    elementos.find((elemento) => String(elemento[campo]) === String(id));
  const siguienteId = (elementos, campo) =>
    Math.max(0, ...elementos.map((elemento) => elemento[campo])) + 1;
  const validarCategoria = (datos, id) => {
    if (!buscar(datos.categorias, 'id_categoria', id)) {
      throw new Error('Categoría no encontrada');
    }
  };

  return {
    Query: {
      categorias: () => leer().categorias,
      productos: () => leer().productos,
      producto: (_, { id_producto }) =>
        buscar(leer().productos, 'id_producto', id_producto) || null,
    },
    Producto: {
      categoria: (producto) =>
        buscar(leer().categorias, 'id_categoria', producto.id_categoria) || null,
    },
    Mutation: {
      agregarCategoria(_, { nombre }) {
        const datos = leer();
        const categoria = {
          id_categoria: siguienteId(datos.categorias, 'id_categoria'),
          nombre,
          descripcion: null,
        };
        datos.categorias.push(categoria);
        guardar(datos);
        return categoria;
      },
      agregarProducto(_, { nombre, precio, imagen, id_categoria }) {
        const datos = leer();
        validarCategoria(datos, id_categoria);
        const producto = {
          id_producto: siguienteId(datos.productos, 'id_producto'),
          nombre,
          precio,
          imagen: imagen ?? null,
          id_categoria: Number(id_categoria),
        };
        datos.productos.push(producto);
        guardar(datos);
        return producto;
      },
      actualizarProducto(_, { id_producto, ...cambios }) {
        if (Object.keys(cambios).length === 0) {
          throw new Error('No se proporcionaron campos para actualizar');
        }
        const datos = leer();
        const producto = buscar(datos.productos, 'id_producto', id_producto);
        if (!producto) throw new Error('Producto no encontrado');
        if (cambios.id_categoria !== undefined) {
          validarCategoria(datos, cambios.id_categoria);
          cambios.id_categoria = Number(cambios.id_categoria);
        }
        Object.assign(producto, cambios);
        guardar(datos);
        return producto;
      },
      eliminarProducto(_, { id_producto }) {
        const datos = leer();
        const indice = datos.productos.findIndex(
          (producto) => String(producto.id_producto) === String(id_producto)
        );
        if (indice === -1) return false;
        datos.productos.splice(indice, 1);
        guardar(datos);
        return true;
      },
    },
  };
}
