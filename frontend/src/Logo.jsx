import { useTheme } from './theme.js';

/**
 * The Learnova logo (files from the design book, brand/logo).
 * theme="dark"  -> placed on a dark surface (sidebar, footer).
 * theme="light" -> placed on the page background: follows the light/dark mode.
 * `size` sets the height in px.
 */
export default function Logo({ theme = 'light', size = 40 }) {
  const [mode] = useTheme();
  const onDark = theme === 'dark' || mode === 'dark';
  return (
    <img
      className="logo-img"
      src={onDark ? '/learnova-logo-on-dark.svg' : '/learnova-logo-on-light.svg'}
      alt="Learnova"
      height={size}
      style={{ height: size, width: 'auto', maxWidth: '100%' }}
    />
  );
}
