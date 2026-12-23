import { countPeople, makeId, sanitizeFamily } from './data';
import type { FamilyState, Partner, PersonNode } from './types';

export interface CombineLink {
  baseId: string;
  incomingId: string;
}

export interface CombineResult {
  family: FamilyState;
  addedPeople: number;
  matchedPeople: number;
  linked: boolean;
}

function nameKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Two entries describe the same person when the name and birth year agree. */
function signature(info: { name: string; birth: string }): string {
  return `${nameKey(info.name)}|${info.birth.trim()}`;
}

/**
 * Adds the incoming forest to the base forest.
 * People who already exist in the base tree are kept once.
 * With a link, one person from each tree becomes a couple and their children share a branch.
 */
export function combineFamilies(
  base: FamilyState,
  incoming: FamilyState,
  link: CombineLink | null = null,
): CombineResult {
  const basePeople = countPeople(base.nodes);

  const baseBySignature = new Map<string, string>();
  const partnerBySignature = new Map<string, string>();
  for (const node of Object.values(base.nodes)) {
    const sig = signature(node);
    if (!baseBySignature.has(sig)) baseBySignature.set(sig, node.id);
    if (node.partner) {
      const partnerSig = signature(node.partner);
      if (!partnerBySignature.has(partnerSig)) partnerBySignature.set(partnerSig, node.id);
    }
  }

  const linked =
    link &&
    base.nodes[link.baseId] &&
    !base.nodes[link.baseId].partner &&
    incoming.nodes[link.incomingId] &&
    !incoming.nodes[link.incomingId].partner
      ? link
      : null;

  const usedIds = new Set(Object.keys(base.nodes));
  const idMap = new Map<string, string>();
  const freshIds = new Set<string>();
  const matchedBaseIds = new Set<string>();

  // First pass: decide the final id of each incoming node.
  for (const node of Object.values(incoming.nodes)) {
    if (linked && node.id === linked.incomingId) continue;
    const sig = signature(node);
    const match = baseBySignature.get(sig) ?? partnerBySignature.get(sig);
    if (match) {
      idMap.set(node.id, match);
      matchedBaseIds.add(match);
      continue;
    }
    let nextId = node.id;
    if (usedIds.has(nextId)) nextId = makeId('p');
    usedIds.add(nextId);
    idMap.set(node.id, nextId);
    freshIds.add(node.id);
  }

  const nodes: Record<string, PersonNode> = {};
  for (const [id, node] of Object.entries(base.nodes)) {
    nodes[id] = { ...node, children: [...node.children] };
  }

  const mapChildren = (ids: string[]): string[] =>
    ids.map((id) => idMap.get(id)).filter((id): id is string => Boolean(id));

  // Second pass: build the nodes and join the branches.
  for (const node of Object.values(incoming.nodes)) {
    const partnerBase = linked && node.id === linked.incomingId ? nodes[linked.baseId] : undefined;
    if (partnerBase) {
      const partner: Partner = {
        id: makeId('partner'),
        name: node.name,
        role: node.role.trim() || 'Partner',
        birth: node.birth,
        death: node.death,
        place: node.place,
        note: node.note,
        photo: node.photo,
      };
      nodes[partnerBase.id] = {
        ...partnerBase,
        partner,
        children: Array.from(new Set([...partnerBase.children, ...mapChildren(node.children)])),
        collapsed: false,
      };
      continue;
    }

    const targetId = idMap.get(node.id);
    if (!targetId) continue;

    if (freshIds.has(node.id)) {
      nodes[targetId] = { ...node, id: targetId, children: mapChildren(node.children) };
      continue;
    }

    // The person is already on the base canvas: fill gaps, do not overwrite stories.
    const existing = nodes[targetId];
    if (!existing) continue;
    const nextChildren = Array.from(new Set([...existing.children, ...mapChildren(node.children)]));
    const nextPartner = !existing.partner && node.partner ? { ...node.partner } : existing.partner;
    nodes[targetId] = {
      ...existing,
      partner: nextPartner,
      children: nextChildren,
      collapsed: nextChildren.length > existing.children.length ? false : existing.collapsed,
    };
  }

  const rootIds = [...base.rootIds];
  for (const rootId of incoming.rootIds) {
    if (linked && rootId === linked.incomingId) continue;
    const mapped = idMap.get(rootId);
    if (mapped && !rootIds.includes(mapped)) rootIds.push(mapped);
  }

  const family = sanitizeFamily({ version: 1, rootIds, nodes }) ?? {
    version: 1,
    rootIds,
    nodes,
  };

  return {
    family,
    addedPeople: countPeople(family.nodes) - basePeople,
    matchedPeople: matchedBaseIds.size,
    linked: Boolean(linked),
  };
}
