/**
 * Play Design System — iOS 26 Liquid Glass
 * 
 * Principles (from Apple WWDC25):
 * - Content IS the interface. Controls are a distinct floating layer above content.
 * - Liquid Glass: translucent, refractive material that bends light dynamically.
 * - No hard borders. Surfaces separate via frosted glass blur + subtle shadows.
 * - Concentric rounded corners harmonizing with device hardware.
 * - Tab bars that shrink on scroll, letting content take center stage.
 * - Judicious color in controls — let content infuse through glass.
 * - 8pt grid. 16pt margins. Apple SF Pro type scale.
 */

// ─── Colors ─────────────────────────────────────────────
// iOS 26 Liquid Glass palette — darker glass tones, OLED-friendly
export const Colors = {
  // Backgrounds
  bg:                  '#000000',    // True black — OLED primary
  cardBg:              '#1C1C1E',    // systemGray6 dark — grouped background
  elevatedBg:          '#2C2C2E',    // systemGray5 dark — elevated surfaces
  glassBg:             'rgba(28, 28, 30, 0.72)',  // Frosted glass surface

  // Text (semantic)
  label:               '#FFFFFF',    // Primary text
  secondaryLabel:      '#8E8E93',    // Secondary text (systemGray)
  tertiaryLabel:       '#48484A',    // Tertiary text / disabled

  // Tint — interactive elements ONLY
  tint:                '#00D084',    // Brand green — buttons, links, toggles
  tintMuted:           'rgba(0, 208, 132, 0.12)', // Subtle tint bg
  tintGlass:           'rgba(0, 208, 132, 0.18)', // Glass-tinted green

  // Semantic
  red:                 '#FF453A',
  orange:              '#FF9F0A',
  yellow:              '#FFD60A',
  green:               '#30D158',    // Apple system green (success states)
  gold:                '#FFD700',

  // Glass & Separators — iOS 26 Liquid Glass
  glassBorder:         'rgba(255, 255, 255, 0.08)',  // Ultra-subtle glass edge
  glassHighlight:      'rgba(255, 255, 255, 0.12)',  // Top-edge specular highlight
  separator:           'rgba(84, 84, 88, 0.36)',     // Apple standard separator
  opaqueSeparator:     '#38383A',
} as const;

// ─── Typography ─────────────────────────────────────────
// Apple SF Pro type scale — exact sizes, weights, and tracking
export const Typography = {
  largeTitle: {
    fontSize: 34,
    fontWeight: '700' as const,
    letterSpacing: 0.37,
    lineHeight: 41,
  },
  title1: {
    fontSize: 28,
    fontWeight: '700' as const,
    letterSpacing: 0.36,
    lineHeight: 34,
  },
  title2: {
    fontSize: 22,
    fontWeight: '700' as const,
    letterSpacing: 0.35,
    lineHeight: 28,
  },
  title3: {
    fontSize: 20,
    fontWeight: '600' as const,
    letterSpacing: 0.38,
    lineHeight: 25,
  },
  headline: {
    fontSize: 17,
    fontWeight: '600' as const,
    letterSpacing: -0.41,
    lineHeight: 22,
  },
  body: {
    fontSize: 17,
    fontWeight: '400' as const,
    letterSpacing: -0.41,
    lineHeight: 22,
  },
  callout: {
    fontSize: 16,
    fontWeight: '400' as const,
    letterSpacing: -0.32,
    lineHeight: 21,
  },
  subheadline: {
    fontSize: 15,
    fontWeight: '400' as const,
    letterSpacing: -0.24,
    lineHeight: 20,
  },
  footnote: {
    fontSize: 13,
    fontWeight: '400' as const,
    letterSpacing: -0.08,
    lineHeight: 18,
  },
  caption1: {
    fontSize: 12,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 16,
  },
  caption2: {
    fontSize: 11,
    fontWeight: '400' as const,
    letterSpacing: 0.07,
    lineHeight: 13,
  },
} as const;

// ─── Spacing ────────────────────────────────────────────
// 8pt grid
export const Spacing = {
  xs:   4,
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  xxl:  24,
  xxxl: 32,
} as const;

// ─── Layout ─────────────────────────────────────────────
// iOS 26: concentric corners, floating elements
export const Layout = {
  screenPadding: 16,     // Apple standard screen margins
  cardRadius: 10,        // Apple grouped list radius
  buttonRadius: 12,
  largeButtonRadius: 14,
  pillRadius: 22,        // iOS 26 pill-shaped floating elements
  glassRadius: 16,       // Liquid Glass container radius
  modalRadius: 20,       // iOS 26 modal sheets
} as const;

// ─── Shadows ────────────────────────────────────────────
// iOS 26: deeper, richer shadows for glass elements
export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  glass: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  elevated: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
} as const;

// ─── Common Styles ──────────────────────────────────────
// Reusable patterns — iOS 26 Liquid Glass language
import { StyleSheet, Platform } from 'react-native';

export const CommonStyles = StyleSheet.create({
  // Grouped list section (iOS Settings — Liquid Glass with specular edge)
  groupedSection: {
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.cardRadius,
    marginHorizontal: Layout.screenPadding,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
  },
  // Glass surface — the iOS 26 signature material
  glassSurface: {
    backgroundColor: Colors.glassBg,
    borderRadius: Layout.glassRadius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    overflow: 'hidden',
  },
  // Row inside a grouped section
  groupedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: Layout.screenPadding,
    minHeight: 44, // Apple minimum tap target
  },
  // Hairline separator between rows
  rowSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.separator,
    marginLeft: Layout.screenPadding,
  },
  // Section header text (like "GENERAL" in Settings)
  sectionHeader: {
    ...Typography.footnote,
    color: Colors.secondaryLabel,
    textTransform: 'uppercase',
    letterSpacing: -0.08,
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.sm,
  },
  // Primary CTA button — iOS 26 pill-shaped
  primaryButton: {
    backgroundColor: Colors.tint,
    borderRadius: Layout.largeButtonRadius,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    ...Typography.headline,
    color: '#000',
  },
  // Danger button
  dangerButton: {
    backgroundColor: 'rgba(255, 69, 58, 0.12)',
    borderRadius: Layout.largeButtonRadius,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dangerButtonText: {
    ...Typography.headline,
    color: Colors.red,
  },
  // Standard back button (no circle bg — Apple style)
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  // Screen background
  screen: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  // iOS 26 glass input field
  glassInput: {
    backgroundColor: Colors.glassBg,
    borderRadius: Layout.cardRadius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: 12,
    color: Colors.label,
    ...Typography.body,
    letterSpacing: 0,
  },
  // iOS 26 floating glass toolbar
  glassToolbar: {
    backgroundColor: Colors.glassBg,
    borderRadius: Layout.pillRadius,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.glassBorder,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
});
