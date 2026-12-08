import { useEffect, useState } from 'react'
import { pedirApi } from '../data/auth.js'

function AdminCategorias() {
  // Las categorías ahora vienen del backend
  const [categorias, setCategorias] = useState([])
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  // Pide la lista al api y actualiza la pantalla
  async function refrescar() {
    try {
      const respuesta = await pedirApi('/categorias')
      if (respuesta.ok) {
        setCategorias(await respuesta.json())
      }
    } catch {
      setError('No se pudo conectar con el servidor.')
    }
  }

  // Se cargan las categorías al entrar a la página
  useEffect(() => {
    refrescar()
  }, [])

  async function handleAgregar(e) {
    e.preventDefault()
    setError('')
    setMensaje('')

    const nombreLimpio = nombre.trim()

    if (nombreLimpio === '') {
      setError('El nombre de la categoría es obligatorio.')
      return
    }

    // Se compara en minúsculas para que "frágil" y "Frágil" cuenten como la misma
    const repetida = categorias.some((c) => c.nombre.toLowerCase() === nombreLimpio.toLowerCase())
    if (repetida) {
      setError('Ya existe una categoría con ese nombre.')
      return
    }

    const respuesta = await pedirApi('/categorias', {
      method: 'POST',
      body: JSON.stringify({ nombre: nombreLimpio, descripcion: descripcion.trim() })
    })
    // la validación de nombre repetido también está en el backend (409)
    if (!respuesta.ok) {
      setError(respuesta.status === 409 ? 'Ya existe una categoría con ese nombre.' : 'No se pudo agregar la categoría.')
      return
    }
    await refrescar()
    setNombre('')
    setDescripcion('')
    setMensaje('Categoría "' + nombreLimpio + '" agregada.')
  }

  async function handleEliminar(categoria) {
    setError('')
    setMensaje('')

    if (!window.confirm('¿Eliminar la categoría "' + categoria.nombre + '"?')) {
      return
    }

    // El backend no deja borrar una categoría que todavía tiene productos (responde 409),
    // así esos productos no quedan apuntando a una categoría que ya no existe.
    const respuesta = await pedirApi('/categorias/' + categoria.id, { method: 'DELETE' })
    if (respuesta.status === 409) {
      setError('No se puede eliminar "' + categoria.nombre + '": tiene productos asignados.')
      return
    }
    if (!respuesta.ok) {
      setError('No se pudo eliminar la categoría.')
      return
    }
    await refrescar()
    setMensaje('Categoría "' + categoria.nombre + '" eliminada.')
  }

  return (
    <>
      <div className="admin-topbar">
        <h1>Categorías</h1>
      </div>

      <section className="admin-panel">
        <h2>Nueva categoría</h2>
        <form onSubmit={handleAgregar}>
          <div className="row g-3">
            <div className="col-md-4">
              <label htmlFor="nombreCategoria" className="form-label">Nombre</label>
              <input type="text" className="form-control" id="nombreCategoria"
                maxLength="50" autoComplete="off" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="col-md-8">
              <label htmlFor="descripcionCategoria" className="form-label">Descripción (opcional)</label>
              <input type="text" className="form-control" id="descripcionCategoria"
                maxLength="150" autoComplete="off" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-success mt-3" type="submit">Agregar categoría</button>
        </form>

        {error && <div className="alert alert-danger mt-3">{error}</div>}
        {mensaje && <div className="alert alert-success mt-3">{mensaje}</div>}
      </section>

      <section className="admin-panel mt-3">
        <h2>Categorías existentes</h2>
        {categorias.length === 0 ? (
          <p>No hay categorías.</p>
        ) : (
          <div className="tabla-scroll">
            <table className="tabla-paquetes">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Descripción</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {categorias.map((categoria) => (
                  <tr key={categoria.id}>
                    <td>{categoria.nombre}</td>
                    <td>{categoria.descripcion}</td>
                    <td>
                      <button className="btn btn-sm btn-danger" onClick={() => handleEliminar(categoria)}>
                        Eliminar
                      </button>
                    </td>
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

export default AdminCategorias