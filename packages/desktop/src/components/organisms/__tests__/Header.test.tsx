import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from '../Header';

let mockPathname = '/';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

describe('Header', () => {
  it('renders OpenSwissManager logo', () => {
    render(<Header />);
    expect(screen.getByText('OpenSwissManager')).toBeInTheDocument();
  });

  it('renders nav links', () => {
    render(<Header />);
    expect(screen.getAllByText('About').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Create').length).toBeGreaterThanOrEqual(1);
  });

  it('highlights the active nav link', () => {
    mockPathname = '/create';
    render(<Header />);
    const create = document.querySelector('a[href="/create"]');
    expect(create?.className).toContain('text-primary');
    const home = document.querySelector('a[href="/"]');
    expect(home?.className).not.toContain('text-primary');
    mockPathname = '/';
  });

  it('renders theme toggle button', () => {
    render(<Header />);
    expect(screen.getByTestId('theme-toggle')).toBeInTheDocument();
  });

  it('toggles theme on button click', async () => {
    const user = userEvent.setup();
    render(<Header />);
    await user.click(screen.getByTestId('theme-toggle'));
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      'chess-light'
    );
  });

  it('toggles back to original theme', async () => {
    const user = userEvent.setup();
    render(<Header />);
    const toggle = screen.getByTestId('theme-toggle');
    await user.click(toggle);
    await user.click(toggle);
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      'chess-dark'
    );
  });

  it('persists theme to localStorage', async () => {
    const user = userEvent.setup();
    render(<Header />);
    await user.click(screen.getByTestId('theme-toggle'));
    expect(localStorage.getItem('chess-theme')).toBe('chess-light');
  });

  it('sets data-theme attribute on html', () => {
    render(<Header />);
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      'chess-dark'
    );
  });

  it('reads saved theme from localStorage', () => {
    localStorage.setItem('chess-theme', 'chess-dark');
    render(<Header />);
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      'chess-dark'
    );
  });
});
