import { Fragment, useEffect, useState } from 'react'
import { pedirApi } from '../data/auth.js'

// Formatea un número como pesos chilenos con separador de miles: 65350 -> $65.350
const pesos = (n) => '$' + n.toLocaleString('es-CL')

function AdminOrdenes() {
  // Las órdenes vienen del backend (GET /ordenes, solo admin y vendedor pueden verlas)
  const [ordenes, setOrdenes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    pedirApi('/ordenes')
      .then((respuesta) => {
        if (!respuesta.ok) {
          throw new Error()
        }
        return respuesta.json()
      })
      // el api las entrega de la más antigua a la más nueva, se dan vuelta para ver primero la última
      .then((datos) => setOrdenes([...datos].reverse()))
      .catch(() => setError('No se pudieron cargar las órdenes.'))
      .finally(() => setCargando(false))
  }, [])

  // Número de la orden que tiene la boleta abierta, o null si ninguna.
  // Solo hay una abierta a la vez: abrir otra cierra la anterior.
  const [abierta, setAbierta] = useState(null)

  function alternarBoleta(numero) {
    // Si ya estaba abierta la cierra; si no, abre esa
    setAbierta(abierta === numero ? null : numero)
  }

  return (
    <>
      <div className="admin-topbar">
        <h1>Órdenes</h1>
      </div>

      <section className="admin-panel">
        {error && <div className="alert alert-danger">{error}</div>}
        {cargando ? (
          <p>Cargando órdenes...</p>
        ) : ordenes.length === 0 ? (
          <p>Todavía no hay órdenes. Aparecen aquí cuando un cliente completa una compra.</p>
        ) : (
          <div className="tabla-scroll">
            <table className="tabla-paquetes">
              <thead>
                <tr>
                  <th>N° orden</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {ordenes.map((orden) => (
                  // Cada orden dibuja DOS filas: la de datos y, si está abierta, la boleta.
                  // El <Fragment> agrupa las dos filas sin agregar una etiqueta extra,
                  // y es él quien lleva la key.
                  <Fragment key={orden.id}>
                    <tr>
                      <td>{orden.codigo}</td>
                      <td>{new Date(orden.fecha).toLocaleString('es-CL')}</td>
                      <td>{orden.usuario ? orden.usuario.nombre + ' ' + orden.usuario.apellidos : '-'}</td>
                      <td>{pesos(orden.total)}</td>
                      <td>
                        <button className="btn btn-sm btn-success" onClick={() => alternarBoleta(orden.codigo)}>
                          {abierta === orden.codigo ? 'Ocultar boleta' : 'Ver boleta'}
                        </button>
                      </td>
                    </tr>

                    {abierta === orden.codigo && (
                      <tr>
                        {/* colSpan="5": la celda ocupa el ancho de las 5 columnas */}
                        <td colSpan="5">
                          <Boleta orden={orden} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

// Detalle de una orden. Está en este mismo archivo porque solo se usa aquí.
function Boleta({ orden }) {
  return (
    <div className="p-2">
      <h2>Boleta {orden.codigo}</h2>
      {orden.usuario && (
        <p><strong>Cliente:</strong> {orden.usuario.nombre} {orden.usuario.apellidos} · {orden.usuario.correo}</p>
      )}

      <table className="tabla-paquetes">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Precio</th>
            <th>Cantidad</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {orden.detalles.map((detalle) => (
            <tr key={detalle.id}>
              <td>{detalle.producto ? detalle.producto.nombre : '-'}</td>
              {/* precioUnitario es el precio al momento de comprar, no el de ahora */}
              <td>{pesos(detalle.precioUnitario)}</td>
              <td>{detalle.cantidad}</td>
              <td>{pesos(detalle.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-2"><strong>Total: {pesos(orden.total)}</strong></p>
    </div>
  )
}

export default AdminOrdenes
