'use client';

import type { FC, ReactNode } from 'react';
import { DataProvider } from '@/providers/DataProvider';
import { SWProvider } from '@/providers/SWProvider';
import { I18nProvider } from '@/lib/i18n';

export const Providers: FC<{ children: ReactNode }> = ({ children }) => (
  <SWProvider>
    <I18nProvider>
      <DataProvider>{children}</DataProvider>
    </I18nProvider>
  </SWProvider>
);

Providers.displayName = 'Providers';
