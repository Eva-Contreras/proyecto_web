# Menú de restaurante

Proyecto de menú con frontend web y API GraphQL. El servidor publicado utiliza PostgreSQL; el modo local usa un archivo JSON, sin necesidad de instalar una base de datos.

## Ejecutar en local

Necesitas Node.js y npm. Desde una terminal en la raíz del proyecto:

```powershell
cd backend
npm ci
npm run local
```

Abre <http://127.0.0.1:4000/frontend/> y deja la terminal abierta. Para detener el servidor, pulsa `Ctrl+C`.

La primera vez se copia `backend/datos.json` a `backend/datos.local.json`. El primero contiene productos y precios de ejemplo; el segundo guarda los cambios que hagas en el panel de administración y no se sube a Git. Para restaurar los ejemplos, detén el servidor y elimina únicamente `backend/datos.local.json`; se volverá a crear al iniciar.

El frontend usa Bootstrap y Font Awesome desde CDN, por lo que necesita conexión a internet para cargar esos recursos.

## Publicación y próximos pasos

- GitHub Pages sigue usando la URL de Render configurada en `frontend/app.js`. El modo local no cambia los datos publicados.
- `npm start` conserva el backend PostgreSQL original y requiere configurar `DATABASE_URL`. El modo JSON está pensado para ejecutarse localmente, no como almacenamiento persistente en Render.
- El panel de administración y la API no tienen autenticación. Antes de exponerlos públicamente, protege las operaciones de escritura.
- Los datos originales no se recuperaron; sustituye los ejemplos por los productos y precios que desees conservar.

Para comprobar los casos del modo local, ejecuta `npm test` dentro de `backend`.
