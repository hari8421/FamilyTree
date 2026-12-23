import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import { FileJson, GitMerge, Heart, Upload, X } from 'lucide-react';
import { countPeople, familyStats, sanitizeFamily } from '../data';
import type { CombineLink } from '../combine';
import type { FamilyState } from '../types';

interface CombineDialogProps {
  current: FamilyState;
  onClose: () => void;
  onCombine: (incoming: FamilyState, link: CombineLink | null) => void;
}

interface Candidate {
  id: string;
  label: string;
  isRoot: boolean;
}

function joinCandidates(family: FamilyState, rootIds: string[]): Candidate[] {
  const roots = rootIds.filter((id) => family.nodes[id] && !family.nodes[id].partner);
  const others = Object.values(family.nodes)
    .filter((node) => !node.partner && !roots.includes(node.id))
    .map((node) => node.id);
  return [...roots, ...others].map((id) => {
    const node = family.nodes[id];
    return {
      id,
      label: node.role.trim() ? `${node.name} — ${node.role}` : node.name,
      isRoot: rootIds.includes(id),
    };
  });
}

export function CombineDialog({ current, onClose, onCombine }: CombineDialogProps) {
  const [fileName, setFileName] = useState('');
  const [incoming, setIncoming] = useState<FamilyState | null>(null);
  const [fileError, setFileError] = useState('');
  const [mode, setMode] = useState<'join' | 'side'>('join');
  const [baseId, setBaseId] = useState('');
  const [incomingId, setIncomingId] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const currentPeople = countPeople(current.nodes);
  const incomingPeople = incoming ? countPeople(incoming.nodes) : 0;
  const incomingStats = useMemo(() => (incoming ? familyStats(incoming) : null), [incoming]);

  const baseCandidates = useMemo(() => joinCandidates(current, current.rootIds), [current]);
  const incomingCandidates = useMemo(
    () => (incoming ? joinCandidates(incoming, incoming.rootIds) : []),
    [incoming],
  );
  const joinDisabled = baseCandidates.length === 0 || incomingCandidates.length === 0;

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFileError('');
    try {
      const text = await file.text();
      const parsed = sanitizeFamily(JSON.parse(text));
      if (!parsed) throw new Error('Not a family tree file');
      if (Object.keys(parsed.nodes).length === 0) {
        setIncoming(null);
        setFileName('');
        setFileError('That backup has no people in it yet.');
        return;
      }
      const nextBaseCandidates = joinCandidates(current, current.rootIds);
      const nextIncomingCandidates = joinCandidates(parsed, parsed.rootIds);
      setIncoming(parsed);
      setFileName(file.name);
      setBaseId(nextBaseCandidates[0]?.id ?? '');
      setIncomingId(nextIncomingCandidates[0]?.id ?? '');
      setMode(nextBaseCandidates.length > 0 && nextIncomingCandidates.length > 0 ? 'join' : 'side');
    } catch {
      setIncoming(null);
      setFileName('');
      setFileError('That file could not be read as a Branches backup.');
    }
  };

  const link: CombineLink | null =
    mode === 'join' && baseId && incomingId ? { baseId, incomingId } : null;
  const canCombine = Boolean(incoming) && (mode === 'side' || Boolean(link));
  const basePerson = baseId ? current.nodes[baseId] : undefined;
  const incomingPerson = incoming && incomingId ? incoming.nodes[incomingId] : undefined;
  const incomingIsRoot = Boolean(incoming && incomingId && incoming.rootIds.includes(incomingId));

  const submit = () => {
    if (!incoming || !canCombine) return;
    onCombine(incoming, link);
  };

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
    >
      <motion.div
        className="export-card combine-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="combine-title"
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="icon-btn export-close" onClick={onClose} aria-label="Close combine options">
          <X size={16} />
        </button>

        <div className="export-head">
          <span className="export-eyebrow">Combine trees</span>
          <h3 id="combine-title">Bring two trees together</h3>
          <p>Add another Branches backup to this canvas. Nothing in your current tree is replaced.</p>
        </div>

        <div className="combine-summary">
          <div className="combine-tree">
            <span>This canvas</span>
            <strong>
              {currentPeople} {currentPeople === 1 ? 'person' : 'people'}
            </strong>
          </div>
          <div className={`combine-tree ${incoming ? 'is-ready' : ''}`}>
            <span>Other tree</span>
            {incoming && incomingStats ? (
              <>
                <strong>
                  {incomingPeople} {incomingPeople === 1 ? 'person' : 'people'}
                </strong>
                <small>
                  {incomingStats.generations} {incomingStats.generations === 1 ? 'generation' : 'generations'} ·{' '}
                  {fileName}
                </small>
              </>
            ) : (
              <strong className="combine-tree-empty">No file yet</strong>
            )}
          </div>
        </div>

        <div className="combine-file">
          <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
            {incoming ? <FileJson size={16} aria-hidden="true" /> : <Upload size={16} aria-hidden="true" />}
            {incoming ? 'Choose a different file' : 'Choose a backup file'}
          </button>
          <span className="combine-file-hint">JSON file from Export → Download JSON</span>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleFile}
          />
        </div>
        {fileError && (
          <p className="combine-error" role="alert">
            {fileError}
          </p>
        )}

        {incoming && (
          <>
            <p className="combine-question">How should the two trees meet?</p>
            <div className="combine-choices">
              <div
                className={`combine-choice ${mode === 'join' ? 'is-active' : ''} ${
                  joinDisabled ? 'is-disabled' : ''
                }`}
              >
                <label className="combine-choice-head" htmlFor="combine-mode-join">
                  <input
                    id="combine-mode-join"
                    type="radio"
                    name="combine-mode"
                    checked={mode === 'join'}
                    disabled={joinDisabled}
                    onChange={() => setMode('join')}
                  />
                  <span className="combine-choice-copy">
                    <strong>
                      <Heart size={15} aria-hidden="true" /> Join two people as a couple
                    </strong>
                    <span>
                      Their children sit together under one branch. The person from the other tree brings their
                      branch along.
                    </span>
                  </span>
                </label>
                {mode === 'join' && !joinDisabled && (
                  <div className="combine-join">
                    <div className="combine-field">
                      <label htmlFor="combine-base">In this tree</label>
                      <select id="combine-base" value={baseId} onChange={(event) => setBaseId(event.target.value)}>
                        {baseCandidates.map((candidate) => (
                          <option key={candidate.id} value={candidate.id}>
                            {candidate.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="combine-field">
                      <label htmlFor="combine-incoming">In the other tree</label>
                      <select
                        id="combine-incoming"
                        value={incomingId}
                        onChange={(event) => setIncomingId(event.target.value)}
                      >
                        {incomingCandidates.map((candidate) => (
                          <option key={candidate.id} value={candidate.id}>
                            {candidate.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {basePerson && incomingPerson && (
                      <p className="combine-note">
                        {incomingIsRoot
                          ? `${incomingPerson.name} and ${basePerson.name} will share one card. Their children join one branch.`
                          : `Anyone above ${incomingPerson.name} in the other tree stays as a separate branch.`}
                      </p>
                    )}
                  </div>
                )}
                {joinDisabled && mode !== 'side' && (
                  <p className="combine-note">A couple needs two people who do not have a partner yet.</p>
                )}
              </div>

              <div className={`combine-choice ${mode === 'side' ? 'is-active' : ''}`}>
                <label className="combine-choice-head" htmlFor="combine-mode-side">
                  <input
                    id="combine-mode-side"
                    type="radio"
                    name="combine-mode"
                    checked={mode === 'side'}
                    onChange={() => setMode('side')}
                  />
                  <span className="combine-choice-copy">
                    <strong>
                      <GitMerge size={15} aria-hidden="true" /> Keep both trees side by side
                    </strong>
                    <span>Both trees stay as they are, next to each other on the canvas.</span>
                  </span>
                </label>
              </div>
            </div>
          </>
        )}

        <div className="combine-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={submit} disabled={!canCombine}>
            <GitMerge size={16} aria-hidden="true" /> Combine trees
          </button>
        </div>

        <p className="export-foot">
          People with the same name and birth year are kept once. You can undo right after.
        </p>
      </motion.div>
    </motion.div>
  );
}
