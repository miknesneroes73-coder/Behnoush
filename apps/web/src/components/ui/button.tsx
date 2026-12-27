import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ButtonHTMLAttributes } from 'react';

/** Combina clases de Tailwind sin duplicar utilidades. */
export function cn(...inputs: Array<string | false | null | undefined>) {
  return twMerge(clsx(inputs));
}

const buttonVariants = cva('btn', {
  variants: {
    variant: {
      primary: 'btn-primary',
      gold: 'btn-gold',
      ghost: 'btn-ghost',
      danger: 'btn-danger',
    },
    size: {
      default: '',
      sm: 'btn-sm',
    },
  },
  defaultVariants: { variant: 'primary', size: 'default' },
});

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

/** Botón de la tienda, con variantes visuales. */
export function Button({ className, variant, size, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
