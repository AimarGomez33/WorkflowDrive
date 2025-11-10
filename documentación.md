# WorkflowDrive — Documentación

Descripción
---------
Proyecto que orquesta un workflow para recibir mensajes de WhatsApp (desde un backend NestJS) hacia n8n vía un webhook, publica n8n y Uptime Kuma a través de un contenedor ngrok y monitoriza la URL pública de n8n con Uptime Kuma.

Este repositorio contiene los artefactos necesarios para levantar localmente (o en un servidor) el stack completo usando Docker Compose: n8n, Postgres, ngrok (único contenedor con túneles), Uptime Kuma, una API helper para base64 (`apiB64`) y un servicio NestJS de ejemplo (`nestwts`).

Contenido del repositorio
-------------------------
- `compose.yml` — definición Docker Compose (servicios: `postgres_n8n`, `n8n`, `ngrok`, `uptime-kuma`, `apiB64`, `nestwts`).
- `ngrok.yml` — configuración de túneles ngrok (n8n y uptime-kuma).
- `WorkflowDrive.json` — workflow exportado de n8n (nodo `Webhook` con ruta `whatsapp`).
- `nestWts-main/` — Proyecto NestJS de ejemplo (`nestwts`).
- `servicios/` — Contiene otros servicios como `api-base64`.
- `scripts/mostrarNgrokUrls.sh` — helper para obtener URLs públicas de ngrok desde el contenedor.
- `scripts/stress.js` — prueba k6 de ejemplo apuntando a `/healthz`.

flujo
--------------------------------
1. Tu backend NestJS (ej. `nestwts`) envía POSTs al webhook público de n8n: `https://<TUNEL_NGROK>/webhook/whatsapp`.
2. n8n ejecuta el workflow (`WorkflowDrive.json`): procesa texto, descarga/decodifica archivos base64 (usando `apiB64`) y opcionalmente sube a Google Drive u otros destinos.
3. ngrok (contenedor `ngrok`) crea túneles hacia `n8n` (puerto 5678) y `uptime-kuma` (puerto 3001) sin exponer los puertos en el host.
4. Uptime Kuma monitoriza la URL pública de n8n (ej. `https://<TUNEL>/healthz`) y puede enviar alertas según tu configuración.
5. `postgres_n8n` almacena el estado y credenciales de n8n.

Variables de entorno requeridas
-----------------------------
- `POSTGRES_PASSWORD` — contraseña de la base de datos Postgres (obligatorio).
- `N8N_ENCRYPTION_KEY` — clave de cifrado para n8n (obligatorio).
- `NGROK_AUTHTOKEN` — token de autenticación ngrok (obligatorio).

Variables con defaults (ver `compose.yml`)
- `POSTGRES_DB`, `POSTGRES_USER`, `N8N_HOST`, `WEBHOOK_URL`, `N8N_EDITOR_BASE_URL`, `GENERIC_TIMEZONE`.

Prerequisitos
-------------
- Docker y Docker Compose (v2) instalados y funcionando.
- (Opcional) `jq` para formatear JSON en el script `mostrarNgrokUrls.sh`.
- Para ejecutar el script bash en Windows: usar Git Bash o WSL.

Arranque rápido
----------------
1) Exportar variables de entorno obligatorias (ejemplo, en Git Bash o WSL):

```sh
export POSTGRES_PASSWORD="tu_pass"
export N8N_ENCRYPTION_KEY="clave_larga_aqui"
export NGROK_AUTHTOKEN="tu_token_ngrok"
```

2) Levantar el stack con Docker Compose:

```sh
docker compose -f compose.yml up -d
```

3) Verificar servicios y logs:

```sh
docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"
docker logs -f n8n
docker logs -f ngrok
```

Obtener las URLs públicas de ngrok
---------------------------------
Se incluye un helper `scripts/mostrarNgrokUrls.sh` que hace lo siguiente:
- Ejecuta un contenedor `curlimages/curl` en la red del contenedor `ngrok` para consultar la API admin de ngrok (`http://localhost:4040/api/tunnels`).
- Muestra JSON formateado si `jq` está disponible.

Uso:

```sh
chmod +x scripts/mostrarNgrokUrls.sh
./scripts/mostrarNgrokUrls.sh
```

Nota: el script asume que el contenedor se llama `ngrok` (ver `compose.yml`) y que Docker está activo.

Probar el webhook manualmente
-----------------------------
Reemplaza `XYZ.ngrok-free.app` por la URL pública obtenida:

```sh
curl -X POST https://XYZ.ngrok-free.app/webhook/whatsapp \
  -H "Content-Type: application/json" \
  -d '{"platform":"whatsapp-web.js","from":"521XXXXXXXXXX","text":"hola"}'
```

Comprobación de salud y stress-test (k6)
--------------------------------------
El repo incluye `scripts/stress.js` (k6). Actualiza la URL dentro del script si tu túnel cambió.

Ejecutar (requiere k6 instalado):

```sh
k6 run scripts/stress.js
```

Descripción de scripts importantes
---------------------------------
- `scripts/mostrarNgrokUrls.sh`: helper resilient que reintenta llamar a la API admin de ngrok y formatea salida con `jq` si está disponible.
- `scripts/stress.js`: prueba de carga básica que hace `http.get` a `/healthz` del túnel n8n. Ajusta la URL en el archivo si corresponde.

Configurar Uptime Kuma para monitorizar n8n
------------------------------------------
1. Abrir la URL pública de Uptime Kuma (túnel expuesto por ngrok para `uptime-kuma`).
2. Crear un monitor HTTP apuntando a la URL pública de n8n: `https://<TUNEL_NGROK>/healthz`.
3. Ajustar intervalos y alertas (notificaciones por correo, webhook, etc.).

Buenas prácticas y seguridad
---------------------------
- Mantén `N8N_ENCRYPTION_KEY` en secreto y usa un gestor de secretos (Vault, Azure Key Vault, etc.).
- No publiques puertos de n8n/uptime-kuma en el host; usa ngrok para exponer sólo lo necesario.
- Revoca y rota `NGROK_AUTHTOKEN` si sospechas pérdida de seguridad.
- Realiza backups periódicos del volumen `pgdata_n8n`.

Solución de problemas (quick tips)
---------------------------------
- ngrok no lista túneles: revisar que `ngrok.yml` está montado correctamente y logs del contenedor `ngrok`.
- n8n devuelve 502/timeout: comprobar healthcheck y logs de `n8n` y que `postgres_n8n` está `healthy`.
- `mostrarNgrokUrls.sh` falla: asegurar que Docker está activo y que el contenedor se llama `ngrok`.

Archivos relevantes
-------------------
- `compose.yml` — orquestación Docker.
- `ngrok.yml` — configuración de túneles.
- `WorkflowDrive.json` — workflow exportado que contiene el nodo `Webhook`.
- `nestWts-main/` — Proyecto NestJS de ejemplo.
- `servicios/` — Otros servicios.
- `scripts/mostrarNgrokUrls.sh` — helper para consultar la API admin de ngrok.
- `scripts/stress.js` — prueba k6.

n8n Workflow (`WorkflowDrive.json`)
-----------------------------------
Este workflow de n8n está diseñado para procesar los mensajes entrantes de WhatsApp. A continuación se detalla su funcionamiento:

1.  **Disparador Webhook:** El workflow se inicia con un webhook que escucha los mensajes entrantes en la ruta `/whatsapp`.

2.  **Enrutamiento por tipo de mensaje:** A continuación, utiliza un nodo "Switch" para dirigir el mensaje en función de su tipo (`chat`, `document`, `audio/ogg`).

3.  **Procesamiento de documentos/audio:**
    *   Si el mensaje es un documento o un audio, se enruta mediante un nodo "Switch" en función de su tipo MIME (por ejemplo, `application/pdf`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, etc.).
    *   Para cada tipo de archivo, un nodo "HTTP Request" envía los datos del archivo codificados en base64 al servicio `apiB64` para su descodificación.
    *   Un nodo "If" comprueba si el texto del mensaje empieza por "ID" o "TE".
    *   Basándose en el resultado del nodo "If", un nodo "Switch" determina la carpeta de destino en Google Drive.
    *   Finalmente, un nodo de "Google Drive" sube el archivo a la carpeta seleccionada.

4.  **Procesamiento de mensajes de chat:**
    *   Si el mensaje es un mensaje de chat, un nodo "If" comprueba si el texto del mensaje empieza por "ID" o "TE".
    *   Basándose en el resultado del nodo "If", un nodo "Switch" determina la carpeta de destino en Google Drive.
    *   Finalmente, un nodo de "Google Drive" sube el texto del mensaje como un archivo a la carpeta seleccionada.

Siguientes pasos (opcional)
---------------------------
- Añadir un script que obtenga automáticamente la URL pública de n8n y la registre en la variable `N8N_WEBHOOK_URL` de `nestwts` o que actualice el contenedor vía API.
- Añadir una política de backups automatizados para Postgres.
- Añadir tests unitarios/integración para el workflow (si procede).

