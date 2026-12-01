'use client'

import { useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

/**
 * A button that opens its children in a popup. The browser's own dialog does the work:
 * Escape closes it, the page behind cannot be used while it is open, and focus returns to the button.
 */
export default function ContactPopup({ label, titleId, children }: { label: string; titleId: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      <button type="button" className="btn-primary" onClick={() => dialog.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="contact-popup"
        // A click on the dimmed page around the card lands on the dialog itself, not on its content.
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="contact-popup-body">
          <form method="dialog" className="flex justify-end">
            <button type="submit" className="btn-icon" aria-label="Close">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
          {children}
        </div>
      </dialog>
    </>
  )
}
