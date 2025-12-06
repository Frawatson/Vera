import * as React from "react"

type ToasterToast = {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  variant?: "default" | "destructive"
  open?: boolean
}

interface State {
  toasts: ToasterToast[]
}

type Toast = Omit<ToasterToast, "id">

function toast(_props: Toast) {
  return {
    id: "1",
    dismiss: () => {},
    update: () => {},
  }
}

function useToast() {
  return {
    toasts: [] as ToasterToast[],
    toast,
    dismiss: (_toastId?: string) => {},
  }
}

export { useToast, toast }
