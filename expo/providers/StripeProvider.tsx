import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export function StripeProvider({ children }: Props) {
  return <>{children}</>;
}
