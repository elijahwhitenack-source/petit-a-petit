import type { ReactNode } from 'react';
import styles from './Card.module.css';

interface Props {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: Props) {
  return <section className={`${styles.card} ${className}`}>{children}</section>;
}

export function NavyCard({ children, className = '' }: Props) {
  return <section className={`${styles.card} ${styles.navy} ${className}`}>{children}</section>;
}

/** Small uppercase label; gilt on cream, gold on navy (inherits from NavyCard). */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className={styles.eyebrow}>{children}</p>;
}
