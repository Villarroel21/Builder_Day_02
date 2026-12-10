# Infraestructura V0.1

Windows NT 10.0.26300, PowerShell 5.1, Node.js 24.19.0, npm 12.2.0, Git 2.55.0.windows.5 y GitHub CLI 2.102.0. Se encontró una estructura inicial sin commits. El repositorio oficial es público, declara main como rama por defecto y no anunciaba referencias al inicio.

Los futuros portales Next.js comparten paquetes npm y un proyecto Supabase Cloud. Los puertos previstos son 3000, 3001 y 3002. La auditoría utiliza la tabla de escucha TCP de Windows.

## Conexión al proyecto dedicado

1. En el dashboard, identifica el proyecto fiado-digital en la organización autorizada. Si no existe, usa una organización Free con cupo. Prefiere São Paulo si aparece como región disponible para ese proyecto por su cercanía a Chile. Registra la región elegida.
2. Revisa que el proyecto esté activo, que su referencia coincida con la URL pública y que los esquemas y el historial de migraciones estén libres de datos ajenos. Si hay objetos o migraciones inesperados, investiga antes de continuar.
3. Comprueba con git check-ignore .env.local que el archivo esté excluido. Copia .env.example a .env.local y completa FIADO_PROJECT_REF, URL y clave publicable o anon. Guarda las credenciales ficticias de pruebas exclusivamente en ese archivo local.
4. Con la CLI del proyecto autenticada, ejecuta npx supabase link --project-ref con la referencia confirmada. Comprueba que supabase/.temp/project-ref coincida y revisa npx supabase migration list --linked y npx supabase db push --linked --dry-run. Aplica con npx supabase db push --linked después de confirmar el destino. Nunca uses reset.
5. En Auth deshabilita el registro público y el ingreso anónimo. Crea dos usuarios confirmados de prueba con el dashboard y credenciales ficticias, por ejemplo en el dominio reservado example.invalid. Agrega únicamente el UUID del almacenero de prueba a private.almaceneros mediante el SQL Editor del proyecto. El otro usuario debe quedar sin permisos.
6. En Realtime activa el servicio y desactiva Allow public access. Ejecuta npm run infra:cloud. Los clientes finales consultarán por RPC con un token individual. El almacenero recibe avisos por un canal privado.

Usa gh auth login --hostname github.com --web --git-protocol https para autenticar GitHub. Confirma gh auth status y el permiso WRITE, MAINTAIN o ADMIN mediante gh repo view. Ejecuta gh auth setup-git si Git necesita el proveedor de credenciales.

