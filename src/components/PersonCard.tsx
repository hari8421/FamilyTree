import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Heart, MapPin, Plus } from 'lucide-react';
import { Avatar } from './Avatar';
import { accentFor, lifeSpan } from '../data';
import type { PersonNode } from '../types';
import type { PositionedNode } from '../treeLayout';

interface PersonCardProps {
  node: PersonNode;
  pos: PositionedNode;
  index: number;
  selected: boolean;
  recent: boolean;
  dimmed: boolean;
  onSelect: (id: string) => void;
  onAddChild: (id: string) => void;
  onToggleCollapse: (id: string) => void;
}

export function PersonCard({
  node,
  pos,
  index,
  selected,
  recent,
  dimmed,
  onSelect,
  onAddChild,
  onToggleCollapse,
}: PersonCardProps) {
  const accent = accentFor(node.id);
  const partner = node.partner;
  const partnerAccent = partner ? accentFor(partner.id) : accent;
  const hasChildren = node.children.length > 0;
  const delay = Math.min(index * 0.035, 0.35);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(node.id);
    }
  };

  const handleAddChild = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onAddChild(node.id);
  };

  const handleToggle = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onToggleCollapse(node.id);
  };

  const nodeDates = lifeSpan(node.birth, node.death);
  const partnerDates = partner ? lifeSpan(partner.birth, partner.death) : '';

  return (
    <motion.div
      className="node-wrap"
      data-card
      style={{ zIndex: selected ? 6 : 1 }}
      initial={{ opacity: 0, scale: 0.86, x: pos.x, y: pos.y + 26 }}
      animate={{ opacity: 1, scale: 1, x: pos.x, y: pos.y }}
      exit={{ opacity: 0, scale: 0.84, transition: { duration: 0.2 } }}
      transition={{
        x: { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 },
        y: { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 },
        opacity: { duration: 0.35, delay },
        scale: { type: 'spring', stiffness: 230, damping: 22, delay },
      }}
    >
      <motion.div
        className={[
          'node-card',
          partner ? 'is-couple' : 'is-single',
          selected ? 'is-selected' : '',
          recent ? 'is-recent' : '',
          dimmed && !selected ? 'is-dimmed' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ '--accent': accent } as CSSProperties}
        role="button"
        tabIndex={0}
        aria-label={`${node.name}${partner ? ` and ${partner.name}` : ''}. Open profile.`}
        aria-pressed={selected}
        onClick={() => onSelect(node.id)}
        onKeyDown={handleKeyDown}
        whileHover={{ y: -5 }}
        whileTap={{ scale: 0.985 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      >
        {partner ? (
          <>
            <div className="couple-person">
              <Avatar photo={node.photo} name={node.name} size="sm" accent={accent} />
              <div className="couple-text">
                <span className="role">{node.role || 'Family'}</span>
                <h3>{node.name}</h3>
                {nodeDates && <span className="dates">{nodeDates}</span>}
              </div>
            </div>
            <div className="couple-link" aria-hidden="true">
              <Heart size={11} fill="currentColor" strokeWidth={0} />
            </div>
            <div className="couple-person">
              <Avatar photo={partner.photo} name={partner.name} size="sm" accent={partnerAccent} />
              <div className="couple-text">
                <span className="role">{partner.role || 'Partner'}</span>
                <h3>{partner.name}</h3>
                {partnerDates && <span className="dates">{partnerDates}</span>}
              </div>
            </div>
          </>
        ) : (
          <>
            <Avatar photo={node.photo} name={node.name} size="lg" accent={accent} />
            <div className="single-text">
              <span className="role">{node.role || 'Family member'}</span>
              <h3>{node.name}</h3>
              {nodeDates && <span className="dates">{nodeDates}</span>}
              {node.place && (
                <span className="place">
                  <MapPin size={11} aria-hidden="true" />
                  {node.place}
                </span>
              )}
            </div>
          </>
        )}

        {hasChildren && (
          <button
            type="button"
            className="collapse-badge"
            data-no-pan
            onClick={handleToggle}
            title={node.collapsed ? 'Expand this branch' : 'Collapse this branch'}
            aria-label={node.collapsed ? `Expand branch under ${node.name}` : `Collapse branch under ${node.name}`}
            aria-expanded={!node.collapsed}
          >
            <span>{node.children.length}</span>
            <ChevronDown size={13} className={node.collapsed ? 'rot' : ''} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          className="add-child-btn"
          data-no-pan
          onClick={handleAddChild}
          title={`Add a child to ${node.name}`}
          aria-label={`Add a child to ${node.name}`}
        >
          <Plus size={17} strokeWidth={2.6} aria-hidden="true" />
        </button>
      </motion.div>
    </motion.div>
  );
}
