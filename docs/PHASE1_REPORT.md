# Informe de Fase 1 — V0.1

## 1. Resumen ejecutivo

Estado BLOQUEADA. Se completaron auditoría local, estructura del monorepositorio, dependencias mínimas, tres migraciones, scripts y documentación. La autenticación externa impide aplicar y verificar la infraestructura Cloud y respaldar los commits en GitHub.

## 2. Entorno local

| Componente | Versión | Estado |
|---|---|---|
| Windows | 11 Home Single Language, compilación 26300 | Disponible |
| PowerShell | 5.1.26100.10248 | Disponible |
| Node.js | 24.19.0 | Disponible |
| npm | 12.2.0 | Disponible |
| Git | 2.55.0.windows.5 | Disponible |
| GitHub CLI | 2.102.0 | Sin sesión |
| Supabase CLI | 3.6.0 | Local al proyecto, sin sesión |

## 3. GitHub

Repositorio oficial https://github.com/Villarroel21/Builder_Day_02.git. Visibilidad pública, rama main. La API pública respondió 200. Al inicio no había commits locales ni referencias remotas. Se conservaron los archivos previos encontrados.

| Hito | Hash | Resultado del push |
|---|---|---|
| V0.1.0 | f05ea15e37cd3cf304e72b7f234a411d6b7fffac | Bloqueado por autenticación |
| V0.1.1 | aa0a0471cb1563f809351850929d96a45ab2c678 | Bloqueado por autenticación |
| V0.1.2 | 3ed6ebe9c65dadbccb63349415cf0dc7c4199b0f | Bloqueado por autenticación |
| V0.1.3 | f9e6ed5584c31f668f00b72fcc842bc8c1ae0dbe | Bloqueado por autenticación |
| V0.1.4 | 99dc91e00c3de6dd3c2d9165b04ab0a8723d428e | Bloqueado por autenticación |

El cierre documental se registra en el siguiente commit de V0.1.5 y su hash se entrega en el informe de chat. Ningún commit remoto se pudo verificar. Los permisos de escritura siguen pendientes. Los primeros cinco commits usaron la identidad Git preexistente. Se configuró una dirección ficticia solo en este repositorio para el cierre documental, conservando el historial.

## 4. Supabase

Nombre previsto fiado-digital. Identificador, organización y región pendientes de confirmar. São Paulo es la región propuesta si está disponible en el plan Free. No se creó ni modificó un proyecto remoto. No hay tablas, RLS, Auth ni Realtime Cloud verificados.

Migraciones preparadas y sin aplicar
- 20261210000100_modelo.sql crea clientes, movimientos y cuentas privadas con saldo.
- 20261210000200_autorizacion.sql prepara lista de almaceneros, RPC y políticas RLS.
- 20261210000300_realtime.sql prepara avisos privados para almaceneros.

La configuración Auth local expresa registro público deshabilitado. Esa configuración requiere comprobación y aplicación explícita en Cloud.

## 5. Puertos locales

| Puerto | Servicio previsto | Disponibilidad |
|---|---|---|
| 3000 | Principal | Libre al auditar |
| 3001 | Almacenero | Libre al auditar |
| 3002 | Cliente | Libre al auditar |

## 6. Pruebas

Los 26 resultados y evidencias figuran en INFRASTRUCTURE_TESTS.md. Ocho pruebas aprobadas, dos parciales y dieciséis bloqueadas. La validación auxiliar de SQL local pasó. Las pruebas reales de nube están pendientes.

## 7. Archivos creados o completados

Se conservaron y completaron apps/portal, apps/almacenero, apps/cliente, packages/ui, packages/supabase, packages/types, packages/utils, scripts, tests, docs y supabase/migrations.

Se prepararon README.md, AGENTS.md, ESPECIFICACION.md, CHANGELOG.md, ROADMAP.md, DEPLOYMENT.md, .env.example, .gitignore, package.json, package-lock.json, supabase/config.toml y seed.sql. Se añadieron scripts/audit.ps1, cloud.mjs y check-secrets.mjs y tres migraciones. docs contiene infraestructura, seguridad, pruebas y este informe.

## 8. Seguridad

Exclusiones Git y escaneo de credenciales verificados. El diseño SQL implementa RLS, autorización explícita, huellas de tokens, funciones con permisos mínimos y saldo atómico con restricción de sobreabono. Las sesiones de aplicación carecen de permisos directos para alterar el historial.

Quedan pendientes validación real de permisos Cloud y Realtime, rotación operativa de tokens, paginación y límites de consulta. El diseño elige avisos privados exclusivos para almaceneros y consulta de clientes por RPC.

## 9. Bloqueos y pendientes

El propietario debe autenticar GitHub mediante gh auth login --hostname github.com --web --git-protocol https y verificar gh auth status. Desde este directorio debe autenticar la CLI mediante npx supabase login y verificar npx supabase projects list. Los secretos permanecen fuera del chat.

Después se debe identificar o crear el proyecto dedicado Free en el dashboard, verificar identidad y contenido, enlazar, aplicar migraciones, configurar Auth/Realtime y crear las dos cuentas ficticias. La guía INFRASTRUCTURE.md detalla las acciones. La configuración real se guarda en .env.local excluido. Después ejecutar todas las pruebas Cloud, corregir cualquier fallo, actualizar evidencias y verificar cada respaldo remoto.

## 10. Estado final

BLOQUEADA por autenticación externa. La infraestructura queda preparada localmente. Faltan pruebas esenciales INF-08 a INF-20 e INF-26 y el respaldo remoto.

## 11. Próxima fase

Completar primero los pendientes de infraestructura y obtener aprobación expresa para Fase 2. Después comenzar los tres portales y sus flujos. La fase actual termina con la entrega del informe.

