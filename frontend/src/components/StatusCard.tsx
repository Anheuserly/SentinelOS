import type { LucideIcon } from 'lucide-react';
import styles from './StatusCard.module.css';

interface StatusCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
}

export function StatusCard({ icon: Icon, label, value, detail }: StatusCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.header}>
        <Icon size={18} />
        <span>{label}</span>
      </div>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

