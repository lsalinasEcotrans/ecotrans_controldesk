export function CorporateLoader({ label = "Cargando..." }: { label?: string }) {
  return (
    <div className="flex h-[60vh] w-full flex-col items-center justify-center gap-4">
      <div className="border-t-verde size-10 animate-spin rounded-full border-4 border-muted" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  )
}
