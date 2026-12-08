// Funciones para iniciar sesion contra el backend y mandar el token en cada llamada.
// El token es lo unico que se guarda: la contraseña se manda en el login y se olvida.

// La url del api sale de la variable VITE_API_URL (ver .env.example).
// Si no viene se usa la del backend corriendo en local.
const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8080/api/v1'

const CLAVE_TOKEN = 'kiwiToken'

export function guardarToken(token) {
  localStorage.setItem(CLAVE_TOKEN, token)
}

export function obtenerToken() {
  return localStorage.getItem(CLAVE_TOKEN)
}

export function borrarToken() {
  localStorage.removeItem(CLAVE_TOKEN)
}

// Un token jwt tiene 3 partes separadas por puntos y la del medio es un json en base64.
// Aca se lee para saber si ya vencio (exp viene en segundos).
export function tokenVigente(token) {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const datos = JSON.parse(atob(parte))
    return datos.exp * 1000 > Date.now()
  } catch {
    // si el token viene malo o no hay token
    return false
  }
}

// Manda correo y contraseña al api. Si estan bien guarda el token y devuelve
// los datos del usuario (nombre, correo y rol). Si no, devuelve null.
export async function iniciarSesionApi(correo, contrasena) {
  const respuesta = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo, contrasena })
  })
  if (!respuesta.ok) {
    return null
  }
  const datos = await respuesta.json()
  guardarToken(datos.token)
  return { nombre: datos.nombre, correo: datos.correo, rol: datos.rol }
}

// true si al token le quedan menos de 10 minutos de vida (exp viene en segundos)
export function tokenPorVencer(token) {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const datos = JSON.parse(atob(parte))
    return datos.exp * 1000 - Date.now() < 10 * 60 * 1000
  } catch {
    return false
  }
}

// Le pide al api un token nuevo usando el que todavia esta vigente.
// Si sale bien guarda el nuevo y devuelve true, si no devuelve false.
export async function renovarToken() {
  const token = obtenerToken()
  if (!token) {
    return false
  }
  const respuesta = await fetch(`${API_URL}/auth/renovar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!respuesta.ok) {
    return false
  }
  const datos = await respuesta.json()
  guardarToken(datos.token)
  return true
}

// Igual que fetch pero agrega el header Authorization: Bearer con el token.
// Si al token le queda poco lo renueva antes, asi la sesion no se corta mientras se usa la pagina.
// Si el api responde 401 (token vencido o malo) se borra el token y se manda al login.
export async function pedirApi(ruta, opciones = {}) {
  const headers = { 'Content-Type': 'application/json', ...opciones.headers }
  const actual = obtenerToken()
  if (actual && tokenVigente(actual) && tokenPorVencer(actual)) {
    await renovarToken()
  }
  const token = obtenerToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  const respuesta = await fetch(`${API_URL}${ruta}`, { ...opciones, headers })
  if (respuesta.status === 401) {
    borrarToken()
    window.location.hash = '#/login'
  }
  return respuesta
}

//Crea la cuenta en el api con el registro publico (siempre queda como cliente).
//Si salio bien devuelve null, si no devuelve un mensaje para mostrar.
export async function registrarApi(datos) {
  const respuesta = await fetch(`${API_URL}/auth/registro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos)
  })
  if (respuesta.status === 201) {
    return null
  }
  //el 409 es cuando el correo ya esta registrado
  return 'No se pudo crear la cuenta, puede que el correo ya esté registrado.'
}
