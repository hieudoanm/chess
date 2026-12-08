import type { Metadata } from 'next';
import Link from 'next/link';
import type { FC } from 'react';

import {
  PiAppleLogo,
  PiBrain,
  PiDownloadSimple,
  PiLinuxLogo,
  PiTerminal,
  PiWindowsLogo,
} from 'react-icons/pi';
import DownloadsTemplate from '@/components/templates/DownloadsTemplate';
import type { DownloadCell } from '@/components/templates/DownloadsTemplate';

export const metadata: Metadata = {
  title: 'Downloads',
  description:
    'Download chess — the engine CLI and desktop tournament manager — for macOS, Windows, and Linux.',
  alternates: { canonical: '/downloads/' },
};

const GITHUB = 'https://github.com/hieudoanm/chess';
const RELEASES = `${GITHUB}/releases/latest/download`;
const RELEASE_PAGE = `${GITHUB}/releases/latest`;
const INSTALL_SH = `curl -fsSL ${GITHUB}/raw/master/scripts/install.sh`;

const CLI: DownloadCell[] = [
  {
    name: 'macOS (Silicon)',
    icon: PiAppleLogo,
    desc: 'Apple Silicon Macs — M1 and later.',
    assets: [
      {
        label: 'Apple Silicon',
        href: `${RELEASES}/cli-chess-aarch64-apple-darwin`,
      },
    ],
  },
  {
    name: 'macOS (Intel)',
    icon: PiAppleLogo,
    desc: 'Intel-based Macs.',
    assets: [
      { label: 'Intel', href: `${RELEASES}/cli-chess-x86_64-apple-darwin` },
    ],
  },
  {
    name: 'Linux',
    icon: PiLinuxLogo,
    desc: 'x86_64 GNU/Linux distributions.',
    assets: [
      {
        label: 'x86_64',
        href: `${RELEASES}/cli-chess-x86_64-unknown-linux-gnu`,
      },
      {
        label: 'ARM64',
        href: `${RELEASES}/cli-chess-aarch64-unknown-linux-gnu`,
      },
    ],
  },
  {
    name: 'Windows',
    icon: PiWindowsLogo,
    desc: 'Windows 10/11, x86_64.',
    assets: [
      {
        label: '.exe',
        href: `${RELEASES}/cli-chess-x86_64-pc-windows-msvc.exe`,
      },
      {
        label: 'ARM64 (.exe)',
        href: `${RELEASES}/cli-chess-aarch64-pc-windows-msvc.exe`,
      },
    ],
  },
];

const DESKTOP_X64: DownloadCell[] = [
  {
    name: 'macOS (Intel)',
    icon: PiAppleLogo,
    desc: 'Intel-based Macs.',
    guide: '/docs/guides/how-to-install-desktop-macos-intel/',
    assets: [
      {
        label: '.dmg',
        href: `${RELEASES}/desktop-chess-x86_64-apple-darwin.dmg`,
      },
      {
        label: '.app.zip',
        href: `${RELEASES}/desktop-chess-x86_64-apple-darwin.app.zip`,
      },
    ],
  },
  {
    name: 'Linux',
    icon: PiLinuxLogo,
    desc: 'x86_64 GNU/Linux distributions.',
    guide: '/docs/guides/how-to-install-desktop-linux/',
    assets: [
      {
        label: '.deb',
        href: `${RELEASES}/desktop-chess-x86_64-unknown-linux-gnu.deb`,
      },
      {
        label: '.rpm',
        href: `${RELEASES}/desktop-chess-x86_64-unknown-linux-gnu.rpm`,
      },
      {
        label: '.AppImage',
        href: `${RELEASES}/desktop-chess-x86_64-unknown-linux-gnu.AppImage`,
      },
    ],
  },
  {
    name: 'Windows',
    icon: PiWindowsLogo,
    desc: 'Windows 10/11, x86_64.',
    guide: '/docs/guides/how-to-install-desktop-windows/',
    assets: [
      {
        label: '.msi',
        href: `${RELEASES}/desktop-chess-x86_64-pc-windows-msvc.msi`,
      },
      {
        label: 'setup .exe',
        href: `${RELEASES}/desktop-chess-x86_64-pc-windows-msvc-setup.exe`,
      },
    ],
  },
];

const DESKTOP_ARM: DownloadCell[] = [
  {
    name: 'macOS (Apple Silicon)',
    icon: PiAppleLogo,
    desc: 'Apple Silicon Macs — M1 and later.',
    guide: '/docs/guides/how-to-install-desktop-macos-silicon/',
    assets: [
      {
        label: '.dmg',
        href: `${RELEASES}/desktop-chess-aarch64-apple-darwin.dmg`,
      },
      {
        label: '.app.zip',
        href: `${RELEASES}/desktop-chess-aarch64-apple-darwin.app.zip`,
      },
    ],
  },
  {
    name: 'Linux (ARM64)',
    icon: PiLinuxLogo,
    desc: 'ARM64 GNU/Linux distributions.',
    guide: '/docs/guides/how-to-install-desktop-linux/',
    assets: [
      {
        label: '.deb',
        href: `${RELEASES}/desktop-chess-aarch64-unknown-linux-gnu.deb`,
      },
      {
        label: '.rpm',
        href: `${RELEASES}/desktop-chess-aarch64-unknown-linux-gnu.rpm`,
      },
      {
        label: '.AppImage',
        href: `${RELEASES}/desktop-chess-aarch64-unknown-linux-gnu.AppImage`,
      },
    ],
  },
  {
    name: 'Windows (ARM64)',
    icon: PiWindowsLogo,
    desc: 'Windows 11 on ARM.',
    guide: '/docs/guides/how-to-install-desktop-windows/',
    assets: [
      {
        label: '.msi',
        href: `${RELEASES}/desktop-chess-aarch64-pc-windows-msvc.msi`,
      },
      {
        label: 'setup .exe',
        href: `${RELEASES}/desktop-chess-aarch64-pc-windows-msvc-setup.exe`,
      },
    ],
  },
];

const MODELS: DownloadCell[] = [];

const Downloads: FC = () => (
  <DownloadsTemplate
    title="Download chess"
    tagline="The UCI-compatible engine with alpha-beta search and an MCP server, and the Chess desktop tournament manager."
    releaseUrl={RELEASE_PAGE}
    sections={[
      { icon: PiTerminal, title: 'CLI', cells: CLI, dropdown: true },
      {
        icon: PiDownloadSimple,
        title: 'Desktop (x86_64)',
        cells: DESKTOP_X64,
        dropdown: true,
        note: (
          <>
            <p className="text-base-content/60 mt-4 text-sm">
              Desktop builds are the Chess app — a Tauri tournament manager with
              local SQLite (sql.js). Step-by-step guides:{' '}
              <Link
                href="/docs/guides/how-to-install-desktop-macos-silicon/"
                className="text-primary">
                macOS
              </Link>
              {' · '}
              <Link
                href="/docs/guides/how-to-install-desktop-linux/"
                className="text-primary">
                Linux
              </Link>
              {' · '}
              <Link
                href="/docs/guides/how-to-install-desktop-windows/"
                className="text-primary">
                Windows
              </Link>
              .
            </p>
          </>
        ),
      },
      {
        icon: PiDownloadSimple,
        title: 'Desktop (ARM)',
        cells: DESKTOP_ARM,
        dropdown: true,
      },
      ...(MODELS.length > 0
        ? [{ icon: PiBrain, title: 'Models', cells: MODELS }]
        : []),
    ]}
    panels={[
      {
        icon: PiAppleLogo,
        title: 'macOS: unsigned app workaround',
        body: (
          <>
            The macOS builds are not signed or notarized, so Gatekeeper will
            block the first launch. Either right-click the app and choose{' '}
            <strong>Open</strong>, or remove the quarantine attribute:
          </>
        ),
        command: 'xattr -dr com.apple.quarantine /Applications/Chess.app',
      },
      {
        icon: PiTerminal,
        title: 'Install script',
        body: (
          <>
            Downloads the right prebuilt binary or desktop installer, or builds
            from source if no release matches your platform. Installs to{' '}
            <code>~/.local/bin</code>.
          </>
        ),
        command: INSTALL_SH,
      },
    ]}
  />
);

export default Downloads;
