import React, { useEffect, useRef } from 'react';

// Нативный <dialog> в top-layer: всегда поверх шапки и мобильного меню,
// нативно поддерживает Esc, возврат фокуса, inert-фон и закрытие кликом снаружи.
export default function ModalDialog({
  open = true,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  maxWidthClass = 'max-w-lg',
  children
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (onClose) onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback для браузеров без поддержки <dialog closedby="any"> (например, Safari)
    let cleanupLightDismiss = null;
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onPointerDown = (e) => {
        pressedOutside = outside(e);
      };
      const onPointerUp = (e) => {
        if (pressedOutside && outside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupLightDismiss = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (cleanupLightDismiss) cleanupLightDismiss();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`app-modal-dialog w-[calc(100%-1.5rem)] ${maxWidthClass} m-auto p-0 bg-transparent border-0 overflow-visible`}
    >
      {children}
    </dialog>
  );
}
