# Photo persistence
- Store chest photos in backend-and-household-scoped IndexedDB batches; send only through explicit sync or the opt-in automatic mode, and never queue inventory writes. Why: photo transport must not block inventory saves or overwrite an offline draft later.
- Keep recognition input separate from the compressed storage copy; preserve photo order through path-keyed lookups. Why: small stored images must not degrade book recognition or shift thumbnails.
- Keep revision-checked saves mandatory; missing-function errors require installation updates rather than fallback to legacy writes. Why: silently falling back would lose concurrent-edit protection.

# Decluttering and device access

- Sale marks use token-checked dedicated RPCs; single-item sales leave the chest intact. Keep item marks through full-list saves and both installation SQL paths. Why: retagging must not erase decluttering intent.
- New-device restore remaps chest IDs once per import, preserves numbers and supports retries; shared-home access uses only exact house keys or join links. Why: copies cannot collide with the original home or mistake stickers for invitations.

# Captions and room lists
- Chest caption is `boxes.note`: printed by the sticker "text" mode and matched by search; no separate title column. Why: old clients and every full-chest writer already carry `note`.
- Every room has a `notes` key for its list of things kept without a chest; legacy quick-list keys stay unchanged. Why: old entries keep their room and search links.
