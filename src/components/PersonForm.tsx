import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, ImagePlus, Trash2 } from 'lucide-react';
import { Avatar } from './Avatar';
import { emptyInfo } from '../data';
import { fileToPortrait } from '../image';
import type { PersonInfo } from '../types';

interface PersonFormProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  submitLabel: string;
  defaultRole: string;
  initial?: PersonInfo;
  accent: string;
  isMobile: boolean;
  onCancel: () => void;
  onSave: (info: PersonInfo) => void;
  onRemovePartner?: () => void;
}

export function PersonForm({
  eyebrow,
  title,
  subtitle,
  submitLabel,
  defaultRole,
  initial,
  accent,
  isMobile,
  onCancel,
  onSave,
  onRemovePartner,
}: PersonFormProps) {
  const [fields, setFields] = useState<PersonInfo>(initial ?? emptyInfo());
  const [photoError, setPhotoError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [nameError, setNameError] = useState('');
  const [shake, setShake] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const update = (key: keyof PersonInfo, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const processFile = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError('');
    setProcessing(true);
    try {
      const portrait = await fileToPortrait(file);
      setFields((prev) => ({ ...prev, photo: portrait }));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'That image could not be used.');
    } finally {
      setProcessing(false);
    }
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    void processFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    void processFile(event.dataTransfer.files?.[0]);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fields.name.trim()) {
      setNameError('Please add a name first.');
      setShake(true);
      nameRef.current?.focus();
      return;
    }
    onSave({
      name: fields.name.trim(),
      role: fields.role.trim(),
      birth: fields.birth.trim(),
      death: fields.death.trim(),
      place: fields.place.trim(),
      note: fields.note.trim(),
      photo: fields.photo,
    });
  };

  return (
    <motion.aside
      className="side-panel form-panel"
      initial={isMobile ? { y: 70, opacity: 0 } : { x: 56, opacity: 0 }}
      animate={{ x: 0, y: 0, opacity: 1 }}
      exit={isMobile ? { y: 70, opacity: 0 } : { x: 56, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 30 }}
      aria-label={title}
    >
      <div className="form-head">
        <button type="button" className="icon-btn back-btn" onClick={onCancel} aria-label="Go back">
          <ArrowLeft size={18} />
        </button>
        <div className="form-head-copy">
          <span className="form-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      <form className="person-form" onSubmit={handleSubmit} noValidate>
        <div
          className={`form-scroll ${shake ? 'form-shake' : ''}`}
          onAnimationEnd={() => setShake(false)}
        >
          <div
            className={`photo-field ${dragOver ? 'is-drag' : ''}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <div className="photo-preview">
              <Avatar
                photo={fields.photo}
                name={fields.name || 'New member'}
                size="xl"
                accent={accent}
              />
            </div>
            <div className="photo-copy">
              <strong>{processing ? 'Preparing your photo…' : fields.photo ? 'Portrait ready' : 'Add a portrait'}</strong>
              <span>Drag a photo here, or choose one from your device. We crop it to a square for you.</span>
              <div className="photo-actions">
                <button
                  type="button"
                  className="small-btn"
                  onClick={() => fileRef.current?.click()}
                  disabled={processing}
                >
                  <ImagePlus size={14} aria-hidden="true" />
                  {processing ? 'Preparing…' : fields.photo ? 'Change photo' : 'Choose photo'}
                </button>
                {fields.photo && !processing && (
                  <button
                    type="button"
                    className="small-btn ghost"
                    onClick={() => {
                      update('photo', '');
                      setPhotoError('');
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              {photoError && <span className="field-error">{photoError}</span>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFileInput} />
          </div>

          <div className="field">
            <label htmlFor="person-name">
              Full name <small>Required</small>
            </label>
            <input
              id="person-name"
              ref={nameRef}
              value={fields.name}
              onChange={(event) => {
                update('name', event.target.value);
                if (nameError) setNameError('');
              }}
              placeholder="e.g. Eleanor Bennett"
              maxLength={60}
              autoComplete="off"
              autoFocus
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? 'person-name-error' : undefined}
            />
            {nameError && (
              <span className="field-error" id="person-name-error" role="alert">
                {nameError}
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="person-role">
              Role in the family <small>Defaults to “{defaultRole}”</small>
            </label>
            <input
              id="person-role"
              value={fields.role}
              onChange={(event) => update('role', event.target.value)}
              placeholder={defaultRole}
              maxLength={40}
              autoComplete="off"
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="person-birth">Born</label>
              <input
                id="person-birth"
                value={fields.birth}
                onChange={(event) => update('birth', event.target.value)}
                placeholder="1958"
                maxLength={24}
                autoComplete="off"
              />
            </div>
            <div className="field">
              <label htmlFor="person-death">Passed</label>
              <input
                id="person-death"
                value={fields.death}
                onChange={(event) => update('death', event.target.value)}
                placeholder="Optional"
                maxLength={24}
                autoComplete="off"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="person-place">Home</label>
            <input
              id="person-place"
              value={fields.place}
              onChange={(event) => update('place', event.target.value)}
              placeholder="City, country"
              maxLength={60}
              autoComplete="off"
            />
          </div>

          <div className="field">
            <label htmlFor="person-note">
              A line about them <small>{fields.note.length}/600</small>
            </label>
            <textarea
              id="person-note"
              value={fields.note}
              onChange={(event) => update('note', event.target.value)}
              placeholder="A memory, a quirk, a tradition…"
              maxLength={600}
              rows={4}
            />
          </div>

          {onRemovePartner && (
            <button type="button" className="remove-partner" onClick={onRemovePartner}>
              <Trash2 size={13} aria-hidden="true" /> Remove partner
            </button>
          )}
        </div>

        <div className="form-footer">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={processing}>
            <Check size={17} aria-hidden="true" /> {submitLabel}
          </button>
        </div>
      </form>
    </motion.aside>
  );
}
