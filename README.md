# Fiado Digital

V0.1 prepara infraestructura para registrar fiados y abonos en pesos chilenos. El proyecto está destinado a Supabase Builder Day Santiago.

La arquitectura prevista usa Next.js, React, TypeScript y Tailwind, paquetes compartidos npm y una instancia Supabase Cloud con PostgreSQL, Auth y Realtime.

| Portal futuro | URL |
|---|---|
| Principal | http://localhost:3000 |
| Almacenero | http://localhost:3001 |
| Cliente | http://localhost:3002 |

## Entorno

Requiere Windows, PowerShell 5.1, Node.js 24, npm, Git y GitHub CLI. Ejecuta npm ci --cache .npm-cache. Supabase CLI y supabase-js son dependencias de desarrollo fijadas en package-lock.json.

Comprueba git check-ignore .env.local antes de copiar .env.example. Completa las variables reales en .env.local y sigue [la guía de infraestructura](docs/INFRASTRUCTURE.md) para autenticar, verificar el proyecto y aplicar migraciones.

| Comando | Uso |
|---|---|
| npm run infra:local | Herramientas, GitHub, puertos y exclusiones |
| npm run infra:cloud | Auth, PostgreSQL vía RPC/Data API, RLS, Realtime y concurrencia |
| npm run infra:secrets | Archivos versionados e historial |
| npx supabase --version | CLI local |

El script Cloud requiere dos cuentas ficticias confirmadas en example.invalid. Solo una pertenece a private.almaceneros. Usa clientes independientes para recibir eventos y competir por el saldo. Cada ejecución identifica sus clientes con el prefijo INF- y un UUID, conserva su historial y genera dos clientes de prueba. Ejecuta cuando sea necesario y registra el momento de ejecución para identificar esos datos. Las credenciales portadoras de esos clientes se mantienen en memoria durante la prueba.

## Estado

La estructura, tres migraciones y scripts están preparados. GitHub y Supabase requieren autenticación del propietario. Las migraciones están pendientes de aplicación y las pruebas Cloud están bloqueadas. Consulta [los resultados reales](docs/INFRASTRUCTURE_TESTS.md), [seguridad](docs/SECURITY.md) y [el informe](docs/PHASE1_REPORT.md).

