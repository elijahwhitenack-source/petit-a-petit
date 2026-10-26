import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'quiet';
  children: ReactNode;
}

/** Primary = gilt, 56px tall; secondary = outlined; quiet = text-only (spec §11.3). */
export function Button({ variant = 'primary', className = '', children, ...rest }: Props) {
  return (
    <button className={`${styles.button} ${styles[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
