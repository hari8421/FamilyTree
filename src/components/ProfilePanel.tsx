import { motion } from 'framer-motion';
import {
  ArrowUpToLine,
  CalendarDays,
  Heart,
  MapPin,
  Pencil,
  Sprout,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { accentFor, initialsOf, lifeSpan } from '../data';
import type { PersonNode } from '../types';

interface ProfilePanelProps {
  node: PersonNode;
  hasParent: boolean;
  counts: { children: number; grandchildren: number; total: number };
  isMobile: boolean;
  onClose: () => void;
  onAddChild: () => void;
  onAddPartner: () => void;
  onEditPartner: () => void;
  onAddParent: () => void;
  onAddSibling: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ProfilePanel({
  node,
  hasParent,
  counts,
  isMobile,
  onClose,
  onAddChild,
  onAddPartner,
  onEditPartner,
  onAddParent,
  onAddSibling,
  onEdit,
  onDelete,
}: ProfilePanelProps) {
  const partner = node.partner;
  const dates = lifeSpan(node.birth, node.death);

  return (
    <motion.aside
      className="side-panel profile-panel"
      initial={isMobile ? { y: 70, opacity: 0 } : { x: 56, opacity: 0 }}
      animate={{ x: 0, y: 0, opacity: 1 }}
      exit={isMobile ? { y: 70, opacity: 0 } : { x: 56, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 30 }}
      aria-label={`Profile of ${node.name}`}
    >
      <div
        className={`profile-hero ${node.photo ? 'has-photo' : ''}`}
        style={node.photo ? { backgroundImage: `url("${node.photo}")` } : undefined}
      >
        {!node.photo && <div className="hero-fallback">{initialsOf(node.name)}</div>}
        <div className="hero-shade" aria-hidden="true" />
        <button type="button" className="icon-btn panel-close" onClick={onClose} aria-label="Close profile">
          <X size={18} />
        </button>
        <div className="hero-caption">
          <span className="eyebrow">{node.role || 'Family member'}</span>
          <h2>{node.name}</h2>
          <div className="hero-meta">
            {dates && (
              <span>
                <CalendarDays size={12} aria-hidden="true" /> {dates}
              </span>
            )}
            {node.place && (
              <span>
                <MapPin size={12} aria-hidden="true" /> {node.place}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="panel-scroll">
        {partner && (
          <section className="partner-strip" aria-label="Partner">
            <Avatar photo={partner.photo} name={partner.name} size="md" accent={accentFor(partner.id)} />
            <div>
              <span className="mini-label">Life partner</span>
              <strong>{partner.name}</strong>
              <span className="muted">{lifeSpan(partner.birth, partner.death) || partner.role || 'Partner'}</span>
            </div>
            <button type="button" className="text-btn" onClick={onEditPartner}>
              Edit
            </button>
          </section>
        )}

        <section className="story-block">
          <span className="section-label">Their story</span>
          <p>{node.note || 'No story yet. Add a memory, a quirk, or a line worth keeping.'}</p>
        </section>

        <section className="family-stats" aria-label="Direct family">
          <div>
            <strong>{counts.children}</strong>
            <span>Children</span>
          </div>
          <div>
            <strong>{counts.grandchildren}</strong>
            <span>Grandchildren</span>
          </div>
          <div>
            <strong>{counts.total}</strong>
            <span>Descendants</span>
          </div>
        </section>

        <section className="panel-actions">
          <button type="button" className="action-primary" onClick={onAddChild}>
            <Sprout size={17} aria-hidden="true" /> Add a child
          </button>
          <div className="action-grid">
            {partner ? (
              <button type="button" onClick={onEditPartner}>
                <Heart size={16} aria-hidden="true" /> Edit partner
              </button>
            ) : (
              <button type="button" onClick={onAddPartner}>
                <Heart size={16} aria-hidden="true" /> Add partner
              </button>
            )}
            <button type="button" onClick={onAddParent}>
              <ArrowUpToLine size={16} aria-hidden="true" /> Add parent
            </button>
            {hasParent && (
              <button type="button" onClick={onAddSibling}>
                <Users size={16} aria-hidden="true" /> Add sibling
              </button>
            )}
            <button type="button" onClick={onEdit}>
              <Pencil size={16} aria-hidden="true" /> Edit details
            </button>
          </div>
        </section>

        <button type="button" className="delete-link" onClick={onDelete}>
          <Trash2 size={14} aria-hidden="true" /> Remove from tree
        </button>
      </div>
    </motion.aside>
  );
}
