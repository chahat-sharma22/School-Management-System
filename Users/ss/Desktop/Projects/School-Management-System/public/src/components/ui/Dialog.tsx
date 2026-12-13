"use client"

import React, { ReactNode, useEffect } from "react"
import { X } from "lucide-react"

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}

interface DialogContentProps {
  className?: string
  children: ReactNode
}

interface DialogHeaderProps {
  className?: string
  children: ReactNode
}

interface DialogTitleProps {
  className?: string
  children: ReactNode
}

interface DialogDescriptionProps {
  className?: string
  children: ReactNode
}

export const Dialog = ({ open, onOpenChange, children }: DialogProps) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) onOpenChange(false)
    }
    document.addEventListener("keydown", handleEscape)
    return () => document.removeEventListener("keydown", handleEscape)
  }, [open, onOpenChange])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      {open && <div className="open">{children}</div>}
    </div>
  )
}

export const DialogContent = ({ className = "", children }: DialogContentProps) => {
  return (
    <div className={`bg-white rounded-lg shadow-lg p-6 max-w-md w-full ${className} fixed top-0 right-0 h-full w-1/3 transform transition-transform duration-300 ease-in-out translate-x-full open:translate-x-0`}>
      {children}
    </div>
  )
}

export const DialogHeader = ({ className = "", children }: DialogHeaderProps) => {
  return <div className={`mb-4 ${className}`}>{children}</div>
}

export const DialogTitle = ({ className = "", children }: DialogTitleProps) => {
  return <h3 className={`text-xl font-semibold text-gray-900 ${className}`}>{children}</h3>
}

export const DialogDescription = ({ className = "", children }: DialogDescriptionProps) => {
  return <div className={`text-gray-600 ${className}`}>{children}</div>
}