/**
 * Dynamic registry for installed 21st.dev components.
 *
 * At build time this file is empty. At runtime, the install API creates
 * wrapper files in this directory (e.g. button-colorful.tsx) and the
 * InstalledComponentLoader below resolves them via Next.js dynamic import.
 *
 * The installed-components.json manifest drives the mapping from
 * componentId → slug → wrapper file.
 */

export {}
