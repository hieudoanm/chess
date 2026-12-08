import { render, screen } from '@testing-library/react';
import { buildVersion } from '@/content/version';
import AboutPage from '../page';

describe('AboutPage', () => {
  it('renders the app name', () => {
    render(<AboutPage />);
    expect(screen.getByText('OpenSwissManager')).toBeInTheDocument();
  });

  it('renders the description', () => {
    render(<AboutPage />);
    expect(
      screen.getByText(
        'Tournament management app for creating and tracking competitions.'
      )
    ).toBeInTheDocument();
  });

  it('renders the tech stack', () => {
    render(<AboutPage />);
    expect(screen.getByText('Framework')).toBeInTheDocument();
    expect(screen.getByText('Next.js 16.+')).toBeInTheDocument();
    expect(screen.getByText('Styling')).toBeInTheDocument();
    expect(screen.getByText('DaisyUI 5.+')).toBeInTheDocument();
  });

  it('renders the build version', () => {
    render(<AboutPage />);
    expect(screen.getAllByText(buildVersion).length).toBeGreaterThan(0);
    expect(screen.getByText('Copy version')).toBeInTheDocument();
  });
});
