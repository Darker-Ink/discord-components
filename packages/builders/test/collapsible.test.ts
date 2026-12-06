// Collapsibles (type 24) and overflow menus (type 25, with menu items of type 26) are new in Discord's client
// (build 688118) and not documented yet; their rules here are inferred from the client.
import { describe, expect, it } from 'vitest';
import {
  assignComponentIds,
  canInsert,
  canMove,
  checkInsert,
  collectComponentIds,
  countComponents,
  createNode,
  duplicateNode,
  findNode,
  fromJSON,
  getDocumentStats,
  insertNode,
  isTemplateAllowed,
  moveNode,
  ruleSources,
  sanitize,
  setMode,
  toJSON,
  updateNode,
  validateDocument,
  validateMessage,
  validateRestrictions,
  type BuilderDocument,
  type CollapsibleNode,
  type OverflowMenuNode,
  type SectionNode,
} from '../src/core';
import { codes, errors, fixture } from './helpers';

const CV2 = 32768;
const text = (content = 'text') => ({ type: 10, content });
const item = (label: string, custom_id = label.toLowerCase()) => ({ type: 26, style: 1, label, custom_id });
const menu = (...items: object[]) => ({ type: 25, groups: [{ components: items }] });
const collapsible = (...components: object[]) => ({ type: 24, items: [{ label: 'Item', components }] });
const button = (custom_id: string) => ({ type: 2, style: 2, label: custom_id, custom_id });
const validate = (components: unknown[], flags = CV2) =>
  validateMessage({ flags, components }, { applicationOwnedWebhook: true });

const showcase = () => fromJSON(fixture('cv2-collapsible-overflow'));

describe('document tree', () => {
  it('finds collapsible items, menu groups and the components in them', () => {
    const doc = showcase();
    const root = doc.components[0] as CollapsibleNode;
    const first = findNode(doc, root.items[0].uid)!;
    expect(first.kind).toBe('collapsibleItem');
    expect(first.path).toEqual(['components', 0, 'items', 0]);
    const section = root.items[0].components[1] as SectionNode;
    const overflow = section.accessory as OverflowMenuNode;
    expect(findNode(doc, overflow.uid)!.kind).toBe('overflowMenu');
    expect(findNode(doc, overflow.groups[1].uid)!.kind).toBe('menuGroup');
    const danger = findNode(doc, overflow.groups[1].components[0].uid)!;
    expect(danger.kind).toBe('menuActionItem');
    expect(danger.path).toEqual([
      'components',
      0,
      'items',
      0,
      'components',
      1,
      'accessory',
      'groups',
      1,
      'components',
      0,
    ]);
  });

  it("tells a collapsible's items from a gallery's", () => {
    const doc = fromJSON({
      flags: CV2,
      components: [{ type: 12, items: [{ media: { url: 'https://example.com/a.png' } }] }, collapsible(text())],
    });
    const gallery = doc.components[0] as { items: { uid: string }[] };
    expect(findNode(doc, gallery.items[0].uid)!.kind).toBe('mediaGalleryItem');
    expect(findNode(doc, (doc.components[1] as CollapsibleNode).items[0].uid)!.kind).toBe('collapsibleItem');
  });

  it('counts menu items towards the 40 but not items or groups', () => {
    // collapsible, text, section, text, menu, 4 items; row, button, menu, item; container, text, collapsible, text
    expect(countComponents(showcase())).toBe(17);
    expect(getDocumentStats(showcase()).componentCount).toBe(17);
  });

  it('counts text display characters inside collapsibles', () => {
    const doc = fromJSON({ flags: CV2, components: [collapsible(text('12345'))] });
    expect(getDocumentStats(doc).textDisplayCharacters).toBe(5);
  });

  it('maps validation issues inside items and groups to their nodes', () => {
    const doc = fromJSON({ flags: CV2, components: [{ type: 24, items: [{ label: '', components: [menu()] }] }] });
    const issues = validateDocument(doc, { applicationOwnedWebhook: true });
    const itemUid = (doc.components[0] as CollapsibleNode).items[0].uid;
    expect(issues.find((issue) => issue.path.at(-1) === 'label')).toMatchObject({ nodeId: itemUid, field: 'label' });
  });

  it('assigns component ids inside items and groups, but not to them', () => {
    const [result] = assignComponentIds([
      { type: 24, items: [{ label: 'a', components: [menu(item('A'))] }] },
    ]) as unknown as {
      id: number;
      items: { id?: number; components: { id: number; groups: { id?: number; components: { id: number }[] }[] }[] }[];
    }[];
    expect(result.id).toBe(1);
    expect(result.items[0].id).toBeUndefined();
    expect(result.items[0].components[0].id).toBe(2);
    expect(result.items[0].components[0].groups[0].id).toBeUndefined();
    expect(result.items[0].components[0].groups[0].components[0].id).toBe(3);
    expect(collectComponentIds(fixture('cv2-collapsible-overflow').components!)).toEqual(new Set([40]));
  });
});

describe('templates', () => {
  it('make a collapsible with an item and a text display, and a menu with one action', () => {
    expect(toJSON({ ...fromJSON({ flags: CV2 }), components: [createNode('collapsible')] }).components).toEqual([
      { type: 24, items: [{ label: 'Item 1', components: [{ type: 10, content: '' }] }] },
    ]);
    const overflow = createNode<OverflowMenuNode>('overflow-menu');
    expect(overflow.groups[0].components[0]).toMatchObject({ type: 26, style: 1, label: 'Action' });
    expect(overflow.groups[0].components[0]).toHaveProperty('custom_id', expect.stringMatching(/^menu-item-/));
  });

  it("are left out when the restrictions don't allow them", () => {
    expect(isTemplateAllowed('collapsible', { components: { collapsible: false } })).toBe(false);
    expect(isTemplateAllowed('overflow-menu', { components: { overflowMenu: false } })).toBe(false);
    expect(isTemplateAllowed('collapsible', { modes: ['classic'] })).toBe(false);
  });
});

describe('nesting rules', () => {
  const doc = (components: unknown[], flags = CV2) => fromJSON({ flags, components });

  it('puts collapsibles at the top level and in containers of Components v2 messages', () => {
    expect(canInsert(doc([]), 'collapsible', { parentId: null })).toBe(true);
    expect(checkInsert(doc([], 0), 'collapsible', { parentId: null })).toMatchObject({
      ok: false,
      reason: 'A collapsible needs a Components v2 message',
    });
    const withContainer = doc([{ type: 17, components: [text()] }]);
    expect(canInsert(withContainer, 'collapsible', { parentId: withContainer.components[0].uid })).toBe(true);
  });

  it("fills a collapsible's items with what a container holds, except containers and collapsibles", () => {
    const d = doc([collapsible(text())]);
    const itemUid = (d.components[0] as CollapsibleNode).items[0].uid;
    for (const type of ['text-display', 'section', 'action-row', 'media-gallery', 'file', 'separator'] as const) {
      expect(canInsert(d, type, { parentId: itemUid })).toBe(true);
    }
    expect(canInsert(d, 'collapsible', { parentId: itemUid })).toBe(false);
    expect(canInsert(d, 'container', { parentId: itemUid })).toBe(false);
    expect(canInsert(d, 'collapsible-item', { parentId: d.components[0].uid })).toBe(true);
    expect(canInsert(d, 'text-display', { parentId: d.components[0].uid })).toBe(false);
  });

  it('puts overflow menus in a section accessory or a row of buttons, one per row, in a place of the 5', () => {
    const d = doc([
      { type: 9, components: [text()] },
      { type: 1, components: [button('a')] },
      { type: 1, components: [{ type: 3, custom_id: 's', options: [{ label: 'a', value: 'a' }] }] },
      { type: 1, components: ['a', 'b', 'c', 'd', 'e'].map(button) },
    ]);
    const [section, row, selectRow, fullRow] = d.components;
    expect(canInsert(d, 'overflow-menu', { parentId: section.uid })).toBe(true);
    expect(findNode(insertNode(d, { parentId: section.uid }, 'overflow-menu').doc, section.uid)!.node).toHaveProperty(
      'accessory.type',
      25,
    );
    expect(canInsert(d, 'overflow-menu', { parentId: row.uid })).toBe(true);
    expect(checkInsert(d, 'overflow-menu', { parentId: selectRow.uid }).ok).toBe(false);
    expect(checkInsert(d, 'overflow-menu', { parentId: fullRow.uid }).ok).toBe(false);
    expect(canInsert(d, 'overflow-menu', { parentId: null })).toBe(false);

    const withMenu = insertNode(d, { parentId: row.uid }, 'overflow-menu').doc;
    expect(checkInsert(withMenu, 'overflow-menu', { parentId: row.uid })).toMatchObject({
      ok: false,
      reason: 'An action row can have only one overflow menu',
    });
    expect(canInsert(withMenu, 'button', { parentId: row.uid })).toBe(true);
    expect(canInsert(withMenu, 'string-select', { parentId: row.uid })).toBe(false);
  });

  it('keeps overflow menus out of classic messages', () => {
    const d = doc([{ type: 1, components: [button('a')] }], 0);
    expect(canInsert(d, 'overflow-menu', { parentId: d.components[0].uid })).toBe(false);
  });

  it('fills menus with groups and groups with menu items only', () => {
    const d = doc([{ type: 9, components: [text()], accessory: menu(item('A')) }]);
    const overflow = (d.components[0] as SectionNode).accessory as OverflowMenuNode;
    const group = overflow.groups[0];
    expect(canInsert(d, 'menu-group', { parentId: overflow.uid })).toBe(true);
    expect(canInsert(d, 'menu-action-item', { parentId: group.uid })).toBe(true);
    expect(canInsert(d, 'button', { parentId: group.uid })).toBe(false);
    expect(canInsert(d, 'menu-action-item', { parentId: overflow.uid })).toBe(false);
  });

  it('moves components into and out of collapsible items', () => {
    const d = doc([text('outside'), collapsible(text('inside'))]);
    const [outside, box] = d.components as [{ uid: string }, CollapsibleNode];
    const itemUid = box.items[0].uid;
    expect(canMove(d, outside.uid, { parentId: itemUid, index: 0 })).toBe(true);
    const moved = moveNode(d, outside.uid, { parentId: itemUid, index: 0 });
    expect(toJSON(moved).components).toEqual([
      { type: 24, items: [{ label: 'Item', components: [text('outside'), text('inside')] }] },
    ]);
    expect(canMove(d, box.uid, { parentId: itemUid })).toBe(false);
  });

  it('gives duplicated menu items a unique custom_id', () => {
    const d = doc([{ type: 9, components: [text()], accessory: menu(item('Edit')) }]);
    const actionUid = ((d.components[0] as SectionNode).accessory as OverflowMenuNode).groups[0].components[0].uid;
    const result = duplicateNode(d, actionUid);
    const json = toJSON(result.doc).components![0] as {
      accessory: { groups: { components: { custom_id: string }[] }[] };
    };
    expect(json.accessory.groups[0].components.map((entry) => entry.custom_id)).toEqual(['edit', 'edit-copy']);
  });

  it('writes `expanded` when an item is opened, and drops it when closed', () => {
    const d = doc([collapsible(text())]);
    const itemUid = (d.components[0] as CollapsibleNode).items[0].uid;
    const opened = updateNode(d, itemUid, { expanded: true });
    expect(toJSON(opened).components).toEqual([
      { type: 24, items: [{ label: 'Item', expanded: true, components: [text()] }] },
    ]);
    expect(toJSON(updateNode(opened, itemUid, { expanded: undefined }))).toEqual(toJSON(d));
  });

  it('marks every rule inferred from the client', () => {
    for (const key of [
      'collapsible',
      'collapsiblePlacement',
      'overflowMenu',
      'overflowMenuPlacement',
      'menuActionItem',
    ] as const) {
      expect(ruleSources[key]).toMatchObject({ file: 'client', inferred: true });
      expect(ruleSources[key].note).toMatch(/^From the client, build 688118, not yet documented\./);
    }
  });
});

describe('validation', () => {
  it('accepts the showcase', () => {
    expect(errors(validateMessage(fixture('cv2-collapsible-overflow'), { applicationOwnedWebhook: true }))).toEqual([]);
  });

  it('rejects what the client would throw on and warns about what it hides', () => {
    expect(codes(validate([{ type: 24 }]))).toEqual(['REQUIRED']);
    expect(codes(validate([{ type: 24, items: [{ label: 'a' }] }]))).toEqual(['REQUIRED']);
    expect(codes(validate([{ type: 9, components: [text()], accessory: { type: 25 } }]))).toEqual(['REQUIRED']);
    expect(validate([{ type: 24, items: [] }])).toMatchObject([{ code: 'MIN_ITEMS', severity: 'warning' }]);
    expect(validate([{ type: 24, items: [{ label: 'a', components: [] }] }])).toMatchObject([
      { code: 'MIN_ITEMS', severity: 'warning', path: ['components', 0, 'items', 0, 'components'] },
    ]);
    expect(
      validate([{ type: 9, components: [text()], accessory: { type: 25, groups: [{ components: [] }] } }]),
    ).toMatchObject([
      { code: 'MIN_ITEMS', severity: 'warning', path: ['components', 0, 'accessory', 'groups', 0, 'components'] },
      { code: 'MIN_ITEMS', severity: 'warning', path: ['components', 0, 'accessory', 'groups'] },
    ]);
  });

  it('needs item labels', () => {
    expect(validate([{ type: 24, items: [{ components: [text()] }] }])).toMatchObject([
      { code: 'REQUIRED', path: ['components', 0, 'items', 0, 'label'] },
    ]);
    expect(
      validate([{ type: 9, components: [text()], accessory: menu({ type: 26, style: 1, custom_id: 'a' }) }]),
    ).toMatchObject([
      { code: 'REQUIRED', path: ['components', 0, 'accessory', 'groups', 0, 'components', 0, 'label'] },
    ]);
  });

  it('checks menu item styles, custom IDs and URLs', () => {
    const section = (entry: object) => [{ type: 9, components: [text()], accessory: menu(entry) }];
    expect(codes(validate(section({ type: 26, style: 4, label: 'a', custom_id: 'a' })))).toEqual(['OUT_OF_RANGE']);
    expect(codes(validate(section({ type: 26, style: 1, label: 'a' })))).toEqual(['REQUIRED']);
    expect(codes(validate(section({ type: 26, style: 3, label: 'a' })))).toEqual(['REQUIRED']);
    expect(codes(validate(section({ type: 26, style: 3, label: 'a', url: 'nope' })))).toEqual(['INVALID_URL']);
    expect(codes(validate(section({ type: 26, style: 3, label: 'a', url: 'https://a.com', custom_id: 'a' })))).toEqual([
      'FORBIDDEN_FIELD',
    ]);
    expect(codes(validate(section({ type: 26, style: 2, label: 'a', custom_id: 'a', url: 'https://a.com' })))).toEqual([
      'FORBIDDEN_FIELD',
    ]);
    expect(codes(validate([{ type: 1, components: [button('same'), menu(item('Same', 'same'))] }]))).toEqual([
      'DUPLICATE_CUSTOM_ID',
    ]);
  });

  it('places them where the client renders them', () => {
    expect(codes(validate([menu(item('a'))]))).toEqual(['INVALID_PARENT']);
    expect(codes(validate([item('a')]))).toEqual(['INVALID_PARENT']);
    expect(codes(validate([{ type: 24, items: [{ label: 'a', components: [collapsible(text())] }] }]))).toEqual([
      'INVALID_PARENT',
    ]);
    expect(codes(validate([{ type: 9, components: [text()], accessory: menu(button('a')) }]))).toEqual([
      'INVALID_PARENT',
    ]);
    expect(codes(validate([{ type: 1, components: [collapsible(text())] }]))).toContain('INVALID_PARENT');
    expect(codes(validate([{ type: 17, components: [collapsible(text())] }]))).toEqual([]);
  });

  it('needs Components v2', () => {
    expect(codes(validate([{ type: 1, components: [button('a'), menu(item('b'))] }], 0))).toEqual([
      'REQUIRES_COMPONENTS_V2',
      'REQUIRES_COMPONENTS_V2',
    ]);
    expect(codes(validate([collapsible(text())], 0))).toContain('REQUIRES_COMPONENTS_V2');
  });

  it('shares rows with buttons only, one menu per row, in one of 5 places', () => {
    const select = { type: 3, custom_id: 's', options: [{ label: 'a', value: 'a' }] };
    expect(codes(validate([{ type: 1, components: [select, menu(item('a'))] }]))).toEqual(['ACTION_ROW_MIXED']);
    expect(codes(validate([{ type: 1, components: [menu(item('a')), menu(item('b'))] }]))).toEqual([
      'ACTION_ROW_MIXED',
    ]);
    const five = ['a', 'b', 'c', 'd', 'e'].map(button);
    expect(validate([{ type: 1, components: [...five, menu(item('f'))] }])).toMatchObject([
      { code: 'MAX_ITEMS', limit: 5, actual: 6 },
    ]);
    expect(validate([{ type: 1, components: [...five.slice(1), menu(item('f'))] }])).toEqual([]);
  });

  it('treats action items like buttons for webhooks that no application owns', () => {
    const payload = { flags: CV2, components: [{ type: 9, components: [text()], accessory: menu(item('a')) }] };
    expect(validateMessage(payload, { applicationOwnedWebhook: false })).toMatchObject([
      { code: 'INTERACTIVE_COMPONENT_IN_WEBHOOK', severity: 'error' },
    ]);
    const links = {
      flags: CV2,
      components: [
        { type: 9, components: [text()], accessory: menu({ type: 26, style: 3, label: 'a', url: 'https://a.com' }) },
      ],
    };
    expect(validateMessage(links, { applicationOwnedWebhook: false })).toEqual([]);
  });
});

describe('restrictions', () => {
  it('names collapsibles and overflow menus', () => {
    const payload = fixture('cv2-collapsible-overflow');
    expect(codes(validateRestrictions(payload, { components: { collapsible: false } }))).toEqual([
      'COMPONENT_NOT_ALLOWED',
      'COMPONENT_NOT_ALLOWED',
    ]);
    expect(validateRestrictions(payload, { counts: { overflowMenu: 1 } })).toMatchObject([
      { code: 'MAX_COUNT', path: ['components', 0, 'items', 1, 'components', 0, 'components', 1] },
    ]);
    // Components inside items are checked too.
    expect(validateRestrictions(payload, { components: { section: false } })).toMatchObject([
      { code: 'COMPONENT_NOT_ALLOWED', path: ['components', 0, 'items', 0, 'components', 1] },
    ]);
  });

  it('blocks inserting them', () => {
    const doc = fromJSON({ flags: CV2, components: [{ type: 9, components: [text()] }] });
    expect(
      checkInsert(doc, 'collapsible', { parentId: null }, { restrictions: { components: { collapsible: false } } }),
    ).toMatchObject({ ok: false, reason: "Collapsibles aren't allowed in this builder" });
    expect(
      canInsert(
        doc,
        'overflow-menu',
        { parentId: doc.components[0].uid },
        { restrictions: { counts: { overflowMenu: 0 } } },
      ),
    ).toBe(false);
  });

  it('sanitizes inside items, and keeps the content of a collapsible that is not allowed', () => {
    const doc = showcase();
    const noSections = sanitize(doc, { components: { section: false } });
    const first = (noSections.components[0] as CollapsibleNode).items[0];
    expect(first.components.map((node) => node.type)).toEqual([10, 10]);
    const flat = sanitize(doc, { components: { collapsible: false } });
    expect(flat.components.map((node) => node.type)).toEqual([10, 9, 1, 17]);
  });
});

describe('switching modes', () => {
  it('opens collapsibles up and drops overflow menus in classic messages', () => {
    const classic: BuilderDocument = setMode(showcase(), 'classic');
    const json = toJSON(classic);
    expect(json.content).toContain('**What does this bot do?**');
    expect(json.content).toContain('It plans events for your server.');
    expect(json.components).toEqual([
      { type: 1, components: [{ type: 2, style: 1, label: 'Add event', custom_id: 'add' }] },
    ]);
    expect(json.embeds![0].description).toContain('**Can I cancel an event?**');
  });
});
