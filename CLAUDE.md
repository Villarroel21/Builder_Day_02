# Fiado Digital — contexto para Claude Code

- Repositorio oficial: https://github.com/Villarroel21/Fiado-Digital-BuilderDay (respaldo: Builder_Day_02). Sin force push.
- Producción: https://fiado-digital-psi.vercel.app (Vercel, proyecto `fiado-digital`, rootDirectory `apps/portal`).
- App unificada Next.js en `apps/portal`: `/` landing, `/almacen` almacenero (Supabase Auth), `/saldo/[codigo]` cliente (RPC `consultar_por_codigo`).
- Paquetes compartidos en `packages/*` (ui, supabase, types, utils). `apps/almacenero` y `apps/cliente` quedan como andamiaje.
- Base: `supabase/migrations` (0100–0400). Aplicar con `node --env-file=.env.local scripts/aplicar-supabase.mjs`.
- Secretos solo en `.env.local` (excluido). Nunca service_role en el navegador. Ver AGENTS.md para reglas permanentes.
