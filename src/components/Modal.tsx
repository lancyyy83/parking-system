import { ReactNode } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  // This prop lets you control the width per-modal
  size?: 'sm' | 'md' | 'lg' | 'wide'; 
}

const Modal = ({ isOpen, onClose, children, size = 'md' }: ModalProps) => {
  if (!isOpen) return null;

  // Map the size prop to Tailwind max-width classes
  const sizeClasses = {
    sm: 'max-w-sm',   // 384px
    md: 'max-w-md',   // 448px (your current default)
    lg: 'max-w-2xl',  // 672px
    wide: 'max-w-5xl' // 1024px (Horizontal dashboard look)
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className={`bg-white rounded-[2rem] shadow-2xl w-full ${sizeClasses[size]} relative overflow-hidden transition-all duration-300`}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 z-[60] bg-slate-100 hover:bg-slate-200 text-slate-500 w-8 h-8 rounded-full flex items-center justify-center transition-all"
        >
          ✕
        </button>

        {children}
      </div>
    </div>
  );
};

export default Modal;