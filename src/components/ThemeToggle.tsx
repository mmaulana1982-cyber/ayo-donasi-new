import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Laptop, Check } from 'lucide-react';
import { useTheme, ThemeMode } from '../context/ThemeContext';

interface ThemeToggleProps {
  variant?: 'compact' | 'full' | 'dropdown';
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const { theme, resolvedTheme, setTheme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Handle keyboard ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (variant === 'full') {
    return (
      <div className={`inline-flex items-center p-1 rounded-xl bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 ${className}`}>
        <button
          type="button"
          onClick={() => setTheme('light')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            theme === 'light'
              ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-white'
              : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
          }`}
          aria-label="Mode Terang"
        >
          <Sun className="w-3.5 h-3.5 text-amber-500" />
          <span>Terang</span>
        </button>

        <button
          type="button"
          onClick={() => setTheme('dark')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            theme === 'dark'
              ? 'bg-stone-900 text-white shadow-xs dark:bg-stone-950 dark:text-emerald-300'
              : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
          }`}
          aria-label="Mode Gelap"
        >
          <Moon className="w-3.5 h-3.5 text-emerald-400" />
          <span>Gelap</span>
        </button>

        <button
          type="button"
          onClick={() => setTheme('system')}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            theme === 'system'
              ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-white'
              : 'text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
          }`}
          aria-label="Mode Sistem"
        >
          <Laptop className="w-3.5 h-3.5 text-teal-500" />
          <span>Otomatis</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => toggleTheme()}
        onContextMenu={(e) => {
          e.preventDefault();
          setIsOpen(!isOpen);
        }}
        title={`Ganti Tema: Sekarang ${
          theme === 'system'
            ? `Sistem (${resolvedTheme === 'dark' ? 'Gelap' : 'Terang'})`
            : theme === 'dark'
            ? 'Mode Gelap'
            : 'Mode Terang'
        } (Klik untuk beralih)`}
        aria-label="Ganti tema tampilan"
        className="p-2 rounded-xl text-emerald-100 hover:text-white hover:bg-emerald-800/60 dark:hover:bg-stone-800/80 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 active:scale-95 flex items-center justify-center"
      >
        {resolvedTheme === 'dark' ? (
          <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 transition-transform duration-300 rotate-0" />
        ) : (
          <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 transition-transform duration-300 hover:rotate-45" />
        )}
      </button>

      {/* Dropdown Options for fine control (Accessible on right click or special menu) */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-44 rounded-2xl bg-white dark:bg-stone-900 shadow-xl border border-stone-200 dark:border-stone-800 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-stone-400 dark:text-stone-500 font-bold border-b border-stone-100 dark:border-stone-800">
            Pilihan Tema
          </div>
          {[
            { id: 'light', label: 'Mode Terang', icon: Sun, color: 'text-amber-500' },
            { id: 'dark', label: 'Mode Gelap', icon: Moon, color: 'text-emerald-400' },
            { id: 'system', label: 'Ikuti Sistem', icon: Laptop, color: 'text-teal-400' },
          ].map((opt) => {
            const Icon = opt.icon;
            const isSelected = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTheme(opt.id as ThemeMode);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${opt.color}`} />
                  <span>{opt.label}</span>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
