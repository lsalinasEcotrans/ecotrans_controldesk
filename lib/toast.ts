// lib/toast.ts
import { toast } from "@/components/ui/toast"

export const notify = {
  success: (title: string, description?: string) =>
    toast.add({ type: "success", title, description }),

  error: (title: string, description?: string) =>
    toast.add({ type: "error", title, description, priority: "high" }),

  info: (title: string, description?: string) =>
    toast.add({ type: "info", title, description }),

  warning: (title: string, description?: string) =>
    toast.add({ type: "warning", title, description }),
}
