import { useEffect, useState, type CSSProperties } from 'react';
import { initialsOf } from '../data';

interface AvatarProps {
  photo: string;
  name: string;
  size: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  accent?: string;
  className?: string;
}

export function Avatar({ photo, name, size, accent = '#2f5d46', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photo]);

  return (
    <div
      className={`avatar avatar-${size} ${className}`.trim()}
      style={{ '--avatar-accent': accent } as CSSProperties}
      aria-hidden="true"
    >
      {photo && !failed ? (
        <img src={photo} alt="" draggable={false} onError={() => setFailed(true)} />
      ) : (
        <span>{initialsOf(name)}</span>
      )}
    </div>
  );
}
