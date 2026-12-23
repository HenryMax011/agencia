type CountryFlagProps = {
  code: string
  label?: string
  size?: number
  className?: string
}

/** Bandeiras via CDN — emoji de bandeira falha no Windows e vira o código (BR, ES…). */
export function CountryFlag({ code, label, size = 28, className = '' }: CountryFlagProps) {
  const iso = code.trim().toLowerCase()
  return (
    <img
      src={`https://flagcdn.com/w80/${iso}.png`}
      srcSet={`https://flagcdn.com/w40/${iso}.png 1x, https://flagcdn.com/w80/${iso}.png 2x`}
      width={size}
      height={Math.round(size * 0.75)}
      alt={label ? `Bandeira de ${label}` : code.toUpperCase()}
      className={`prospect-flag-img ${className}`}
      loading="lazy"
      decoding="async"
    />
  )
}
