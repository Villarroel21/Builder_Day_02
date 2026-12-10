# Seguridad de infraestructura

Las tablas públicas tienen RLS. La lectura directa exige una sesión Auth cuyo UUID esté registrado en private.almaceneros. La escritura es exclusiva de RPC con la misma comprobación explícita. El esquema privado debe quedar fuera de los esquemas de Data API. Las funciones fijan search_path y restringen EXECUTE. No hay vistas públicas.

El token de cliente es una credencial portadora generada a partir de dos UUID aleatorios. La base guarda su SHA-256. El RPC lo recibe mediante POST y obtiene la cuenta únicamente por su huella. Nunca se incluye en URL, fixtures o logs. El historial permanece en movimientos y el saldo materializado se actualiza en la misma transacción. Competidores por un mismo saldo serializan la actualización de la cuenta, que solo admite abonos cubiertos por la deuda. Las sesiones de aplicación carecen de acceso directo para modificar o borrar movimientos.

Realtime usa avisos privados para el almacenero con un identificador opaco de movimiento. Los clientes consultan su historial por RPC. No se añade ninguna tabla financiera a una publicación de Postgres Changes.

Quedan pendientes de Fase 1 la comprobación de Auth, RLS, aislamiento, concurrencia y Realtime en el proyecto dedicado. Antes de incorporar datos reales, la siguiente implementación deberá definir rotación y revocación operativa de tokens, límites de consulta, paginación del historial y reconciliación del saldo. El cierre global de sesión invalida la renovación. Los JWT emitidos conservan su vigencia hasta expirar.

Git excluye archivos de entorno, claves y metadatos del enlace. El repositorio es público. Mantén contraseñas, tokens de clientes y claves privilegiadas en almacenamiento local excluido o un gestor de secretos. La clave publicable puede operar con RLS y el script rechaza claves privilegiadas.

