import { DiscordPermissionFlags } from './discordPermissions';
import type { PermissionOverwriteValue, PermissionValues } from './types';

/** Permission bits by id: a record such as `DiscordPermissionFlags`, or permissions that carry a `flag`. */
export type PermissionFlags =
  Record<string, bigint | string | number> | readonly { id: string; flag?: bigint | string }[];

export type PermissionBitfield = bigint | string | number;

const toFlagEntries = (flags: PermissionFlags): [string, bigint][] =>
  Array.isArray(flags)
    ? flags.flatMap((permission) => (permission.flag != null ? [[permission.id, BigInt(permission.flag)]] : []))
    : Object.entries(flags as Record<string, bigint | string | number>).map(([id, flag]) => [id, BigInt(flag)]);

const has = (bitfield: bigint, flag: bigint) => flag !== 0n && (bitfield & flag) === flag;

/** A role's permission bitfield as `{ [id]: boolean }`. */
export const permissionsToValues = (
  bitfield: PermissionBitfield,
  flags: PermissionFlags = DiscordPermissionFlags,
): Record<string, boolean> => {
  const bits = BigInt(bitfield);
  return Object.fromEntries(toFlagEntries(flags).map(([id, flag]) => [id, has(bits, flag)]));
};

/** `{ [id]: boolean }` back to a bitfield. Bits of `base` that no listed permission covers are kept. */
export const valuesToPermissions = (
  values: PermissionValues,
  flags: PermissionFlags = DiscordPermissionFlags,
  base: PermissionBitfield = 0n,
): bigint => {
  let bits = BigInt(base);
  for (const [id, flag] of toFlagEntries(flags)) {
    if (!(id in values)) continue;
    const value = values[id];
    bits = value === true || value === 'allow' ? bits | flag : bits & ~flag;
  }
  return bits;
};

export interface PermissionOverwriteBits {
  allow: PermissionBitfield;
  deny: PermissionBitfield;
}

/** A channel overwrite's `allow` and `deny` as `{ [id]: 'allow' | 'deny' | 'passthrough' }`. */
export const overwriteToValues = (
  { allow, deny }: PermissionOverwriteBits,
  flags: PermissionFlags = DiscordPermissionFlags,
): Record<string, PermissionOverwriteValue> => {
  const allowBits = BigInt(allow);
  const denyBits = BigInt(deny);
  return Object.fromEntries(
    toFlagEntries(flags).map(([id, flag]) => [
      id,
      has(allowBits, flag) ? 'allow' : has(denyBits, flag) ? 'deny' : 'passthrough',
    ]),
  );
};

/** Overwrite values back to `allow` and `deny` bitfields. Bits of `base` that no listed permission covers are kept. */
export const valuesToOverwrite = (
  values: PermissionValues,
  flags: PermissionFlags = DiscordPermissionFlags,
  base: PermissionOverwriteBits = { allow: 0n, deny: 0n },
): { allow: bigint; deny: bigint } => {
  let allow = BigInt(base.allow);
  let deny = BigInt(base.deny);
  for (const [id, flag] of toFlagEntries(flags)) {
    if (!(id in values)) continue;
    allow &= ~flag;
    deny &= ~flag;
    if (values[id] === 'allow') allow |= flag;
    else if (values[id] === 'deny') deny |= flag;
  }
  return { allow, deny };
};
