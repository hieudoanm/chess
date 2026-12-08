import { FiSearch } from 'react-icons/fi';
import { useI18n } from '@/lib/i18n';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export const SearchBar = ({ value, onChange }: SearchBarProps) => {
  const { t } = useI18n();
  return (
    <div className="relative">
      <FiSearch className="text-base-content/50 absolute top-1/2 left-3 -translate-y-1/2" />
      <input
        type="text"
        placeholder={t('dashboard.search')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input input-bordered w-full pl-10"
      />
    </div>
  );
};
