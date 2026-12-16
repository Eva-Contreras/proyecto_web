// En local se usa GraphQL; la página publicada lee el catálogo de ejemplo.
const modoLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const API_URL = `${window.location.origin}/graphql`;

// Variables globales
let productosGlobal = [];
let categoriaActual = 'todo';
let modoAdmin = false;

// Función principal al cargar la página
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('toggleModoBtn').hidden = !modoLocal;
    cargarProductosDesdeBackend();
    configurarEventListeners();
});

// Configurar event listeners
function configurarEventListeners() {
    const categoryButtons = document.querySelectorAll('.btn-category');
    
    categoryButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Actualizar botones activos
            categoryButtons.forEach(btn => btn.classList.remove('active-category'));
            this.classList.add('active-category');
            
            // Cambiar categoría
            categoriaActual = this.dataset.category;
            renderizarProductos();
        });
    });
}

// Cargar productos desde tu backend GraphQL
async function cargarProductosDesdeBackend() {
    try {
        mostrarLoading(true);
        
        if (modoLocal) {
            const query = `
            query {
                productos {
                    id_producto
                    nombre
                    precio
                    imagen
                    categoria {
                        nombre
                    }
                }
            }
        `;
        
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query })
            });
            if (!response.ok) throw new Error(`Error HTTP ${response.status}`);
            const data = await response.json();
            if (data.errors) throw new Error(data.errors[0].message);
            productosGlobal = data.data.productos;
        } else {
            const response = await fetch('../backend/datos.json');
            if (!response.ok) throw new Error(`Error HTTP ${response.status}`);
            const datos = await response.json();
            productosGlobal = datos.productos.map(producto => {
                const categoria = datos.categorias.find(
                    item => String(item.id_categoria) === String(producto.id_categoria)
                );
                if (!categoria) throw new Error(`Categoría no encontrada para ${producto.nombre}`);
                return { ...producto, categoria };
            });
        }
        
        renderizarProductos();
        if (modoLocal) renderizarProductosAdmin();
        
    } catch (error) {
        console.error('Error cargando productos:', error);
        mostrarError('Error al cargar productos: ' + error.message);
    } finally {
        mostrarLoading(false);
    }
}

// Renderizar productos en el menú
function renderizarProductos() {
    const container = document.getElementById('products-container');
    
    let productosFiltrados = productosGlobal;
    
    if (categoriaActual !== 'todo') {
        productosFiltrados = productosGlobal.filter(
            producto => producto.categoria.nombre === categoriaActual
        );
    }
    
    if (productosFiltrados.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="fa-solid fa-utensils fs-1 text-muted mb-3"></i>
                <p class="text-muted">No hay productos en esta categoría</p>
            </div>
        `;
        return;
    }
    
    const html = productosFiltrados.map(producto => `
        <div class="col product-card-col">
            <div class="card h-100">
                <img src="imagenes/${producto.imagen || 'placeholder.jpg'}" 
                     class="card-img-top product-image" 
                     alt="${producto.nombre}"
                     onerror="this.src='https://via.placeholder.com/250x150/FF6B6B/FFFFFF?text=Imagen+No+Disponible'">
                <div class="card-body text-center">
                    <h5 class="card-title">${producto.nombre}</h5>
                    <p class="card-text text-muted small">${producto.categoria.nombre}</p>
                    <p class="price">$${producto.precio}</p>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = html;
    
    // Actualizar título
    const titulos = {
        'todo': 'Todo el Menú',
        'Comidas': 'Platillos y Comida', 
        'Bebidas': 'Bebidas y Refrescos',
        'Complementos': 'Complementos y Extras',
        'Postres': 'Postres y Dulces'
    };
    document.getElementById('content-title').textContent = titulos[categoriaActual] || 'Menú';
}

// Renderizar productos en panel de administración (TABLA)
function renderizarProductosAdmin() {
    const container = document.getElementById('admin-container');
    
    // Ordenar productos por ID
    const productosOrdenados = [...productosGlobal].sort((a, b) => a.id_producto - b.id_producto);
    
    const html = productosOrdenados.map(producto => `
        <tr onclick="abrirModalEditar(${producto.id_producto})" style="cursor: pointer;">
            <td class="fw-bold">${producto.id_producto}</td>
            <td>
                <img src="imagenes/${producto.imagen || 'placeholder.jpg'}" 
                     class="admin-table-img" 
                     alt="${producto.nombre}"
                     onerror="this.src='https://via.placeholder.com/50x50/FF6B6B/FFFFFF?text=Imagen'">
            </td>
            <td>${producto.nombre}</td>
            <td class="fw-bold text-success">$${producto.precio}</td>
            <td><span class="badge bg-secondary">${producto.categoria.nombre}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="event.stopPropagation(); abrirModalEditar(${producto.id_producto})">
                    <i class="fa-solid fa-edit"></i> Editar
                </button>
            </td>
        </tr>
    `).join('');
    
    container.innerHTML = html;
}

// Función para alternar entre menú y administración
function toggleModo() {
    modoAdmin = !modoAdmin;
    const toggleBtn = document.getElementById('toggleModoBtn');
    
    if (modoAdmin) {
        // Cambiar a modo Administrador
        document.getElementById('menu-section').classList.add('d-none');
        document.getElementById('admin-section').classList.remove('d-none');
        document.body.classList.add('admin-mode');
        toggleBtn.innerHTML = '<i class="fa-solid fa-utensils me-2"></i> Menú';
        toggleBtn.classList.remove('btn-warning');
        toggleBtn.classList.add('btn-success');
        
        // Ocultar sidebar
        document.querySelector('.sidebar').style.display = 'none';
        
    } else {
        // Cambiar a modo Menú
        document.getElementById('admin-section').classList.add('d-none');
        document.getElementById('menu-section').classList.remove('d-none');
        document.body.classList.remove('admin-mode');
        toggleBtn.innerHTML = '<i class="fa-solid fa-user-shield me-2"></i> Administrador';
        toggleBtn.classList.remove('btn-success');
        toggleBtn.classList.add('btn-warning');
        
        // Mostrar sidebar
        document.querySelector('.sidebar').style.display = 'flex';
    }
}

// Modal de edición
function abrirModalEditar(idProducto) {
    const producto = productosGlobal.find(p => p.id_producto == idProducto);
    
    if (!producto) return;
    
    document.getElementById('edit-id').value = producto.id_producto;
    document.getElementById('edit-nombre').value = producto.nombre;
    document.getElementById('edit-categoria').value = producto.categoria.nombre;
    document.getElementById('edit-precio').value = producto.precio;
    
    const modal = new bootstrap.Modal(document.getElementById('editarModal'));
    modal.show();
}

// Guardar cambios en el producto
async function guardarCambios() {
    const id = document.getElementById('edit-id').value;
    const nuevoPrecio = parseFloat(document.getElementById('edit-precio').value);
    
    if (!nuevoPrecio || nuevoPrecio < 0) {
        alert('Por favor ingresa un precio válido');
        return;
    }
    
    try {
        const mutation = `
            mutation {
                actualizarProducto(
                    id_producto: ${id}
                    precio: ${nuevoPrecio}
                ) {
                    id_producto
                    nombre
                    precio
                }
            }
        `;
        
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query: mutation })
        });
        
        const data = await response.json();
        
        if (data.errors) {
            throw new Error(data.errors[0].message);
        }
        
        // Cerrar modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('editarModal'));
        modal.hide();
        
        // Recargar productos
        await cargarProductosDesdeBackend();
        
        mostrarExito('✅ Precio actualizado correctamente');
        
    } catch (error) {
        console.error('Error actualizando producto:', error);
        mostrarError('Error al actualizar: ' + error.message);
    }
}

// Utilidades
function mostrarLoading(mostrar) {
    // Implementar spinner de carga si quieres
}

function mostrarError(mensaje) {
    alert('Error: ' + mensaje);
}

function mostrarExito(mensaje) {
    // Podrías implementar notificaciones bonitas aquí
    alert(mensaje);
}