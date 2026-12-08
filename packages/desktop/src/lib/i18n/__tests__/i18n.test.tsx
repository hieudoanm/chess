import { fireEvent, render, screen } from '@testing-library/react';
import type { FC } from 'react';
import { I18nProvider, useI18n } from '@/lib/i18n';

const Probe: FC = () => {
  const { lang, setLang, t } = useI18n();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="save">{t('common.save')}</span>
      <span data-testid="round">{t('common.roundN', { n: '3' })}</span>
      <span data-testid="named">
        {t('common.deleteNamed', { name: 'Cup' })}
      </span>
      <button onClick={() => setLang('de')}>de</button>
      <button onClick={() => setLang('en')}>en</button>
    </div>
  );
};

const renderProbe = (): void => {
  render(
    <I18nProvider>
      <Probe />
    </I18nProvider>
  );
};

describe('i18n', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to English and interpolates vars', () => {
    renderProbe();
    expect(screen.getByTestId('lang')).toHaveTextContent('en');
    expect(screen.getByTestId('save')).toHaveTextContent('Save');
    expect(screen.getByTestId('round')).toHaveTextContent('Round 3');
    expect(screen.getByTestId('named')).toHaveTextContent('Delete "Cup"?');
  });

  it('switches to German and persists the choice', () => {
    renderProbe();
    fireEvent.click(screen.getByText('de'));
    expect(screen.getByTestId('lang')).toHaveTextContent('de');
    expect(screen.getByTestId('save')).toHaveTextContent('Speichern');
    expect(localStorage.getItem('swiss-manager.lang')).toBe('de');
    fireEvent.click(screen.getByText('en'));
    expect(screen.getByTestId('save')).toHaveTextContent('Save');
  });

  it('restores a saved language on mount', () => {
    localStorage.setItem('swiss-manager.lang', 'de');
    renderProbe();
    expect(screen.getByTestId('lang')).toHaveTextContent('de');
  });

  it('ignores invalid stored languages', () => {
    localStorage.setItem('swiss-manager.lang', 'fr');
    renderProbe();
    expect(screen.getByTestId('lang')).toHaveTextContent('en');
  });
});
