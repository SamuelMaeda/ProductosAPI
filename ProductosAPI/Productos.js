// Productos.js - Lógica completa para la gestión de productos
class ProductosManager {
    constructor() {
        // PUERTO ACTUALIZADO A 7017
        this.API_PORT = 7017;
        this.API_URL = `https://localhost:${this.API_PORT}/api/Productos`;
        this.currentProductId = null;
        this.isApiConnected = false;
        
        console.log('🎯 ProductosManager iniciado en puerto:', this.API_PORT);
        console.log('🔗 URL del API:', this.API_URL);
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.testApiConnection();
        
        if (this.isApiConnected) {
            await this.loadProducts();
        }
    }

    async testApiConnection() {
        try {
            console.log('🔄 Probando conexión con el API...');
            
            const response = await fetch(this.API_URL, {
                method: 'GET',
                mode: 'cors',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                }
            });
            
            console.log('📡 Estado de la respuesta:', response.status);
            
            if (response.ok) {
                this.isApiConnected = true;
                this.showNotification('✅ Conexión exitosa con el API', 'success');
                console.log('🎉 API conectada correctamente');
                return true;
            } else {
                this.showApiError(`Error HTTP: ${response.status} - ${response.statusText}`);
                return false;
            }
            
        } catch (error) {
            console.error('💥 Error de conexión:', error);
            this.showApiError(`
                ❌ No se puede conectar al servidor. Verifica:
                • Que el API esté ejecutándose en Visual Studio
                • Que el puerto ${this.API_PORT} sea el correcto
                • Que la URL sea: ${this.API_URL}
            `);
            return false;
        }
    }

    showApiError(message) {
        this.isApiConnected = false;
        
        const tbody = document.getElementById('tbodyProductos');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        <div style="padding: 30px; background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 10px;">
                            <h3 style="color: #856404; margin-bottom: 20px;">⚠️ Problema de Conexión</h3>
                            <div style="text-align: left; max-width: 700px; margin: 0 auto;">
                                <p><strong>URL intentada:</strong> ${this.API_URL}</p>
                                <p><strong>Error:</strong> ${message}</p>
                                
                                <h4 style="color: #856404; margin-top: 20px;">🔧 Pasos para solucionar:</h4>
                                <ol>
                                    <li>Abre el proyecto del API en Visual Studio</li>
                                    <li>Ejecuta el proyecto (F5)</li>
                                    <li>Verifica que Swagger se abra en: https://localhost:7017</li>
                                    <li>Si el puerto es diferente, actualiza API_PORT en Productos.js</li>
                                </ol>
                            </div>
                            
                            <button onclick="location.reload()" class="btn btn-primary" style="margin-top: 20px;">
                                🔄 Reintentar Conexión
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }
    }

    bindEvents() {
        // Form submit
        document.getElementById('formProducto').addEventListener('submit', (e) => this.saveProduct(e));
        
        // Cancel button
        document.getElementById('btnCancelar').addEventListener('click', () => this.cancelEdit());
        
        // Search functionality
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.searchProducts(e.target.value));
        }
    }

    showNotification(message, type = 'success') {
        // Eliminar notificaciones existentes
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notif => notif.remove());

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 4000);
    }

    setLoading(loading) {
        const buttons = document.querySelectorAll('button');
        const inputs = document.querySelectorAll('input, textarea, select');
        
        buttons.forEach(btn => {
            btn.disabled = loading;
        });
        
        inputs.forEach(input => {
            input.disabled = loading;
        });
        
        if (loading) {
            document.body.classList.add('loading');
        } else {
            document.body.classList.remove('loading');
        }
    }

    validateProduct(producto) {
        if (!producto.nombre || !producto.nombre.trim()) {
            this.showNotification('El nombre del producto es requerido', 'error');
            return false;
        }
        
        if (!producto.precio || producto.precio <= 0) {
            this.showNotification('El precio debe ser mayor a 0', 'error');
            return false;
        }
        
        if (!producto.stock || producto.stock < 0) {
            this.showNotification('El stock no puede ser negativo', 'error');
            return false;
        }
        
        if (!producto.categoria || !producto.categoria.trim()) {
            this.showNotification('La categoría es requerida', 'error');
            return false;
        }
        
        return true;
    }

    async apiRequest(url, options = {}) {
        if (!this.isApiConnected) {
            this.showNotification('El API no está conectado. Ejecuta Visual Studio primero.', 'error');
            throw new Error('API no conectada');
        }

        try {
            const response = await fetch(url, {
                mode: 'cors',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    ...options.headers
                },
                ...options
            });

            if (!response.ok) {
                throw new Error(`Error ${response.status}: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Error en la solicitud API:', error);
            this.showNotification(`Error: ${error.message}`, 'error');
            throw error;
        }
    }

    async loadProducts() {
        if (!this.isApiConnected) return;

        try {
            this.setLoading(true);
            const productos = await this.apiRequest(this.API_URL);
            this.displayProducts(productos);
        } catch (error) {
            console.error('Error cargando productos:', error);
        } finally {
            this.setLoading(false);
        }
    }

    displayProducts(productos) {
        const tbody = document.getElementById('tbodyProductos');
        if (!tbody) return;

        if (!productos || productos.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        No se encontraron productos
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = '';
        productos.forEach(producto => {
            const tr = document.createElement('tr');
            tr.className = 'fade-in';
            tr.innerHTML = this.getProductRowHTML(producto);
            tbody.appendChild(tr);
        });
    }

    getProductRowHTML(producto) {
        const stockStatus = producto.stock === 0 ? 'badge-danger' : 
                           producto.stock < 10 ? 'badge-warning' : 'badge-success';
        
        return `
            <td>${producto.id}</td>
            <td>
                <strong>${this.escapeHtml(producto.nombre)}</strong>
                <br><small class="text-muted">${this.escapeHtml(producto.categoria)}</small>
            </td>
            <td>${this.escapeHtml(producto.descripcion)}</td>
            <td>
                <strong class="text-success">$${producto.precio.toFixed(2)}</strong>
            </td>
            <td>
                <span class="badge ${stockStatus}">${producto.stock} unidades</span>
            </td>
            <td>${new Date(producto.fechaCreacion).toLocaleDateString()}</td>
            <td class="actions">
                <button class="btn btn-success" onclick="productosManager.editProduct(${producto.id})">
                    ✏️ Editar
                </button>
                <button class="btn btn-danger" onclick="productosManager.deleteProduct(${producto.id})">
                    🗑️ Eliminar
                </button>
            </td>
        `;
    }

    async saveProduct(e) {
        e.preventDefault();

        if (!this.isApiConnected) {
            this.showNotification('🔌 Primero ejecuta el API en Visual Studio', 'error');
            return;
        }

        const producto = {
            id: this.currentProductId || 0,
            nombre: document.getElementById('nombre').value,
            descripcion: document.getElementById('descripcion').value,
            precio: parseFloat(document.getElementById('precio').value),
            stock: parseInt(document.getElementById('stock').value),
            categoria: document.getElementById('categoria').value
        };

        if (!this.validateProduct(producto)) return;

        try {
            this.setLoading(true);
            
            if (this.currentProductId) {
                await this.apiRequest(`${this.API_URL}/${this.currentProductId}`, {
                    method: 'PUT',
                    body: JSON.stringify(producto)
                });
                this.showNotification('✅ Producto actualizado correctamente');
            } else {
                await this.apiRequest(this.API_URL, {
                    method: 'POST',
                    body: JSON.stringify(producto)
                });
                this.showNotification('✅ Producto creado correctamente');
            }

            this.resetForm();
            await this.loadProducts();
        } catch (error) {
            console.error('Error guardando producto:', error);
        } finally {
            this.setLoading(false);
        }
    }

    async editProduct(id) {
        if (!this.isApiConnected) return;
        
        try {
            const producto = await this.apiRequest(`${this.API_URL}/${id}`);
            
            document.getElementById('productId').value = producto.id;
            document.getElementById('nombre').value = producto.nombre;
            document.getElementById('descripcion').value = producto.descripcion;
            document.getElementById('precio').value = producto.precio;
            document.getElementById('stock').value = producto.stock;
            document.getElementById('categoria').value = producto.categoria;

            this.currentProductId = producto.id;
            document.getElementById('formTitle').textContent = 'Editar Producto';
            document.getElementById('btnCancelar').classList.remove('hidden');
        } catch (error) {
            console.error('Error editando producto:', error);
        }
    }

    async deleteProduct(id) {
        if (!this.isApiConnected) return;
        
        if (!confirm('¿Está seguro de que desea eliminar este producto?')) {
            return;
        }

        try {
            await this.apiRequest(`${this.API_URL}/${id}`, {
                method: 'DELETE'
            });
            
            this.showNotification('✅ Producto eliminado correctamente');
            await this.loadProducts();
        } catch (error) {
            console.error('Error eliminando producto:', error);
        }
    }

    cancelEdit() {
        this.resetForm();
    }

    resetForm() {
        document.getElementById('formProducto').reset();
        document.getElementById('productId').value = '';
        this.currentProductId = null;
        document.getElementById('formTitle').textContent = 'Agregar Producto';
        document.getElementById('btnCancelar').classList.add('hidden');
    }

    async searchProducts(query) {
        if (!this.isApiConnected) return;
        
        try {
            const productos = await this.apiRequest(this.API_URL);
            const filtered = productos.filter(producto =>
                producto.nombre.toLowerCase().includes(query.toLowerCase()) ||
                producto.descripcion.toLowerCase().includes(query.toLowerCase()) ||
                producto.categoria.toLowerCase().includes(query.toLowerCase())
            );
            this.displayProducts(filtered);
        } catch (error) {
            console.error('Error buscando productos:', error);
        }
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.productosManager = new ProductosManager();
});