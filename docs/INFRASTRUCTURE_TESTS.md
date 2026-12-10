# Resultados reales de Fase 1

Fecha de ejecución 10 de diciembre de 2026, Windows local. Las pruebas Cloud se intentaron con npm run infra:cloud y terminaron con código 1 por ausencia de .env.local. La CLI respondió AccessTokenRequiredError. No se aplicaron migraciones en Supabase.

| ID | Prueba | Estado | Evidencia |
|---|---|---|---|
| INF-01 | Node.js | APROBADO | v24.19.0 |
| INF-02 | npm | APROBADO | 12.2.0 |
| INF-03 | Git | APROBADO | 2.55.0.windows.5 |
| INF-04 | GitHub autenticado | BLOQUEADO | gh auth status sin sesión |
| INF-05 | Remoto accesible | APROBADO | API pública HTTP 200, ls-remote código 0 |
| INF-06 | Escritura GitHub | BLOQUEADO | viewerPermission requiere sesión, push sin credencial |
| INF-07 | Supabase accesible | PARCIAL | dashboard HTTP 200, Management API HTTP 401, proyecto sin identificar |
| INF-08 | PostgreSQL efectivo | BLOQUEADO | falta proyecto autenticado |
| INF-09 | Tablas Cloud | BLOQUEADO | migraciones preparadas y sin aplicar |
| INF-10 | Cliente ficticio Cloud | BLOQUEADO | falta conexión y sesión |
| INF-11 | Fiado Cloud | BLOQUEADO | falta conexión y sesión |
| INF-12 | Abono Cloud | BLOQUEADO | falta conexión y sesión |
| INF-13 | Saldo Cloud | BLOQUEADO | falta conexión y sesión |
| INF-14 | Montos inválidos Cloud | BLOQUEADO | falta conexión y sesión |
| INF-15 | Sobreabono Cloud | BLOQUEADO | falta conexión y sesión |
| INF-16 | Auth almacenero y cierre | BLOQUEADO | faltan cuentas ficticias y configuración Cloud |
| INF-17 | RLS Cloud | BLOQUEADO | falta destino verificado |
| INF-18 | Escritura no autorizada Cloud | BLOQUEADO | falta destino verificado |
| INF-19 | Lectura de otros clientes Cloud | BLOQUEADO | falta destino verificado |
| INF-20 | Realtime real | BLOQUEADO | faltan proyecto y sesiones |
| INF-21 | Puerto 3000 | APROBADO | Get-NetTCPConnection, sin listener |
| INF-22 | Puerto 3001 | APROBADO | Get-NetTCPConnection, sin listener |
| INF-23 | Puerto 3002 | APROBADO | Get-NetTCPConnection, sin listener |
| INF-24 | Credenciales | APROBADO | check-ignore y escaneo de archivos versionados e historial |
| INF-25 | Commit y push | PARCIAL | commits locales creados, push bloqueado y remoto sin referencias |
| INF-26 | Abonos concurrentes Cloud | BLOQUEADO | prueba preparada, falta conexión y sesión |

## Verificación auxiliar de SQL

Se ejecutaron las tres migraciones en PGlite efímero instalado dentro de .npm-cache/sql-check, excluido de Git. Se crearon contratos locales mínimos de auth.uid y realtime.send para comprobar SQL y lógica. Se verificaron saldo 1500 tras fiado 2500 y abono 1000, errores 23514 al insertar cero o sobreabonar, denegación 42501 para usuario ajeno, lectura RLS vacía y avisos con solo id.

Esta comprobación auxiliar no aprueba las pruebas Cloud ni acredita concurrencia real, Auth o Realtime de Supabase. La dependencia auxiliar permanece en la caché local y no forma parte del package.json del proyecto.

## Reproducción y limitaciones

Ejecutar npm run infra:local, npm run infra:secrets y npm run infra:cloud. El último crea registros ficticios persistentes identificados con INF- y UUID por ejecución. Cualquier paso Cloud que no llegue a ejecutarse tras un fallo permanece pendiente.

La prueba INF-08 verifica ejecución efectiva en PostgreSQL a través de Data API y RPC. La conexión SQL administrativa y la lista de migraciones se deben verificar además mediante la CLI autenticada contra el proyecto dedicado. La publicación de pruebas debe registrar la referencia, región, versiones aplicadas y salida sin secretos.

El escaneo de patrones y reglas de exclusión cubre credenciales reconocibles. Requiere complementar con revisión humana antes de cada respaldo.

