interface LogoProps { size?: number; className?: string; titulo?: string }

/** Logotipo: libreta de almacén con marca de verificación y toldo dorado. */
export function Logo({ size = 40, className, titulo = 'Fiado Digital' }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label={titulo}>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="#176B49" />
      <path d="M12 18h40l-3 7H15z" fill="#EAC36B" />
      <path d="M15 25c2.5 0 3.3-1.7 4-3 .7 1.3 1.5 3 4 3s3.3-1.7 4-3c.7 1.3 1.5 3 4 3s3.3-1.7 4-3c.7 1.3 1.5 3 4 3s3.3-1.7 4-3c.7 1.3 1.5 3 4 3" fill="none" stroke="#EAC36B" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="18" y="29" width="28" height="25" rx="4" fill="#F5F3EB" />
      <path d="M22 29v25" stroke="#E5F1E8" strokeWidth="3" />
      <path d="M26 36h14M26 41h10" stroke="#DCD8C8" strokeWidth="2" strokeLinecap="round" />
      <path d="M27 45.5l4 4 9-9" fill="none" stroke="#176B49" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
