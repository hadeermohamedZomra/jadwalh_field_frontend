/**
 * Shared visual style for summary cards (StatusMetricCard, OverviewStatusCard).
 * Keeps status and overview cards consistent across clients, requests, etc.
 */
export const SUMMARY_CARD = {
  width: 288,
  minHeight: 132,
  background: '#FFFFFF',
  borderRadius: 16,
  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
  padding: 24,
  title: {
    fontFamily: 'Inter, sans-serif',
    fontWeight: 500,
    fontSize: 16,
    lineHeight: '24px',
    color: '#374151',
  },
} as const
