import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import auth from '../store/useAuthStore';
import usePostStore from '../store/usePostStore';

export default function SearchBar() {
  const key = 'recent-' + auth((s) => s.guest?.id);
  const [recent, save] = useState(() => JSON.parse(localStorage.getItem(key) || '[]'));
  const [focus, show] = useState(false);
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery } = usePostStore();
  const [localValue, setLocalValue] = useState(searchQuery);

  // Debounce search query update
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(localValue.trim());
      if (localValue.trim())
        save((old) => {
          const list = [localValue.trim(), ...old.filter((v) => v !== localValue.trim())].slice(0, 5);
          localStorage.setItem(key, JSON.stringify(list));
          return list;
        });
    }, 400);

    return () => clearTimeout(timer);
  }, [localValue, setSearchQuery, key]);

  const handleClear = () => {
    setLocalValue('');
    setSearchQuery('');
  };

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
    >
      {focus && !localValue && recent.length > 0 && (
        <div className="popup left-0">
          <strong>Recent searches</strong>
          {recent.map((v) => (
            <button
              key={v}
              className="truncate"
              onClick={() => {
                setLocalValue(v);
                navigate('/');
                show(false);
              }}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      <Search
        size={18}
        aria-hidden="true"
        className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
      />
      <input
        type="search"
        maxLength={100}
        onFocus={() => show(true)}
        aria-label="Search posts or nicknames"
        value={localValue}
        onChange={(e) => {
          setLocalValue(e.target.value);
          navigate('/');
        }}
        placeholder="Search"
        className="input-base pl-12 pr-12 py-3 rounded-2xl text-base placeholder:text-[var(--text-muted)] [&::-webkit-search-cancel-button]:hidden"
      />
      {localValue && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
