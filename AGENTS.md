# Fiado Digital

Trabaja exclusivamente dentro de D:\Dev\projects\fiado-digital y con el remoto https://github.com/Villarroel21/Fiado-Digital-BuilderDay.git (respaldo histórico: Builder_Day_02). Preserva archivos, información, historial y procesos existentes. Comprueba el estado del repositorio antes de editar. Nunca uses git push --force ni elimines información.

## Alcance de Fase 1

Prepara infraestructura y conexiones. Requieren aprobación expresa para Fase 2 las interfaces, portales funcionales y PWA. Detente al entregar el informe de infraestructura. Los portales futuros usan 3000, 3001 y 3002 y comparten una instancia dedicada de Supabase.

## Restricciones permanentes del encargo

- No modificar otros proyectos locales ni otros proyectos de Supabase.
- No detener procesos ajenos. Identificar y documentar ocupación de puertos.
- No utilizar Docker, Cloudflare Tunnel ni Forti-Pi.
- No contratar servicios de pago.
- No desplegar en Vercel ni publicar la aplicación en internet.
- No utilizar datos personales reales ni incorporar inteligencia artificial.
- No publicar credenciales, contraseñas PostgreSQL, claves service_role o secret, tokens GitHub/Supabase/clientes, credenciales administrativas ni archivos de entorno locales.
- Conservar credenciales privilegiadas exclusivamente en entornos de servidor seguros cuando sean imprescindibles.
- No habilitar registro público de comerciantes ni asignar administración automáticamente a usuarios autenticados.
- No aplicar migraciones hasta comprobar nombre, referencia, organización autorizada y ausencia de datos ajenos en el proyecto dedicado.
- No declarar aprobadas pruebas Cloud mediante mocks, almacenamiento local o resultados estáticos.

## Integridad y verificación

Los montos son enteros positivos en CLP. El historial de movimientos se conserva. Los abonos requieren saldo suficiente y consistencia concurrente en PostgreSQL. La autorización vive en la base o servidor. Los clientes solo consultan su cuenta mediante token seguro. RLS y RPC deben verificarse con identidades autorizadas, ajenas y anónimas. Realtime utiliza canales privados.

Antes de cada hito revisa cambios, ejecuta verificaciones pertinentes, escanea credenciales y actualiza CHANGELOG.md. Crea commits progresivos y verifica el hash remoto tras cada push. Conserva commits locales si la autenticación impide el respaldo. Documenta resultados reales y bloqueos en docs/INFRASTRUCTURE_TESTS.md. Nunca solicites secretos en el chat.

