/** Family trees for the exported website: who stands at the head of each line, and the lines below. No Obsidian here. */

export interface TreePerson {
	key: string;
	parents: string[];
	children: string[];
	partners: string[];
}

export interface TreeNode {
	key: string;
	partners: string[];
	children: TreeNode[];
	/** Already drawn higher up the page, so their line isn't repeated. */
	repeat?: boolean;
}

export function familyTrees(people: TreePerson[]): TreeNode[] {
	const byKey = new Map(people.map((p) => [p.key, p]));
	const known = (keys: string[]) => [...new Set(keys)].filter((k) => byKey.has(k));
	const hasParents = (k: string) => known(byKey.get(k)!.parents).length > 0;
	const drawn = new Set<string>();
	const node = (key: string): TreeNode => {
		const p = byKey.get(key)!;
		const partners = known(p.partners);
		if (drawn.has(key)) return { key, partners: [], children: [], repeat: true };
		drawn.add(key);
		const children = known(p.children);
		// A partner without parents of their own is shown here, not as the head of a second copy of this line.
		for (const k of partners) if (!hasParents(k) && known(byKey.get(k)!.children).every((c) => children.includes(c))) drawn.add(k);
		return { key, partners, children: children.map(node) };
	};
	const out: TreeNode[] = [];
	const heads = people.filter((p) => known(p.children).length && !hasParents(p.key));
	// Lines that start with a couple where neither has parents come before those someone married into.
	for (const p of heads) if (!drawn.has(p.key) && !known(p.partners).some(hasParents)) out.push(node(p.key));
	for (const p of [...heads, ...people.filter((x) => known(x.children).length)]) if (!drawn.has(p.key)) out.push(node(p.key));
	return out;
}
