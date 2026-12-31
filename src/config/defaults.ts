const defaults = {
  /** An unverified registration is removed after this long */
  unverifiedAccountTtlMs: 60 * 60 * 1000,
} as const;

export default defaults;
