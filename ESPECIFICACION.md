# Especificación V0.1

El almacenero autorizado crea clientes y registra compras fiadas y abonos. El cliente consulta exclusivamente su saldo e historial mediante un token individual. El saldo equivale a suma de fiados menos suma de abonos, con montos enteros positivos en CLP.

## Diseño técnico preparado

clientes guarda UUID, nombre, código único y fecha. movimientos guarda UUID, cliente, tipo fiado o abono, monto positivo, descripción y fecha. El esquema private contiene las cuentas y la lista explícita de UUID Auth autorizados.

Cada cuenta guarda el SHA-256 de un token aleatorio de cliente y un saldo bigint. El historial es la fuente del cálculo financiero. El saldo materializado se actualiza de forma atómica en el trigger de inserción. Las actualizaciones concurrentes bloquean la misma fila, y el predicado de saldo suficiente evita sobreabonos. Las sesiones de aplicación no tienen permisos de actualización o eliminación.

Los RPC crear_cliente y registrar_movimiento exigen almacenero autorizado. consultar_cliente recibe el token mediante POST y devuelve una cuenta y su historial. El token se entrega una sola vez al crear y debe tratarse como credencial. El acceso público a tablas financieras queda cerrado.

Realtime emite un UUID de movimiento en un canal privado para almaceneros autorizados. Los clientes finales consultan mediante RPC. El esquema preparado requiere validación real en Supabase antes del desarrollo funcional.

## Alcance futuro

Los tres portales compartirán los paquetes ui, supabase, types y utils. La autenticación visual, gestión operativa de tokens, PWA y el desarrollo funcional corresponden a fases posteriores con aprobación.

