import type { FamilyState, Partner, PersonInfo, PersonNode } from './types';

export const STORAGE_KEY = 'branches.family.v1';

export const ACCENTS = ['#2f5d46', '#c2673f', '#b5842a', '#6f5b8a', '#3d7a80', '#9a5b52'];

export function accentFor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return ACCENTS[hash % ACCENTS.length];
}

export function lifeSpan(birth: string, death: string): string {
  const b = birth.trim();
  const d = death.trim();
  if (b && d) return `${b} – ${d}`;
  if (b) return `Born ${b}`;
  if (d) return `Passed ${d}`;
  return '';
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function emptyInfo(): PersonInfo {
  return { name: '', role: '', birth: '', death: '', place: '', note: '', photo: '' };
}

export function defaultRoleFor(mode: string): string {
  switch (mode) {
    case 'add-child':
      return 'Child';
    case 'add-partner':
      return 'Partner';
    case 'add-parent':
      return 'Parent';
    case 'add-sibling':
      return 'Sibling';
    case 'add-root':
      return 'Founder';
    default:
      return 'Family member';
  }
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const SAMPLE_FAMILY: FamilyState = {
  version: 1,
  rootIds: ['arthur'],
  nodes: {
    arthur: {
      id: 'arthur',
      name: 'Arthur Bennett',
      role: 'Patriarch',
      birth: '1958',
      death: '',
      place: 'Portland, Oregon',
      note: 'A carpenter who kept every letter, every seed packet, and every promise. Sunday dinners at his long oak table are still the family’s favorite ritual.',
      photo: '/portraits/arthur.jpg',
      partner: {
        id: 'margaret',
        name: 'Margaret Bennett',
        role: 'Matriarch',
        birth: '1960',
        death: '',
        place: 'Portland, Oregon',
        note: 'A retired schoolteacher with a garden full of dahlias and a memory for everyone’s birthday.',
        photo: '/portraits/margaret.jpg',
      },
      children: ['thomas', 'clara'],
    },
    thomas: {
      id: 'thomas',
      name: 'Thomas Bennett',
      role: 'Eldest son',
      birth: '1984',
      death: '',
      place: 'Seattle, Washington',
      note: 'Learned woodworking at his father’s bench. Now builds furniture and tells the longest, warmest stories at dinner.',
      photo: '/portraits/thomas.jpg',
      partner: {
        id: 'linda',
        name: 'Linda Bennett',
        role: 'Daughter-in-law',
        birth: '1986',
        death: '',
        place: 'Seattle, Washington',
        note: 'An architect who sketches houses in the margins of every notebook and makes the best cinnamon rolls in the family.',
        photo: '/portraits/linda.jpg',
      },
      children: ['sophie', 'james'],
    },
    clara: {
      id: 'clara',
      name: 'Clara Bennett',
      role: 'Daughter',
      birth: '1987',
      death: '',
      place: 'Austin, Texas',
      note: 'The family’s unofficial photographer. Her house is full of plants, half-finished puzzles, and people who dropped by for coffee.',
      photo: '/portraits/clara.jpg',
      partner: {
        id: 'daniel',
        name: 'Daniel Reyes',
        role: 'Son-in-law',
        birth: '1985',
        death: '',
        place: 'Austin, Texas',
        note: 'A chef who tests new recipes on the whole family every Sunday and always saves the last tamale for Clara.',
        photo: '/portraits/daniel.jpg',
      },
      children: ['isabella'],
    },
    sophie: {
      id: 'sophie',
      name: 'Sophie Bennett',
      role: 'Granddaughter',
      birth: '2008',
      death: '',
      place: 'Seattle, Washington',
      note: 'Studies marine biology and sends the family voice notes from the tide pools. She keeps a list of every whale she has seen.',
      photo: '/portraits/sophie.jpg',
      children: [],
    },
    james: {
      id: 'james',
      name: 'James Bennett',
      role: 'Grandson',
      birth: '2011',
      death: '',
      place: 'Seattle, Washington',
      note: 'Builds model rockets and keeps a running ranking of the best pancakes in Seattle. His launches are a family event.',
      photo: '/portraits/james.jpg',
      children: [],
    },
    isabella: {
      id: 'isabella',
      name: 'Isabella Reyes',
      role: 'Granddaughter',
      birth: '2012',
      death: '',
      place: 'Austin, Texas',
      note: 'Draws comic strips about the family dog and reads them aloud at dinner. She is currently working on issue number seven.',
      photo: '/portraits/isabella.jpg',
      children: [],
    },
  },
};

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function sanitizePartner(raw: unknown, fallbackId: string): Partner | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const p = raw as Record<string, unknown>;
  const name = asString(p.name).trim();
  if (!name) return undefined;
  return {
    id: asString(p.id) || fallbackId,
    name,
    role: asString(p.role),
    birth: asString(p.birth),
    death: asString(p.death),
    place: asString(p.place),
    note: asString(p.note),
    photo: asString(p.photo),
  };
}

/**
 * Accepts imported or stored data and returns a safe, cycle-free family forest.
 * Returns null when the data is not a family tree at all.
 */
export function sanitizeFamily(raw: unknown): FamilyState | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  if (!input.nodes || typeof input.nodes !== 'object' || Array.isArray(input.nodes)) return null;

  const rawNodes = input.nodes as Record<string, unknown>;
  const nodes: Record<string, PersonNode> = {};

  for (const [key, value] of Object.entries(rawNodes)) {
    if (!value || typeof value !== 'object') continue;
    const n = value as Record<string, unknown>;
    const id = asString(n.id) || key;
    const name = asString(n.name).trim();
    if (!id || !name) continue;
    nodes[id] = {
      id,
      name,
      role: asString(n.role),
      birth: asString(n.birth),
      death: asString(n.death),
      place: asString(n.place),
      note: asString(n.note),
      photo: asString(n.photo),
      partner: sanitizePartner(n.partner, `${id}-partner`),
      children: Array.isArray(n.children) ? n.children.filter((c): c is string => typeof c === 'string') : [],
      collapsed: Boolean(n.collapsed),
    };
  }

  if (Object.keys(nodes).length === 0) {
    return { version: 1, rootIds: [], nodes: {} };
  }

  const rawRoots = Array.isArray(input.rootIds)
    ? input.rootIds.filter((r): r is string => typeof r === 'string' && Boolean(nodes[r]))
    : [];

  const seen = new Set<string>();

  const visit = (id: string, ancestors: Set<string>): boolean => {
    if (seen.has(id)) return false;
    seen.add(id);
    const node = nodes[id];
    const nextAncestors = new Set(ancestors);
    nextAncestors.add(id);
    const kept: string[] = [];
    for (const childId of node.children) {
      if (!nodes[childId] || nextAncestors.has(childId) || seen.has(childId)) continue;
      if (visit(childId, nextAncestors)) kept.push(childId);
    }
    node.children = kept;
    return true;
  };

  const rootIds: string[] = [];
  for (const rootId of rawRoots) {
    if (visit(rootId, new Set())) rootIds.push(rootId);
  }
  for (const id of Object.keys(nodes)) {
    if (!seen.has(id) && visit(id, new Set())) rootIds.push(id);
  }

  return { version: 1, rootIds, nodes };
}

export function loadFamily(): FamilyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = sanitizeFamily(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // A corrupt or unavailable store falls back to the sample family.
  }
  return SAMPLE_FAMILY;
}

export function collectSubtree(id: string, nodes: Record<string, PersonNode>): Set<string> {
  const result = new Set<string>();
  const stack = [id];
  while (stack.length > 0) {
    const current = stack.pop() as string;
    if (result.has(current) || !nodes[current]) continue;
    result.add(current);
    for (const child of nodes[current].children) stack.push(child);
  }
  return result;
}

export function findParentId(id: string, nodes: Record<string, PersonNode>): string | null {
  for (const node of Object.values(nodes)) {
    if (node.children.includes(id)) return node.id;
  }
  return null;
}

export function countPeople(nodes: Record<string, PersonNode>): number {
  return Object.values(nodes).reduce((sum, node) => sum + 1 + (node.partner ? 1 : 0), 0);
}

export function familyStats(family: FamilyState): { members: number; generations: number; branches: number } {
  const nodes = family.nodes;
  const members = countPeople(nodes);
  let generations = 0;
  const depth = (id: string, level: number, guard: Set<string>) => {
    if (guard.has(id) || !nodes[id]) return;
    generations = Math.max(generations, level + 1);
    const nextGuard = new Set(guard);
    nextGuard.add(id);
    for (const child of nodes[id].children) depth(child, level + 1, nextGuard);
  };
  for (const rootId of family.rootIds) depth(rootId, 0, new Set());
  const branches = Object.values(nodes).filter((node) => node.children.length === 0).length;
  return { members, generations, branches };
}

export function descendantCounts(
  id: string,
  nodes: Record<string, PersonNode>,
): { children: number; grandchildren: number; total: number } {
  const node = nodes[id];
  if (!node) return { children: 0, grandchildren: 0, total: 0 };
  const children = node.children.filter((c) => Boolean(nodes[c]));
  let grandchildren = 0;
  for (const childId of children) {
    grandchildren += nodes[childId].children.filter((c) => Boolean(nodes[c])).length;
  }
  const total = Math.max(0, collectSubtree(id, nodes).size - 1);
  return { children: children.length, grandchildren, total };
}
