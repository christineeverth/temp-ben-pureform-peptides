'use client';
import { useCountUp } from '@/hooks/useCountUp';
import { useInView } from '@/hooks/useInView';

interface Props {
  value: number;
  prefix?: string;
  className?: string;
}

export function PriceCounter({ value, prefix = 'AUD ', className = '' }: Props) {
  const { ref, inView } = useInView();
  const count = useCountUp(value, 1400, inView);

  return (
    <span ref={ref} className={className}>
      {prefix}{count.toFixed(2)}
    </span>
  );
}
