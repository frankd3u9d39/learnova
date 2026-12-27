import { FiSun, FiMoon } from 'react-icons/fi';
import { useTheme } from './theme.js';

export default function ThemeToggle({ labelled = false, className = 'btn sm ghost' }) {
  const [theme, toggle] = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" className={className} onClick={toggle} aria-pressed={dark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
      {dark ? <FiSun aria-hidden /> : <FiMoon aria-hidden />}{labelled && (dark ? ' Light mode' : ' Dark mode')}
    </button>
  );
}
