/**
 * Drawer Component - Side panel that slides in from left/right
 */

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { zIndex } from '../../styles/design-tokens';

const Drawer = ({
  open,
  onClose,
  children,
  className = '',
  title = '',
  position = 'right',
  size = 'md',
  closeOnOverlayClick = true,
  closeOnEscape = true,
  showCloseButton = true,
  ...props
}) => {
  const overlayRef = useRef(null);

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    full: 'max-w-[90vw]',
  };

  const positions = {
    right: 'right-0',
    left: 'left-0',
  };

  const animations = {
    right: {
      enter: 'translate-x-0',
      exit: 'translate-x-full',
    },
    left: {
      enter: 'translate-x-0',
      exit: '-translate-x-full',
    },
  };

  useEffect(() => {
    if (!open) return;
    
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && closeOnEscape) {
        onClose?.();
      }
    };
    
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onClose, closeOnEscape]);

  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current && closeOnOverlayClick) {
      onClose?.();
    }
  };

  if (!open) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 bg-ink/40"
      style={{ zIndex: zIndex.modal }}
      onClick={handleOverlayClick}
      {...props}
    >
      <div
        className={`
          fixed top-0 h-full bg-surface shadow-2xl
          transition-transform duration-300 ease-out
          ${positions[position] || positions.right}
          ${sizes[size] || sizes.md}
          ${open ? animations[position].enter : animations[position].exit}
          ${className}
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          {showCloseButton && (
            <button
              onClick={onClose}
              className="p-1 text-neutral-400 hover:text-ink transition-colors rounded-lg hover:bg-neutral-100"
              aria-label="Close drawer"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="h-[calc(100%-73px)] overflow-y-auto px-6 py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

Drawer.displayName = 'Drawer';

export default Drawer;