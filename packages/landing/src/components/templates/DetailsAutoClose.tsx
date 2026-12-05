'use client';

import type { FC, ReactNode } from 'react';
import { useEffect } from 'react';

/** Closes any open <details> dropdown when clicking outside of it. */
const DetailsAutoClose: FC<{ children: ReactNode }> = ({ children }) => {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      document.querySelectorAll('details[open]').forEach((d) => {
        if (!d.contains(e.target as Node)) d.removeAttribute('open');
      });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return children;
};

export default DetailsAutoClose;
