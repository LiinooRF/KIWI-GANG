# Respaldo de las pruebas

Evidencia de la corrida de las pruebas unitarias con Jasmine y Karma.

- `cobertura-resumen.png`: reporte de cobertura por carpeta
- `cobertura-detalle.png`: detalle de auth.js con las lineas cubiertas
- `tabla-cobertura.txt`: la misma tabla pero en texto
- `salida-pruebas.txt`: lo que imprime la consola al correr npm test

## Resultado de esta corrida

45 pruebas, todas pasaron, ejecutadas en ChromeHeadless (07-12-2026).
Son las 38 de la entrega 2 mas las 7 de auth.js (login contra el api, token y renovacion).

| Metrica | Cobertura |
|---|---|
| Statements | 79.65% |
| Branches | 64.48% |
| Functions | 85.71% |
| Lines | 78.81% |

El backend (repo KIWI-GANG-API) tiene 12 pruebas mas con JUnit y MockMvc, se corren con `./mvnw test`.

Para volver a generar esto hay que correr `npm test` dentro de la carpeta
KiwiExpress y el reporte queda en `KiwiExpress/coverage/`.
