import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui'

type ModalProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}

export function Modal({ open, title, onClose, children, footer, wide = false }: ModalProps) {
  if (!open) return null

  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 backdrop-blur-md sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div
        className={`animate-rise relative z-10 flex max-h-[min(92vh,880px)] w-full flex-col overflow-hidden rounded-[1.4rem] border border-line bg-[#0b0c0f] shadow-[0_30px_80px_rgba(0,0,0,0.55)] ${
          wide ? 'max-w-3xl' : 'max-w-lg'
        }`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
        <div className="relative flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 py-4">
          <h3 className="font-display text-2xl font-bold tracking-tight text-bone sm:text-3xl">
            {title}
          </h3>
          <Button variant="ghost" className="px-2" onClick={onClose} aria-label="Fechar modal">
            <X size={16} />
          </Button>
        </div>
        <div className="relative min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer ? (
          <div className="relative shrink-0 border-t border-line bg-[#0b0c0f] px-5 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}
