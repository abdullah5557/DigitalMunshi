// Animation variants — shared across all pages & components
// Import from '@/lib/animations'

// ── Page Transitions ─────────────────────────────────
export const pageVariants = {
  initial:  { opacity: 0, y: 24 },
  animate:  { opacity: 1, y: 0,   transition: { duration: 0.35, ease: 'easeOut' } },
  exit:     { opacity: 0, y: -16, transition: { duration: 0.25 } },
}

// ── Stagger Container (Dashboard Cards) ─────────────
export const containerVariants = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
}

export const cardVariants = {
  hidden:  { opacity: 0, scale: 0.95, y: 20 },
  visible: {
    opacity: 1, scale: 1, y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 24 },
  },
}

// ── Chat Messages ─────────────────────────────────────
export const messageVariants = (isUser) => ({
  initial: { opacity: 0, scale: 0.85, originX: isUser ? 1 : 0, y: 8 },
  animate: {
    opacity: 1, scale: 1, y: 0,
    transition: { type: 'spring', stiffness: 400, damping: 28 },
  },
})

export const typingVariants = {
  animate: { opacity: [0.4, 1, 0.4], transition: { repeat: Infinity, duration: 1.2 } },
}

// ── Modals ───────────────────────────────────────────
export const modalBackdrop = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit:    { opacity: 0, transition: { duration: 0.2 } },
}

export const modalVariants = {
  hidden:  { opacity: 0, scale: 0.88, y: 16 },
  visible: {
    opacity: 1, scale: 1, y: 0,
    transition: { type: 'spring', stiffness: 350, damping: 28 },
  },
  exit:    { opacity: 0, scale: 0.92, y: 8, transition: { duration: 0.2 } },
}

// ── Sidebar Slide ─────────────────────────────────────
export const sidebarVariants = {
  hidden:  { x: -280, opacity: 0 },
  visible: { x: 0, opacity: 1, transition: { type: 'spring', stiffness: 260, damping: 26 } },
  exit:    { x: -280, opacity: 0, transition: { duration: 0.25 } },
}

// ── Multi-step Form Steps ─────────────────────────────
export const stepVariants = {
  enter:   { x: 80,  opacity: 0 },
  center:  { x: 0,   opacity: 1, transition: { type: 'spring', stiffness: 280, damping: 28 } },
  exit:    { x: -80, opacity: 0, transition: { duration: 0.2 } },
}

// ── List Items ───────────────────────────────────────
export const listItemVariants = {
  hidden:  { opacity: 0, x: -12 },
  visible: (i) => ({
    opacity: 1, x: 0,
    transition: { delay: i * 0.06, type: 'spring', stiffness: 300, damping: 24 },
  }),
}

// ── FAB (Floating Action Button) ─────────────────────
export const fabVariants = {
  rest:      { scale: 1 },
  hover:     { scale: 1.08 },
  tap:       { scale: 0.93 },
  recording: {
    boxShadow: ['0 0 0 0 rgba(239,68,68,0.7)', '0 0 0 16px rgba(239,68,68,0)'],
    transition: { repeat: Infinity, duration: 1.4 },
  },
}

// ── Notification Toast ───────────────────────────────
export const toastVariants = {
  initial: { opacity: 0, y: -20, scale: 0.95 },
  animate: { opacity: 1, y: 0,   scale: 1,   transition: { type: 'spring', stiffness: 360, damping: 28 } },
  exit:    { opacity: 0, y: -12, scale: 0.95, transition: { duration: 0.2 } },
}

// ── Fade In Up (generic) ─────────────────────────────
export const fadeInUp = {
  hidden:  { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0,  transition: { duration: 0.5, ease: 'easeOut' } },
}

// ── Fade In (generic) ────────────────────────────────
export const fadeIn = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.4 } },
}

// ── Scale In (icons, badges) ─────────────────────────
export const scaleIn = {
  hidden:  { scale: 0, opacity: 0 },
  visible: { scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 400, damping: 22 } },
}

// ── Success checkmark ────────────────────────────────
export const checkmarkVariants = {
  hidden:  { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1, opacity: 1,
    transition: { pathLength: { type: 'spring', duration: 0.6, bounce: 0 }, opacity: { duration: 0.01 } },
  },
}
