"use client"

import { useState } from "react"
import {
  ArrowsClockwise,
  Copy,
  CheckCircle,
  WarningCircle,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface ZelloResponse {
  status?: string
  code?: string
  total?: number
  returned?: number
  messages?: unknown[]
  error?: string
}

export default function TestZelloPage() {
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<ZelloResponse | null>(null)
  const [copied, setCopied] = useState(false)

  const consultarHistorial = async () => {
    setLoading(true)
    setResponse(null)
    setCopied(false)

    try {
      const res = await fetch("/api/test/zello", {
        method: "GET",
        cache: "no-store",
      })

      const data = await res.json()

      setResponse(data)
    } catch (error) {
      setResponse({
        error: String(error),
      })
    } finally {
      setLoading(false)
    }
  }

  const copiarJson = async () => {
    if (!response) return

    try {
      await navigator.clipboard.writeText(JSON.stringify(response, null, 2))

      setCopied(true)

      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      setCopied(false)
    }
  }

  const exitoso = response?.code === "200"

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Encabezado */}
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Test Zello Work API</h1>

        <p className="text-sm text-muted-foreground">
          Consulta global de historial de comunicaciones
        </p>

        <Badge variant="outline">POST /history/getmetadata</Badge>
      </div>

      {/* Acciones */}
      <Button onClick={consultarHistorial} disabled={loading}>
        <ArrowsClockwise size={18} className={loading ? "animate-spin" : ""} />

        {loading ? "Consultando historial..." : "Consultar historial"}
      </Button>

      {/* Resumen */}
      {response && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Estado API</CardTitle>
            </CardHeader>

            <CardContent>
              <div
                className={`flex items-center gap-2 text-xl font-semibold ${
                  exitoso ? "text-green-600" : "text-red-600"
                }`}
              >
                {exitoso ? (
                  <CheckCircle size={24} />
                ) : (
                  <WarningCircle size={24} />
                )}
                {response.code ?? "Error"} {response.status ?? ""}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Total mensajes</CardTitle>
            </CardHeader>

            <CardContent>
              <span className="text-2xl font-semibold">
                {response.total?.toLocaleString("es-CL") ?? "—"}
              </span>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Registros recibidos</CardTitle>
            </CardHeader>

            <CardContent>
              <span className="text-2xl font-semibold">
                {response.returned?.toLocaleString("es-CL") ?? "—"}
              </span>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Respuesta JSON */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Respuesta JSON</CardTitle>

          <Button
            variant="outline"
            size="sm"
            onClick={copiarJson}
            disabled={!response}
          >
            {copied ? <CheckCircle size={16} /> : <Copy size={16} />}

            {copied ? "Copiado" : "Copiar JSON"}
          </Button>
        </CardHeader>

        <CardContent>
          <pre className="max-h-[650px] min-h-48 overflow-auto rounded-lg bg-zinc-950 p-4 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap text-green-400">
            {loading
              ? "Esperando respuesta de Zello..."
              : response
                ? JSON.stringify(response, null, 2)
                : "Presiona Consultar historial para comenzar."}
          </pre>
        </CardContent>
      </Card>
    </div>
  )
}
