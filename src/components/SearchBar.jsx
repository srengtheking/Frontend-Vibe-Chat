import {useNavigate} from 'react-router-dom'
import  { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import usePostStore from '../store/usePostStore';

export default function SearchBar() {
  const navigate=useNavigate()
  const { searchQuery, setSearchQuery } = usePostStore();
  const [localValue, setLocalValue] = useState(searchQuery);

  // Sync store search value to input
  useEffect(() => {
    setLocalValue(searchQuery);
  }, [searchQuery]);

  // Debounce search query update
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(localValue);
    }, 400);

    return () => clearTimeout(timer);
  }, [localValue, setSearchQuery]);

  const handleClear = () => {
    setLocalValue('');
    setSearchQuery('');
  };

  return (
    <div className="relative">
      <Search size={18} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
      <input
        type="search"
        aria-label="Search posts or nicknames"
        value={localValue}
        onChange={(e) => {setLocalValue(e.target.value);navigate('/')}}
        placeholder="Search posts or nicknames"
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
