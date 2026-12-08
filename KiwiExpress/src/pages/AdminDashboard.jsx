import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerSesion } from '../data/db.js'
import { pedirApi } from '../data/auth.js'
import { secciones } from '../data/seccionesAdmin.js'

function AdminDashboard() {
  // Los totales son la cantidad de elementos de cada lista que devuelve el backend
  const [totales, setTotales] = useState({ ordenes: 0, productos: 0, usuarios: 0 })

  useEffect(() => {
    // Pide la lista al api y devuelve cuántos elementos trae (0 si falla)
    const contar = (ruta) => pedirApi(ruta)
      .then((respuesta) => (respuesta.ok ? respuesta.json() : []))
      .then((lista) => lista.length)
      .catch(() => 0)

    // Promise.all espera las tres llamadas y las hace al mismo tiempo
    Promise.all([contar('/ordenes'), contar('/productos'), contar('/usuarios')])
      .then(([ordenes, productos, usuarios]) => setTotales({ ordenes, productos, usuarios }))
  }, [])

  // Si alguien inició sesión se muestra su nombre; si no, "Admin"
  const sesion = obtenerSesion()
  const nombre = sesion ? sesion.nombre : 'Admin'

  // Los accesos rápidos son todas las secciones menos "Inicio", porque ya estamos en ella
  const accesos = secciones.filter((seccion) => seccion.ruta !== '/admin')

  return (
    <>
      <div className="admin-topbar">
        <h1>Panel de administración</h1>
        <div className="admin-usuario">
          {/* charAt(0) toma la primera letra del nombre para el círculo */}
          <span className="avatar">{nombre.charAt(0)}</span>
          <span>{nombre}</span>
        </div>
      </div>

      <section className="admin-resumen">
        <div className="admin-tarjeta">
          <span className="numero">{totales.ordenes}</span>
          <span className="etiqueta">Órdenes</span>
        </div>
        <div className="admin-tarjeta">
          <span className="numero">{totales.productos}</span>
          <span className="etiqueta">Productos</span>
        </div>
        <div className="admin-tarjeta">
          <span className="numero">{totales.usuarios}</span>
          <span className="etiqueta">Usuarios</span>
        </div>
      </section>

      <section className="admin-panel">
        <h2>Accesos rápidos</h2>
        <div className="d-flex flex-wrap gap-2">
          {accesos.map((acceso) => (
            <Link key={acceso.ruta} to={acceso.ruta} className="boton text-decoration-none">
              {acceso.icono} {acceso.texto}
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}

export default AdminDashboard