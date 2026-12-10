# Despliegue preliminar

El despliegue todavía requiere autorización expresa del propietario. La Fase 1 prepara archivos y conexiones de infraestructura.

Cuando se autorice, acordar plataforma y entornos, verificar respaldo del proyecto, ejecutar las pruebas de seguridad y concurrencia en el destino y revisar los orígenes de Auth. Las variables privilegiadas deben residir en el servidor.

Las migraciones iniciales son aditivas y transaccionales. Ante una migración fallida, revisar el rollback de su transacción y el historial remoto antes de reintentar. Ante un problema después de aplicar, preparar una migración correctiva progresiva que conserve los registros financieros y tomar un respaldo previo. La guía evita reset y eliminación de tablas.

