import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Header, type SearchResult } from './components/Header';
import { TreeCanvas } from './components/TreeCanvas';
import { ProfilePanel } from './components/ProfilePanel';
import { PersonForm } from './components/PersonForm';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Toast } from './components/Toast';
import { LeafBurst } from './components/LeafBurst';
import { ExportDialog } from './components/ExportDialog';
import { CombineDialog } from './components/CombineDialog';
import { combineFamilies, type CombineLink } from './combine';
import {
  CANVAS_THEMES,
  loadCanvasTheme,
  THEME_STORAGE_KEY,
  type CanvasThemeId,
} from './canvasThemes';
import { downloadTreeImage } from './exportImage';
import {
  accentFor,
  collectSubtree,
  countPeople,
  defaultRoleFor,
  descendantCounts,
  familyStats,
  findParentId,
  loadFamily,
  makeId,
  SAMPLE_FAMILY,
  sanitizeFamily,
  STORAGE_KEY,
} from './data';
import { layoutTree } from './treeLayout';
import type {
  ConfirmState,
  EditorMode,
  EditorState,
  FamilyState,
  FocusRequest,
  Partner,
  PersonInfo,
  PersonNode,
  ToastAction,
  ToastState,
} from './types';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const handleChange = () => setMatches(media.matches);
    handleChange();
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [query]);

  return matches;
}

function infoOf(source: PersonInfo): PersonInfo {
  return {
    name: source.name,
    role: source.role,
    birth: source.birth,
    death: source.death,
    place: source.place,
    note: source.note,
    photo: source.photo,
  };
}

export default function App() {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [family, setFamily] = useState<FamilyState>(() => loadFamily());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [recentId, setRecentId] = useState<string | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [fitRequest, setFitRequest] = useState(0);
  const [canvasTheme, setCanvasTheme] = useState<CanvasThemeId>(() => loadCanvasTheme());
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [combineOpen, setCombineOpen] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);
  const storageWarned = useRef(false);

  const layout = useMemo(() => layoutTree(family), [family]);
  const stats = useMemo(() => familyStats(family), [family]);
  const selectedNode = selectedId ? family.nodes[selectedId] ?? null : null;
  const hasParent = selectedId ? Boolean(findParentId(selectedId, family.nodes)) : false;
  const counts = useMemo(
    () =>
      selectedId
        ? descendantCounts(selectedId, family.nodes)
        : { children: 0, grandchildren: 0, total: 0 },
    [selectedId, family.nodes],
  );
  const panelOpen = Boolean(editor || selectedNode);

  const showToast = useCallback(
    (message: string, tone: ToastState['tone'] = 'success', action?: ToastAction) => {
      setToast({ id: Date.now() + Math.random(), message, tone, action });
    },
    [],
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(family));
      storageWarned.current = false;
    } catch {
      if (!storageWarned.current) {
        storageWarned.current = true;
        showToast('Local storage is full. Export a backup, then remove a few photos.', 'error');
      }
    }
  }, [family, showToast]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, canvasTheme);
    } catch {
      // The scene still works for this visit when storage is blocked.
    }
  }, [canvasTheme]);

  useEffect(() => {
    if (!toast) return;
    const lifetime = toast.action ? 6500 : 3400;
    const timer = window.setTimeout(() => {
      setToast((current) => (current && current.id === toast.id ? null : current));
    }, lifetime);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!recentId) return;
    const timer = window.setTimeout(() => {
      setRecentId((current) => (current === recentId ? null : current));
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [recentId]);

  useEffect(() => {
    if (!burstKey) return;
    const timer = window.setTimeout(() => setBurstKey(0), 1700);
    return () => window.clearTimeout(timer);
  }, [burstKey]);

  const searchResults = useMemo<SearchResult[]>(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const results: SearchResult[] = [];
    for (const node of Object.values(family.nodes)) {
      if (node.name.toLowerCase().includes(needle)) {
        results.push({
          key: node.id,
          nodeId: node.id,
          name: node.name,
          subtitle: node.role || 'Family member',
          photo: node.photo,
        });
      }
      if (node.partner && node.partner.name.toLowerCase().includes(needle)) {
        results.push({
          key: node.partner.id,
          nodeId: node.id,
          name: node.partner.name,
          subtitle: `Partner of ${node.name}`,
          photo: node.partner.photo,
        });
      }
    }
    return results.slice(0, 8);
  }, [family.nodes, query]);

  const matchedIds = useMemo(() => new Set(searchResults.map((result) => result.nodeId)), [searchResults]);
  const isSearching = query.trim().length > 0;

  const openEditor = (mode: EditorMode, nodeId?: string) => {
    setEditor({ mode, nodeId, nonce: Date.now() });
  };

  const handleSelect = (id: string | null) => {
    if (editor) {
      if (id) {
        setEditor(null);
        setSelectedId(id);
        setFocusRequest({ id, nonce: Date.now() });
      }
      return;
    }
    if (id && id !== selectedId) {
      setSelectedId(id);
      setFocusRequest({ id, nonce: Date.now() });
    } else if (!id) {
      setSelectedId(null);
    }
  };

  const handleHeaderAdd = () => {
    if (selectedNode) {
      openEditor('add-child', selectedNode.id);
      return;
    }
    const firstRoot = family.rootIds.find((id) => Boolean(family.nodes[id]));
    if (firstRoot) {
      openEditor('add-child', firstRoot);
    } else {
      openEditor('add-root');
    }
  };

  const handleToggleCollapse = (id: string) => {
    setFamily((previous) => {
      const node = previous.nodes[id];
      if (!node) return previous;
      return {
        ...previous,
        nodes: { ...previous.nodes, [id]: { ...node, collapsed: !node.collapsed } },
      };
    });
  };

  const handleCollapseAll = () => {
    setFamily((previous) => {
      const nodes = { ...previous.nodes };
      for (const node of Object.values(nodes)) {
        if (node.children.length > 0) nodes[node.id] = { ...node, collapsed: true };
      }
      return { ...previous, nodes };
    });
    setSelectedId(null);
    setEditor(null);
    setFitRequest((value) => value + 1);
    showToast('All branches folded. Select any badge to open one again.', 'info');
  };

  const handleExpandAll = () => {
    setFamily((previous) => {
      const nodes = { ...previous.nodes };
      for (const node of Object.values(nodes)) {
        if (node.collapsed) nodes[node.id] = { ...node, collapsed: false };
      }
      return { ...previous, nodes };
    });
    setFitRequest((value) => value + 1);
  };

  const handleSave = (info: PersonInfo) => {
    if (!editor) return;
    const mode = editor.mode;
    const targetId = editor.nodeId;

    if (mode === 'edit-person' && targetId) {
      setFamily((previous) => {
        const node = previous.nodes[targetId];
        if (!node) return previous;
        return { ...previous, nodes: { ...previous.nodes, [targetId]: { ...node, ...info } } };
      });
      setEditor(null);
      setSelectedId(targetId);
      setRecentId(targetId);
      showToast('Profile updated.', 'success');
      return;
    }

    if (mode === 'edit-partner' && targetId) {
      setFamily((previous) => {
        const node = previous.nodes[targetId];
        if (!node || !node.partner) return previous;
        return {
          ...previous,
          nodes: {
            ...previous.nodes,
            [targetId]: { ...node, partner: { ...node.partner, ...info } },
          },
        };
      });
      setEditor(null);
      setSelectedId(targetId);
      setRecentId(targetId);
      showToast('Partner details updated.', 'success');
      return;
    }

    if (mode !== 'add-root' && (!targetId || !family.nodes[targetId])) return;

    const newId = makeId('p');
    const focusId = mode === 'add-partner' ? (targetId as string) : newId;
    const isFirstRoot = mode === 'add-root' && family.rootIds.length === 0;

    setFamily((previous) => {
      if (mode === 'add-partner') {
        const target = targetId ? previous.nodes[targetId] : undefined;
        if (!target || target.partner) return previous;
        const partner: Partner = {
          id: makeId('partner'),
          ...info,
          role: info.role.trim() || defaultRoleFor(mode),
        };
        return {
          ...previous,
          nodes: { ...previous.nodes, [target.id]: { ...target, partner } },
        };
      }

      const newNode: PersonNode = {
        id: newId,
        ...info,
        role: info.role.trim() || defaultRoleFor(mode),
        children: [],
      };

      if (mode === 'add-child' && targetId) {
        const parent = previous.nodes[targetId];
        if (!parent) return previous;
        return {
          ...previous,
          nodes: {
            ...previous.nodes,
            [newId]: newNode,
            [parent.id]: { ...parent, children: [...parent.children, newId], collapsed: false },
          },
        };
      }

      if (mode === 'add-sibling' && targetId) {
        const parentId = findParentId(targetId, previous.nodes);
        if (!parentId) return previous;
        const parent = previous.nodes[parentId];
        const children = [...parent.children];
        const index = children.indexOf(targetId);
        children.splice(index + 1, 0, newId);
        return {
          ...previous,
          nodes: {
            ...previous.nodes,
            [newId]: newNode,
            [parentId]: { ...parent, children, collapsed: false },
          },
        };
      }

      if (mode === 'add-parent' && targetId) {
        const target = previous.nodes[targetId];
        if (!target) return previous;
        const newParent: PersonNode = { ...newNode, children: [targetId] };
        const nodes: Record<string, PersonNode> = { ...previous.nodes, [newId]: newParent };
        let rootIds = previous.rootIds;
        const oldParentId = findParentId(targetId, previous.nodes);
        if (oldParentId) {
          const oldParent = previous.nodes[oldParentId];
          nodes[oldParentId] = {
            ...oldParent,
            children: oldParent.children.map((childId) => (childId === targetId ? newId : childId)),
          };
        } else if (rootIds.includes(targetId)) {
          rootIds = rootIds.map((rootId) => (rootId === targetId ? newId : rootId));
        } else {
          rootIds = [...rootIds, newId];
        }
        return { ...previous, nodes, rootIds };
      }

      return {
        ...previous,
        nodes: { ...previous.nodes, [newId]: newNode },
        rootIds: [...previous.rootIds, newId],
      };
    });

    setSelectedId(focusId);
    setRecentId(focusId);
    setEditor(null);
    setQuery('');
    setBurstKey((value) => value + 1);

    if (isFirstRoot) {
      window.setTimeout(() => setFitRequest((value) => value + 1), 0);
      showToast(`${info.name} is the first name on the canvas.`, 'success');
    } else {
      setFocusRequest({ id: focusId, nonce: Date.now() });
      if (mode === 'add-partner') {
        showToast(`${info.name} joined as a partner.`, 'success');
      } else if (mode === 'add-sibling') {
        showToast(`${info.name} joined as a sibling.`, 'success');
      } else if (mode === 'add-parent') {
        showToast(`${info.name} was added to an earlier generation.`, 'success');
      } else {
        showToast(`${info.name} joined the family.`, 'success');
      }
    }
  };

  const requestRemovePartner = (nodeId: string) => {
    const node = family.nodes[nodeId];
    const partner = node?.partner;
    if (!node || !partner) return;
    const before = family;
    setConfirm({
      title: `Remove ${partner.name}?`,
      message: `This removes ${partner.name} from ${node.name}'s card. The rest of the branch stays. You can undo right after.`,
      confirmLabel: 'Remove partner',
      tone: 'danger',
      onConfirm: () => {
        setFamily((previous) => {
          const current = previous.nodes[nodeId];
          if (!current) return previous;
          const nextNode = { ...current };
          delete nextNode.partner;
          return { ...previous, nodes: { ...previous.nodes, [nodeId]: nextNode } };
        });
        setEditor(null);
        setSelectedId(nodeId);
        showToast(`${partner.name} was removed from the card.`, 'info', {
          label: 'Undo',
          onClick: () => {
            setFamily(before);
            setSelectedId(nodeId);
            setToast(null);
          },
        });
      },
    });
  };

  const requestDelete = (id: string) => {
    const node = family.nodes[id];
    if (!node) return;
    const removedIds = collectSubtree(id, family.nodes);
    let removedPeople = 0;
    for (const removedId of removedIds) {
      const current = family.nodes[removedId];
      if (current) removedPeople += 1 + (current.partner ? 1 : 0);
    }
    const before = family;
    const branchNote = removedIds.size > 1 ? ' plus everyone below them' : '';
    setConfirm({
      title: 'Remove from the tree?',
      message: `This removes ${node.name}${node.partner ? ` and ${node.partner.name}` : ''}${branchNote} — ${removedPeople} ${removedPeople === 1 ? 'person' : 'people'} in total. You can undo right after.`,
      confirmLabel: `Remove ${removedPeople} ${removedPeople === 1 ? 'person' : 'people'}`,
      tone: 'danger',
      onConfirm: () => {
        setFamily((previous) => {
          const idsToRemove = collectSubtree(id, previous.nodes);
          const nodes = { ...previous.nodes };
          const promoted: string[] = [];
          for (const removedId of idsToRemove) {
            for (const childId of previous.nodes[removedId].children) {
              if (!idsToRemove.has(childId)) promoted.push(childId);
            }
            delete nodes[removedId];
          }
          const keptRoots = previous.rootIds.filter((rootId) => !idsToRemove.has(rootId));
          const rootIds = Array.from(new Set([...keptRoots, ...promoted]));
          for (const current of Object.values(nodes)) {
            if (current.children.some((childId) => idsToRemove.has(childId))) {
              nodes[current.id] = {
                ...current,
                children: current.children.filter((childId) => !idsToRemove.has(childId)),
              };
            }
          }
          return { ...previous, nodes, rootIds };
        });
        setSelectedId(null);
        setEditor(null);
        setRecentId(null);
        showToast(`${node.name} was removed from the tree.`, 'info', {
          label: 'Undo',
          onClick: () => {
            setFamily(before);
            setSelectedId(id);
            setFitRequest((value) => value + 1);
            setToast(null);
          },
        });
      },
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(family, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `branches-family-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Backup downloaded.', 'success');
  };

  const handleExportImage = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      // The picture always shows the whole family, even branches folded on screen.
      const nodes: Record<string, PersonNode> = {};
      for (const [id, node] of Object.entries(family.nodes)) {
        nodes[id] = node.collapsed ? { ...node, collapsed: false } : node;
      }
      const expanded: FamilyState = { ...family, nodes };
      const exportLayout = layoutTree(expanded);
      const result = await downloadTreeImage(expanded, exportLayout, canvasTheme);
      setExportOpen(false);
      showToast(`Tree image downloaded — ${result.width} × ${result.height} px.`, 'success');
    } catch {
      showToast('The image could not be created. Try again.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const sanitized = sanitizeFamily(JSON.parse(text));
      if (!sanitized) throw new Error('Not a family tree file');
      const before = family;
      const people = countPeople(sanitized.nodes);
      setFamily(sanitized);
      setSelectedId(null);
      setEditor(null);
      setQuery('');
      setRecentId(null);
      setFitRequest((value) => value + 1);
      const canUndo = Object.keys(before.nodes).length > 0;
      showToast(
        `Imported ${people} ${people === 1 ? 'person' : 'people'}.`,
        'success',
        canUndo
          ? {
              label: 'Undo',
              onClick: () => {
                setFamily(before);
                setSelectedId(null);
                setFitRequest((value) => value + 1);
                setToast(null);
              },
            }
          : undefined,
      );
    } catch {
      showToast('That file could not be read as a Branches backup.', 'error');
    }
  };

  const handleCombine = (incoming: FamilyState, link: CombineLink | null) => {
    const before = family;
    const result = combineFamilies(family, incoming, link);
    const people = countPeople(result.family.nodes);
    setFamily(result.family);
    setCombineOpen(false);
    setSelectedId(null);
    setEditor(null);
    setQuery('');
    setRecentId(null);
    setFitRequest((value) => value + 1);
    const matched =
      result.matchedPeople > 0
        ? ` ${result.matchedPeople} ${result.matchedPeople === 1 ? 'match was' : 'matches were'} kept once.`
        : '';
    showToast(`Trees combined — ${people} ${people === 1 ? 'person' : 'people'} on the canvas.${matched}`, 'success', {
      label: 'Undo',
      onClick: () => {
        setFamily(before);
        setSelectedId(null);
        setFitRequest((value) => value + 1);
        setToast(null);
      },
    });
  };

  const requestResetSample = () => {
    const before = family;
    setConfirm({
      title: 'Restore the sample family?',
      message: 'Your current tree will be replaced by the Bennett family. You can undo right after.',
      confirmLabel: 'Restore sample',
      tone: 'primary',
      onConfirm: () => {
        setFamily(SAMPLE_FAMILY);
        setSelectedId(null);
        setEditor(null);
        setQuery('');
        setRecentId(null);
        setFitRequest((value) => value + 1);
        showToast('The Bennett family is back.', 'success', {
          label: 'Undo',
          onClick: () => {
            setFamily(before);
            setSelectedId(null);
            setFitRequest((value) => value + 1);
            setToast(null);
          },
        });
      },
    });
  };

  const requestClearAll = () => {
    if (Object.keys(family.nodes).length === 0) {
      showToast('The canvas is already clear.', 'info');
      return;
    }
    const before = family;
    const people = countPeople(family.nodes);
    setConfirm({
      title: 'Clear the whole canvas?',
      message: `This removes all ${people} ${people === 1 ? 'person' : 'people'} from the canvas. Export a backup first if you want to keep them. You can undo right after.`,
      confirmLabel: 'Clear canvas',
      tone: 'danger',
      onConfirm: () => {
        setFamily({ version: 1, rootIds: [], nodes: {} });
        setSelectedId(null);
        setEditor(null);
        setQuery('');
        setRecentId(null);
        showToast('Canvas cleared.', 'info', {
          label: 'Undo',
          onClick: () => {
            setFamily(before);
            setSelectedId(null);
            setFitRequest((value) => value + 1);
            setToast(null);
          },
        });
      },
    });
  };

  const handlePickResult = (nodeId: string) => {
    if (!family.nodes[nodeId]) return;
    setEditor(null);
    setSelectedId(nodeId);
    setFocusRequest({ id: nodeId, nonce: Date.now() });
    setRecentId(nodeId);
    setQuery('');
  };

  const editorProps = (() => {
    if (!editor) return null;
    const target = editor.nodeId ? family.nodes[editor.nodeId] : undefined;
    const mode = editor.mode;
    let initial: PersonInfo | undefined;
    let eyebrow = '';
    let title = '';
    let subtitle = '';
    let submitLabel = '';
    let defaultRole = defaultRoleFor(mode);
    let accent = accentFor(editor.nodeId ?? 'new-root');
    let partnerToRemove: (() => void) | undefined;

    if (mode === 'add-child') {
      eyebrow = 'Grow the tree';
      title = 'Add a child';
      subtitle = target
        ? `A new branch under ${target.name}${target.partner ? ` & ${target.partner.name}` : ''}.`
        : 'A new branch for your family.';
      submitLabel = 'Add child';
    } else if (mode === 'add-partner') {
      eyebrow = 'Join two stories';
      title = 'Add a partner';
      subtitle = target ? `A life partner for ${target.name}.` : 'A life partner for this family member.';
      submitLabel = 'Add partner';
    } else if (mode === 'add-parent') {
      eyebrow = 'Look further back';
      title = 'Add a parent';
      subtitle = target ? `A new generation above ${target.name}.` : 'A new generation above this family member.';
      submitLabel = 'Add parent';
    } else if (mode === 'add-sibling') {
      eyebrow = 'Grow the tree';
      title = 'Add a sibling';
      subtitle = target ? `A brother or sister for ${target.name}.` : 'A brother or sister.';
      submitLabel = 'Add sibling';
    } else if (mode === 'add-root') {
      eyebrow = 'A fresh start';
      title = 'Add a family member';
      subtitle = 'The first name on a new canvas.';
      submitLabel = 'Add member';
      accent = accentFor('new-root');
    } else if (mode === 'edit-person') {
      eyebrow = 'Edit details';
      title = 'Edit profile';
      subtitle = 'Keep this chapter of the family story up to date.';
      submitLabel = 'Save changes';
      if (target) {
        initial = infoOf(target);
        defaultRole = target.role || 'Family member';
        accent = accentFor(target.id);
      }
    } else if (mode === 'edit-partner') {
      eyebrow = 'Edit details';
      title = 'Edit partner';
      submitLabel = 'Save changes';
      if (target?.partner) {
        initial = infoOf(target.partner);
        defaultRole = target.partner.role || 'Partner';
        accent = accentFor(target.partner.id);
        subtitle = `Update the details for ${target.partner.name}.`;
        partnerToRemove = () => requestRemovePartner(target.id);
      } else {
        subtitle = 'Update partner details.';
      }
    }

    return {
      eyebrow,
      title,
      subtitle,
      submitLabel,
      defaultRole,
      initial,
      accent,
      isMobile,
      onCancel: () => setEditor(null),
      onSave: handleSave,
      onRemovePartner: partnerToRemove,
    };
  })();

  return (
    <div className="app">
      <Header
        stats={stats}
        theme={canvasTheme}
        onThemeChange={setCanvasTheme}
        query={query}
        onQueryChange={setQuery}
        searchResults={searchResults}
        onPickResult={handlePickResult}
        onAdd={handleHeaderAdd}
        onOpenExport={() => setExportOpen(true)}
        onImport={() => importInputRef.current?.click()}
        onOpenCombine={() => setCombineOpen(true)}
        onResetSample={requestResetSample}
        onClearAll={requestClearAll}
      />

      <main className="workspace">
        <TreeCanvas
          layout={layout}
          canvasTheme={canvasTheme}
          family={family}
          selectedId={selectedId}
          recentId={recentId}
          matchedIds={matchedIds}
          isSearching={isSearching}
          focusRequest={focusRequest}
          fitRequest={fitRequest}
          panelOpen={panelOpen}
          isMobile={isMobile}
          onSelect={handleSelect}
          onAddChild={(id) => openEditor('add-child', id)}
          onToggleCollapse={handleToggleCollapse}
          onCollapseAll={handleCollapseAll}
          onExpandAll={handleExpandAll}
          onAddFirst={() => openEditor('add-root')}
        />

        <AnimatePresence mode="wait">
          {editor && editorProps ? (
            <PersonForm key={`form-${editor.nonce}`} {...editorProps} />
          ) : selectedNode ? (
            <ProfilePanel
              key={`profile-${selectedNode.id}`}
              node={selectedNode}
              hasParent={hasParent}
              counts={counts}
              isMobile={isMobile}
              onClose={() => {
                setSelectedId(null);
                setEditor(null);
              }}
              onAddChild={() => openEditor('add-child', selectedNode.id)}
              onAddPartner={() => openEditor('add-partner', selectedNode.id)}
              onEditPartner={() => openEditor('edit-partner', selectedNode.id)}
              onAddParent={() => openEditor('add-parent', selectedNode.id)}
              onAddSibling={() => openEditor('add-sibling', selectedNode.id)}
              onEdit={() => openEditor('edit-person', selectedNode.id)}
              onDelete={() => requestDelete(selectedNode.id)}
            />
          ) : null}
        </AnimatePresence>

        <AnimatePresence>{toast && <Toast key={toast.id} toast={toast} />}</AnimatePresence>
        <AnimatePresence>
          {confirm && <ConfirmDialog key={`${confirm.title}-${confirm.confirmLabel}`} confirm={confirm} onCancel={() => setConfirm(null)} />}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {exportOpen && (
          <ExportDialog
            key="export-dialog"
            exporting={exporting}
            people={stats.members}
            themeName={CANVAS_THEMES.find((item) => item.id === canvasTheme)?.name ?? 'Old Oak'}
            onClose={() => setExportOpen(false)}
            onDownloadImage={handleExportImage}
            onDownloadBackup={() => {
              handleExport();
              setExportOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {combineOpen && (
          <CombineDialog
            key="combine-dialog"
            current={family}
            onClose={() => setCombineOpen(false)}
            onCombine={handleCombine}
          />
        )}
      </AnimatePresence>

      <LeafBurst burstKey={burstKey} />
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={handleImport}
      />
    </div>
  );
}
