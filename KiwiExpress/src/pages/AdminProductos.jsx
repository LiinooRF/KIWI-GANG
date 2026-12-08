import { useEffect, useState } from 'react'
import { pedirApi } from '../data/auth.js'

import { useAuth } from '../context/AuthContext';
import { esAdmin } from '../js/permisos';

// Formatea un número como pesos chilenos: 3990 -> $3.990
const pesos = (n) => '$' + n.toLocaleString('es-CL')

// Formulario vacío, se usa al crear un producto nuevo
const formVacio = { codigo: '', nombre: '', descripcion: '', precio: '', stock: '', categoria: '' }

function AdminProductos() {
 //Estas constantes se usan para definir si el usuairo puede gestionar el inventario (admin) o no (vendedor)
  const { usuario } = useAuth();
  const puedeGestionar = esAdmin(usuario?.rol);

  // Ahora los productos y las categorías vienen del backend, no del localStorage
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [cargando, setCargando] = useState(true)

  // 'nuevo' cuando se crea uno, el id del producto cuando se edita, o null si el formulario está cerrado
  const [editandoId, setEditandoId] = useState(null)
  const [form, setForm] = useState(formVacio)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Pide la lista de productos al api y actualiza la pantalla
  async function refrescar() {
    try {
      const respuesta = await pedirApi('/productos')
      if (!respuesta.ok) {
        setError('No se pudieron cargar los productos.')
        return
      }
      setProductos(await respuesta.json())
    } catch {
      setError('No se pudo conectar con el servidor.')
    } finally {
      setCargando(false)
    }
  }

  // Al entrar a la página se cargan los productos y las categorías una sola vez
  useEffect(() => {
    refrescar()
    pedirApi('/categorias')
      .then((r) => (r.ok ? r.json() : []))
      .then(setCategorias)
      .catch(() => setCategorias([]))
  }, [])

  function handleNuevo() {
    setError('')
    setMensaje('')
    setEditandoId('nuevo')
    setForm(formVacio)
  }

  function handleEditar(producto) {
    setError('')
    setMensaje('')
    setEditandoId(producto.id)
    // Se cargan en el formulario los valores actuales del producto.
    // En el api la categoría es un objeto, el select guarda solo su id.
    setForm({
      codigo: producto.codigo,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: producto.precio,
      stock: producto.stock,
      categoria: producto.categoria ? String(producto.categoria.id) : ''
    })
  }

  // Un solo handler para todos los campos: usa el atributo "name" del input para saber
  // cuál propiedad de "form" actualizar (propiedad calculada [name])
  function handleChange(e) {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
  }

  function handleCancelar() {
    setEditandoId(null)
    setError('')
  }

  async function handleGuardar(e) {
    e.preventDefault()
    setError('')
    setMensaje('')

    const codigo = form.codigo.trim()
    const nombre = form.nombre.trim()
    const descripcion = form.descripcion.trim()
    const precio = Number(form.precio)
    const stock = Number(form.stock)

    if (codigo === '') {
      setError('El código es obligatorio.')
      return
    }
    if (nombre === '') {
      setError('El nombre es obligatorio.')
      return
    }
    if (descripcion === '') {
      setError('La descripción es obligatoria.')
      return
    }
    // El precio debe ser un número entero (pesos chilenos) y mayor a 0
    if (form.precio === '' || !Number.isInteger(precio) || precio < 1) {
      setError('El precio debe ser un número entero mayor a 0.')
      return
    }
    if (form.stock === '' || !Number.isInteger(stock) || stock < 0) {
      setError('El stock debe ser un número entero, 0 o más.')
      return
    }
    if (form.categoria === '') {
      setError('Selecciona una categoría.')
      return
    }

    const datos = { codigo, nombre, descripcion, precio, stock, categoria: { id: Number(form.categoria) } }
    const esNuevo = editandoId === 'nuevo'

    let respuesta
    if (esNuevo) {
      // Los campos que no se editan aquí parten con su valor por defecto
      respuesta = await pedirApi('/productos', {
        method: 'POST',
        body: JSON.stringify({ ...datos, stockCritico: 5, enOferta: false, precioOferta: 0, imagen: '/img/envio-estandar.png' })
      })
    } else {
      // El PUT reemplaza el producto completo, por eso se parte del original con {...}
      // y solo se pisan los campos del formulario: así la oferta y la imagen no se pierden.
      const original = productos.find((p) => p.id === editandoId)
      respuesta = await pedirApi('/productos/' + editandoId, {
        method: 'PUT',
        body: JSON.stringify({ ...original, ...datos })
      })
    }

    if (respuesta.status === 409) {
      setError('Ya existe un producto con el código "' + codigo + '".')
      return
    }
    if (!respuesta.ok) {
      setError('No se pudo guardar el producto (error ' + respuesta.status + ').')
      return
    }

    await refrescar()
    setEditandoId(null)
    setMensaje('Producto "' + nombre + '" ' + (esNuevo ? 'creado.' : 'actualizado.'))
  }

  async function handleEliminar(producto) {
    setError('')
    setMensaje('')

    if (!window.confirm('¿Eliminar el producto "' + producto.nombre + '"?')) {
      return
    }

    const respuesta = await pedirApi('/productos/' + producto.id, { method: 'DELETE' })
    if (!respuesta.ok) {
      setError('No se pudo eliminar "' + producto.nombre + '". Puede que tenga órdenes asociadas.')
      return
    }
    // Si justo se estaba editando este producto, se cierra el formulario
    if (editandoId === producto.id) {
      setEditandoId(null)
    }
    await refrescar()
    setMensaje('Producto "' + producto.nombre + '" eliminado.')
  }

  return (
    <>
      <div className="admin-topbar">
        <h1>Productos</h1>
        {puedeGestionar && editandoId === null && (
          <button className="btn btn-success" onClick={handleNuevo}>Nuevo producto</button>
        )}
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {/* El formulario solo se dibuja mientras se crea o edita un producto */}
      {editandoId !== null && (
        <section className="admin-panel mb-3">
          <h2>{editandoId === 'nuevo' ? 'Nuevo producto' : 'Editar producto'}</h2>
          <form onSubmit={handleGuardar}>
            <div className="row g-3">
              <div className="col-md-3">
                <label htmlFor="codigo" className="form-label">Código</label>
                <input type="text" className="form-control" id="codigo" name="codigo"
                  maxLength="20" placeholder="KX-ENV-04" autoComplete="off"
                  value={form.codigo} onChange={handleChange} />
              </div>

              <div className="col-md-9">
                <label htmlFor="nombre" className="form-label">Nombre</label>
                <input type="text" className="form-control" id="nombre" name="nombre"
                  maxLength="100" autoComplete="off" value={form.nombre} onChange={handleChange} />
              </div>

              <div className="col-md-4">
                <label htmlFor="precio" className="form-label">Precio</label>
                <input type="number" className="form-control" id="precio" name="precio"
                  min="1" value={form.precio} onChange={handleChange} />
              </div>

              <div className="col-md-4">
                <label htmlFor="stock" className="form-label">Stock</label>
                <input type="number" className="form-control" id="stock" name="stock"
                  min="0" value={form.stock} onChange={handleChange} />
              </div>

              <div className="col-md-4">
                <label htmlFor="categoria" className="form-label">Categoría</label>
                {/* El value es el id de la categoría, que es lo que pide el api */}
                <select className="form-select" id="categoria" name="categoria"
                  value={form.categoria} onChange={handleChange}>
                  <option value="">Selecciona una categoría</option>
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="col-12">
                <label htmlFor="descripcion" className="form-label">Descripción</label>
                <textarea className="form-control" id="descripcion" name="descripcion"
                  rows="3" maxLength="500" value={form.descripcion} onChange={handleChange}></textarea>
              </div>
            </div>

            <button type="submit" className="btn btn-success mt-3">
              {editandoId === 'nuevo' ? 'Crear producto' : 'Guardar cambios'}
            </button>
            <button type="button" className="btn btn-outline-secondary mt-3 ms-2" onClick={handleCancelar}>
              Cancelar
            </button>
          </form>
        </section>
      )}

      <section className="admin-panel">
        <h2>Productos de la tienda</h2>
        {cargando ? (
          <p>Cargando productos...</p>
        ) : (
        <div className="tabla-scroll">
          <table className="tabla-paquetes">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                {puedeGestionar && (
                <th> Opciones </th>
                )}
              </tr>
            </thead>
            <tbody>
              {productos.map((producto) => (
                <tr key={producto.id}>
                  <td>{producto.codigo}</td>
                  <td>{producto.nombre}</td>
                  <td>{producto.categoria ? producto.categoria.nombre : '-'}</td>
                  <td>
                    {pesos(producto.precio)}
                    {/* Si está en oferta se muestra su precio de oferta, que no se edita aquí */}
                    {producto.enOferta && <div><small>Oferta: {pesos(producto.precioOferta)}</small></div>}
                  </td>
                  <td>{producto.stock}</td>
                  {/* Aqui se filtra con auth los botones de gestion.*/}
                  {puedeGestionar && (
                  <td>
                    <button className="btn btn-sm btn-success" onClick={() => handleEditar(producto)}>
                      Editar
                    </button>
                    <button className="btn btn-sm btn-danger ms-1" onClick={() => handleEliminar(producto)}>
                      Eliminar
                    </button>
                  </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </section>
    </>
  )
}

export default AdminProductos
