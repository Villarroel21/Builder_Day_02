# Especificación

El almacenero crea clientes y registra compras fiadas y abonos. El cliente consulta su saldo e historial mediante un token individual. Los montos son enteros positivos en CLP. Los fiados suman, los abonos restan hasta cero y el historial se conserva. PostgreSQL protege los movimientos concurrentes.
